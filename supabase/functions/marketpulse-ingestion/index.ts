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
    .from("marketpulse_ingestion_secrets")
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


async function checkHealth(): Promise<Record<string, boolean>> {
  if (!admin) return {};
  const [sources, feedback, rateLimits, workspace, analyses] = await Promise.all([
    admin.from("sources").select("id", { head: true, count: "exact" }),
    admin.from("beta_feedback").select("id", { head: true, count: "exact" }),
    admin.from("api_rate_limits").select("rate_key", { head: true, count: "exact" }),
    admin.from("research_notes").select("id", { head: true, count: "exact" }),
    admin.from("ai_analyses").select("id", { head: true, count: "exact" }),
  ]);
  return {
    database: !sources.error,
    feedbackSchema: !feedback.error,
    analysisRateLimit: !rateLimits.error,
    workspaceSchema: !workspace.error,
    analysisSchema: !analyses.error,
  };
}

async function consumeAnalysisLimits(body: Record<string, unknown>): Promise<Response> {
  if (!admin || !Array.isArray(body.limits) || body.limits.length !== 2) {
    return Response.json({ error: "Invalid analysis rate-limit request." }, {
      status: 400,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }

  for (const item of body.limits) {
    if (!item || typeof item !== "object") {
      return Response.json({ error: "Invalid analysis rate-limit entry." }, {
        status: 400,
        headers: { ...corsHeaders, "Cache-Control": "no-store" },
      });
    }
    const limit = item as Record<string, unknown>;
    if (
      typeof limit.rateKey !== "string" ||
      typeof limit.windowSeconds !== "number" ||
      typeof limit.maxRequests !== "number"
    ) {
      return Response.json({ error: "Invalid analysis rate-limit parameters." }, {
        status: 400,
        headers: { ...corsHeaders, "Cache-Control": "no-store" },
      });
    }

    const { data, error } = await admin.rpc("consume_marketpulse_analysis_limit", {
      p_rate_key: limit.rateKey,
      p_window_seconds: limit.windowSeconds,
      p_max_requests: limit.maxRequests,
    });
    if (error) {
      console.error("[MarketPulse ingestion] Analysis rate-limit RPC failed.", error.message);
      return Response.json({ error: "Analysis rate limiting is unavailable." }, {
        status: 503,
        headers: { ...corsHeaders, "Cache-Control": "no-store" },
      });
    }
    if (data !== true) {
      return Response.json({ allowed: false }, {
        headers: { ...corsHeaders, "Cache-Control": "no-store" },
      });
    }
  }

  return Response.json({ allowed: true }, {
    headers: { ...corsHeaders, "Cache-Control": "no-store" },
  });
}


async function deleteAccount(body: Record<string, unknown>): Promise<Response> {
  if (!admin || typeof body.userId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.userId)) {
    return Response.json({ error: "Invalid account deletion request." }, {
      status: 400,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }
  const { error } = await admin.auth.admin.deleteUser(body.userId);
  if (error) {
    console.error("[MarketPulse ingestion] Account deletion failed.", error.message);
    return Response.json({ error: "Account deletion failed." }, {
      status: 503,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }
  return Response.json({ ok: true, deleted: true }, {
    headers: { ...corsHeaders, "Cache-Control": "no-store" },
  });
}

async function storeAnalysis(body: Record<string, unknown>): Promise<Response> {
  if (!admin || !body.event || typeof body.event !== "object" || !body.analysis || typeof body.analysis !== "object") {
    return Response.json({ error: "Invalid analysis persistence request." }, {
      status: 400,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }

  const event = body.event as Record<string, unknown>;
  const analysis = body.analysis as Record<string, unknown>;
  const source = analysis.source && typeof analysis.source === "object"
    ? analysis.source as Record<string, unknown>
    : {};
  const eventId = String(event.id ?? "");
  const sourceId = String(event.sourceId ?? "");
  const sourceRecordId = String(event.sourceRecordId ?? event.id ?? "");
  const sourceUrl = String(event.sourceUrl ?? "");
  const model = String(body.model ?? analysis.model ?? "");
  const promptVersion = String(body.promptVersion ?? "");

  if (!eventId || !sourceId || !sourceRecordId || !sourceUrl || !model || !promptVersion) {
    return Response.json({ error: "Analysis persistence metadata is incomplete." }, {
      status: 400,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }

  const now = new Date().toISOString();
  const { error: sourceError } = await admin.from("sources").upsert({
    id: sourceId,
    publisher: String(event.publisher ?? source.publisher ?? sourceId),
    source_type: sourceTypeFor(sourceId),
    source_url: sourceUrl,
    description: "Source record used by MarketPulse event analysis.",
  }, { onConflict: "id" });
  if (sourceError) {
    console.error("[MarketPulse ingestion] Analysis source upsert failed.", sourceError.message);
    return Response.json({ error: "Analysis source could not be persisted." }, {
      status: 500,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }

  const eventRow = {
    id: eventId,
    source_id: sourceId,
    event_type: String(event.sourceType ?? "official_announcement"),
    category: String(event.category ?? "Macro"),
    title: String(event.title ?? ""),
    summary: String(event.summary ?? ""),
    publisher: String(event.publisher ?? source.publisher ?? sourceId),
    published_at: event.publishedAt ? safeIso(event.publishedAt, now) : null,
    event_at: event.eventAt ? safeIso(event.eventAt, now) : null,
    received_at: safeIso(event.receivedAt, now),
    state: String(event.state ?? "published"),
    verification_state: String(event.verification ?? "unverified"),
    verification_reason: String(event.verificationReason ?? ""),
    affected_instruments: Array.isArray(event.affectedInstruments) ? event.affectedInstruments : [],
    facts: Array.isArray(event.facts) ? event.facts : [],
    interpretation: String(event.interpretation ?? ""),
    uncertainty: Array.isArray(event.uncertainty) ? event.uncertainty : [],
    source_url: sourceUrl,
    is_illustrative: event.isIllustrative === true,
    event_time_precision: event.eventTimePrecision === "date_only" ? "date_only" : event.eventTimePrecision === "instant" ? "instant" : null,
    updated_at: now,
  };

  const { error: eventError } = await admin.from("events").upsert(eventRow, { onConflict: "id" });
  if (eventError) {
    console.error("[MarketPulse ingestion] Analysis event upsert failed.", eventError.message);
    return Response.json({ error: "Analysis event could not be persisted." }, {
      status: 500,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }

  const { error: evidenceError } = await admin.from("event_sources").upsert({
    event_id: eventId,
    source_id: sourceId,
    source_record_id: sourceRecordId,
    source_url: sourceUrl,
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
  }, { onConflict: "source_id,source_record_id" });
  if (evidenceError) {
    console.error("[MarketPulse ingestion] Analysis evidence upsert failed.", evidenceError.message);
    return Response.json({ error: "Analysis evidence could not be persisted." }, {
      status: 500,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }

  const analysisKey = "public:" + eventId + ":" + model + ":" + promptVersion;
  const storedAnalysis = {
    summary: analysis.summary,
    whyItMayMatter: analysis.whyItMayMatter,
    instrumentChannels: analysis.instrumentChannels,
    uncertainties: analysis.uncertainties,
    whatToWatch: analysis.whatToWatch,
    marketConfirmation: analysis.marketConfirmation,
    generatedAt: analysis.generatedAt,
    source: analysis.source,
  };
  const { error: analysisError } = await admin.from("ai_analyses").upsert({
    analysis_key: analysisKey,
    event_id: eventId,
    user_id: null,
    visibility: "public",
    model_provider: "gemini",
    model_name: model,
    prompt_version: promptVersion,
    evidence_refs: [{
      source_id: sourceId,
      source_record_id: sourceRecordId,
      publisher: event.publisher,
      published_at: event.publishedAt,
      received_at: event.receivedAt,
      source_url: sourceUrl,
    }],
    analysis: storedAnalysis,
    confidence: null,
  }, { onConflict: "analysis_key" });
  if (analysisError) {
    console.error("[MarketPulse ingestion] Analysis upsert failed.", analysisError.message);
    return Response.json({ error: "Analysis could not be persisted." }, {
      status: 500,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }

  return Response.json({ ok: true, saved: true, eventId }, {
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
    const checks = await checkHealth();
    const ready = Object.values(checks).every(Boolean);
    return Response.json({ ok: ready, service: "marketpulse-ingestion", status: ready ? "ready" : "degraded", checks }, {
      status: 200,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }
  try {
    const body = await request.json().catch(() => ({})) as Record<string, unknown>;
    if (body.action === "analysis_rate_limit") return await consumeAnalysisLimits(body);
    if (body.action === "store_analysis") return await storeAnalysis(body);
    if (body.action === "delete_account") return await deleteAccount(body);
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
