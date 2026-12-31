import { createClient } from "npm:@supabase/supabase-js@2.110.5";

declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (request: Request) => Response | Promise<Response>): void;
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-marketpulse-ingestion-secret",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const SOURCE_URLS: Record<string, string> = {
  "bls-release-calendar": "https://www.bls.gov/schedule/news_release/",
  "bls-cpi-atom": "https://www.bls.gov/feed/cpi.rss",
  "bls-employment-atom": "https://www.bls.gov/feed/empsit.rss",
  "bea-personal-income-rss": "https://apps.bea.gov/rss/rss.xml",
  "federal-reserve-fomc-calendar": "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm",
  "state-department-press-rss": "https://www.state.gov/rss-feed/press-releases/feed/",
  "ofac-recent-actions": "https://ofac.treasury.gov/recent-actions",
  "federal-reserve-monetary-policy-rss": "https://www.federalreserve.gov/feeds/press_monetary.xml",
  "fred-bls-economic-series": "https://fred.stlouisfed.org/graph/fredgraph.csv?id=CPIAUCSL,UNRATE,PAYEMS",
  "fred-bea-pce-series": "https://fred.stlouisfed.org/graph/fredgraph.csv?id=PCEPI,PCEPILFE",
};

function getServiceKey(): string {
  const raw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (raw) {
    try {
      const keys = JSON.parse(raw) as Record<string, string>;
      const candidate = keys.default ?? Object.values(keys)[0];
      if (candidate) return candidate;
    } catch {
      console.error("[MarketPulse ingestion] SUPABASE_SECRET_KEYS was not valid JSON.");
    }
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const serviceKey = getServiceKey();
const admin = supabaseUrl && serviceKey
  ? createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null;

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function safeIso(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed.toISOString();
}

function sourceTypeFor(id: string): "economic_api" | "release_calendar" | "rss" | "news" | "market_data" {
  if (id.includes("calendar")) return "release_calendar";
  if (id.includes("ofac")) return "news";
  if (id.includes("treasury")) return "market_data";
  if (id.includes("economic-series") || id.includes("pce-series")) return "economic_api";
  return "rss";
}

async function authorize(request: Request): Promise<boolean> {
  if (!admin) return false;
  const supplied = request.headers.get("x-marketpulse-ingestion-secret") ??
    (request.headers.get("authorization") ?? "").replace(/^Bearer\\s+/i, "");
  if (!supplied) return false;

  const { data, error } = await admin
    .schema("marketpulse_private")
    .from("ingestion_secrets")
    .select("value_hash")
    .eq("name", "marketpulse_ingestion")
    .maybeSingle();

  if (error || !data?.value_hash) {
    console.error("[MarketPulse ingestion] Private verifier lookup failed.", error?.message ?? "missing verifier");
    return false;
  }

  return constantTimeEqual(await sha256Hex(supplied), data.value_hash);
}

async function ingest(): Promise<Response> {
  if (!admin) {
    return Response.json({ error: "Supabase Edge Function service credentials are unavailable." }, {
      status: 503,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }

  const feedResponse = await fetch("https://marketpulse-rouge-ten.vercel.app/api/events", {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
  });
  if (!feedResponse.ok) {
    return Response.json({ error: "MarketPulse primary-source feed could not be retrieved.", upstreamStatus: feedResponse.status }, {
      status: 502,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }

  const feed = await feedResponse.json();
  if (!Array.isArray(feed.events) || !Array.isArray(feed.sources)) {
    return Response.json({ error: "MarketPulse feed response did not match the ingestion contract." }, {
      status: 502,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }

  const now = new Date().toISOString();
  const sourceRows = feed.sources.map((source: Record<string, unknown>) => {
    const id = String(source.id ?? "");
    const firstEvent = feed.events.find((event: Record<string, unknown>) => event.sourceId === id);
    const sourceUrl = SOURCE_URLS[id] ?? (typeof firstEvent?.sourceUrl === "string" ? firstEvent.sourceUrl : "");
    return {
      id,
      publisher: String(source.publisher ?? id),
      source_type: sourceTypeFor(id),
      source_url: sourceUrl,
      description: String(source.message ?? "MarketPulse primary-source feed."),
      enabled: true,
    };
  }).filter((source: Record<string, unknown>) => source.id && source.source_url);

  const { error: sourceError } = await admin.from("sources").upsert(sourceRows, { onConflict: "id" });
  if (sourceError) {
    console.error("[MarketPulse ingestion] Source upsert failed.", sourceError.message);
    return Response.json({ error: "Source registry persistence failed." }, {
      status: 500,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }

  const eventRows = feed.events.map((event: Record<string, unknown>) => ({
    id: String(event.id),
    source_id: String(event.sourceId),
    event_type: String(event.sourceType),
    category: String(event.category),
    title: String(event.title),
    summary: String(event.summary ?? ""),
    publisher: String(event.publisher),
    published_at: event.publishedAt ? safeIso(event.publishedAt, now) : null,
    event_at: event.eventAt ? safeIso(event.eventAt, now) : null,
    received_at: safeIso(event.receivedAt, now),
    state: String(event.state),
    verification_state: String(event.verification),
    verification_reason: String(event.verificationReason ?? ""),
    affected_instruments: Array.isArray(event.affectedInstruments) ? event.affectedInstruments : [],
    facts: Array.isArray(event.facts) ? event.facts : [],
    interpretation: String(event.interpretation ?? ""),
    uncertainty: Array.isArray(event.uncertainty) ? event.uncertainty : [],
    source_url: String(event.sourceUrl),
    is_illustrative: event.isIllustrative === true,
    event_time_precision: event.eventTimePrecision === "date_only" ? "date_only" : event.eventTimePrecision === "instant" ? "instant" : null,
    updated_at: now,
  }));

  const { error: eventError } = await admin.from("events").upsert(eventRows, { onConflict: "id" });
  if (eventError) {
    console.error("[MarketPulse ingestion] Event upsert failed.", eventError.message);
    return Response.json({ error: "Event persistence failed." }, {
      status: 500,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }

  const eventSourceRows = feed.events.map((event: Record<string, unknown>) => ({
    event_id: String(event.id),
    source_id: String(event.sourceId),
    source_record_id: String(event.sourceRecordId ?? event.id),
    source_url: String(event.sourceUrl),
    published_at: event.publishedAt ? safeIso(event.publishedAt, now) : null,
    received_at: safeIso(event.receivedAt, now),
    is_primary: true,
    evidence: {
      source_type: event.sourceType,
      verification: event.verification,
      verification_reason: event.verificationReason,
      facts: event.facts,
      uncertainty: event.uncertainty,
    },
  }));

  const { error: evidenceError } = await admin
    .from("event_sources")
    .upsert(eventSourceRows, { onConflict: "source_id,source_record_id" });
  if (evidenceError) {
    console.error("[MarketPulse ingestion] Event-source evidence upsert failed.", evidenceError.message);
    return Response.json({ error: "Event evidence persistence failed." }, {
      status: 500,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }

  const healthRows = feed.sources.map((source: Record<string, unknown>) => ({
    source_id: String(source.id),
    status: source.status === "unavailable" ? "unavailable" : source.status === "stale" ? "stale" : "available",
    checked_at: safeIso(source.checkedAt, now),
    latency_ms: null,
    message: String(source.message ?? ""),
    metadata: { ingestion: "marketpulse-ingestion-edge", feed_partial: feed.partial === true },
  }));

  const { error: healthError } = await admin.from("source_health").insert(healthRows);
  if (healthError) {
    console.error("[MarketPulse ingestion] Source health insert failed.", healthError.message);
    return Response.json({ error: "Source health persistence failed." }, {
      status: 500,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }

  await admin.from("source_health").delete().lt(
    "checked_at",
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
  );

  return Response.json({
    ok: true,
    fetchedAt: feed.fetchedAt,
    eventCount: eventRows.length,
    sources: healthRows.length,
    partial: feed.partial === true,
    persistedAt: now,
  }, {
    headers: { ...corsHeaders, "Cache-Control": "no-store" },
  });
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (request.method !== "GET" && request.method !== "POST") {
    return Response.json({ error: "Method not allowed." }, {
      status: 405,
      headers: { ...corsHeaders, Allow: "GET, POST", "Cache-Control": "no-store" },
    });
  }
  if (!admin) {
    return Response.json({ error: "Ingestion service is not configured." }, {
      status: 503,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }
  if (!(await authorize(request))) {
    return Response.json({ error: "Unauthorized." }, {
      status: 401,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }
  if (request.method === "GET") {
    return Response.json({ ok: true, service: "marketpulse-ingestion", status: "ready" }, {
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }
  try {
    return await ingest();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown ingestion failure.";
    console.error("[MarketPulse ingestion] Unhandled ingestion failure.", message);
    return Response.json({ error: "Ingestion failed." }, {
      status: 500,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }
});
