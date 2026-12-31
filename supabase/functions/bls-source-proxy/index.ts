declare const Deno: {
  serve(handler: (request: Request) => Response | Promise<Response>): void;
};

const ALLOWED = {
  calendar: { url: "https://www.bls.gov/schedule/news_release/bls.ics", method: "GET" },
  cpi: { url: "https://www.bls.gov/feed/cpi.rss", method: "GET" },
  employment: { url: "https://www.bls.gov/feed/empsit.rss", method: "GET" },
  series: { url: "https://api.bls.gov/publicAPI/v1/timeseries/data/", method: "POST" },
} as const;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const resource = new URL(request.url).searchParams.get("resource") as keyof typeof ALLOWED | null;
  if (!resource || !(resource in ALLOWED)) {
    return Response.json({ error: "Unsupported BLS resource." }, {
      status: 400,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }

  const target = ALLOWED[resource];
  if (request.method !== target.method) {
    return Response.json({ error: "Method not allowed for this BLS resource." }, {
      status: 405,
      headers: { ...corsHeaders, Allow: target.method, "Cache-Control": "no-store" },
    });
  }

  const headers = new Headers({
    Accept: resource === "calendar"
      ? "text/calendar, text/plain;q=0.9"
      : resource === "series"
        ? "application/json"
        : "application/atom+xml, application/xml;q=0.9, */*;q=0.8",
  });
  let body: string | undefined;

  if (resource === "series") {
    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return Response.json({ error: "Invalid BLS series request." }, {
        status: 400,
        headers: { ...corsHeaders, "Cache-Control": "no-store" },
      });
    }
    if (
      typeof payload !== "object" || payload === null ||
      !("seriesid" in payload) || !Array.isArray(payload.seriesid) ||
      !payload.seriesid.every((id) => ["CUSR0000SA0", "LNS14000000", "CES0000000001"].includes(String(id))) ||
      !("startyear" in payload) || !/^\\d{4}$/.test(String(payload.startyear)) ||
      !("endyear" in payload) || !/^\\d{4}$/.test(String(payload.endyear))
    ) {
      return Response.json({ error: "Invalid or unsupported BLS series parameters." }, {
        status: 400,
        headers: { ...corsHeaders, "Cache-Control": "no-store" },
      });
    }
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(payload);
  }

  try {
    const upstream = await fetch(target.url, {
      method: target.method,
      headers,
      body,
      signal: AbortSignal.timeout(12_000),
    });
    const content = await upstream.arrayBuffer();
    return new Response(content, {
      status: upstream.status,
      headers: {
        ...corsHeaders,
        "Content-Type": upstream.headers.get("content-type") ?? "application/octet-stream",
        "Cache-Control": resource === "series" ? "public, max-age=1800" : "public, max-age=300",
        "X-MarketPulse-Upstream": "BLS",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upstream request failed.";
    console.error("[MarketPulse BLS proxy]", resource, message);
    return Response.json({ error: "The official BLS source is temporarily unavailable." }, {
      status: 502,
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  }
});
