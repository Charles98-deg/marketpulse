import process from "node:process";

const baseUrl = (process.argv[2] || process.env.MARKETPULSE_BASE_URL || "").replace(/\/+$/, "");
if (!baseUrl || !/^https:\/\//i.test(baseUrl)) {
  console.error("Usage: npm run release:smoke -- https://your-production-host");
  process.exit(2);
}

async function request(path, init = {}) {
  const response = await fetch(new URL(path, baseUrl), {
    ...init,
    redirect: "follow",
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  return response;
}

async function expectStatus(path, expected = 200, init = {}) {
  const response = await request(path, init);
  if (response.status !== expected) {
    const body = (await response.text()).slice(0, 400);
    throw new Error(`${path}: expected HTTP ${expected}, received ${response.status}. ${body}`);
  }
  console.log(`PASS ${path} returned HTTP ${expected}`);
  return response;
}

try {
  await expectStatus("/");
  const healthResponse = await expectStatus("/api/health");
  const health = await healthResponse.json();

  if (health.readyForBeta !== true) {
    const blockers = Array.isArray(health.blockers) ? health.blockers.join(" | ") : "Readiness check did not pass.";
    throw new Error(`/api/health: deployment is not beta-ready. ${blockers}`);
  }
  for (const [name, state] of Object.entries(health.checks || {})) {
    console.log(`PASS health check ${name}: ${state}`);
  }

  const eventsResponse = await expectStatus("/api/events");
  const feed = await eventsResponse.json();
  if (!Array.isArray(feed.events) || !Array.isArray(feed.sources)) {
    throw new Error("/api/events: expected events and sources arrays.");
  }
  if (!feed.sources.some((source) => source.status === "available")) {
    throw new Error("/api/events: no primary source is currently available.");
  }
  console.log(`PASS event feed shape (${feed.events.length} events, ${feed.sources.length} sources)`);

  await expectStatus("/api/economic-data");
  const beaResponse = await expectStatus("/api/bea-pce");
  const bea = await beaResponse.json();
  if (!Array.isArray(bea.series) || bea.series.length < 2) {
    throw new Error("/api/bea-pce: expected headline and core PCE series.");
  }
  console.log("PASS BEA headline and core PCE series are returned");
  await expectStatus("/api/market-context");

  for (const path of ["/privacy", "/terms"]) {
    const response = await expectStatus(path);
    const html = await response.text();
    const placeholders = [
      "[Operator legal name]",
      "[Privacy contact email]",
      "[Contact email]",
      "[Launch date]",
      "[Jurisdiction]",
    ];
    const unresolved = placeholders.filter((placeholder) => html.includes(placeholder));
    if (unresolved.length) {
      throw new Error(`${path}: unresolved legal placeholders: ${unresolved.join(", ")}`);
    }
    console.log(`PASS ${path} has no launch placeholders`);
  }

  await expectStatus("/api/ingest", 401, { method: "POST" });
  console.log("PASS unauthenticated ingestion requests are rejected");
  console.log("\nMarketPulse production smoke tests passed. Complete the manual account/auth and data-retention checks in docs/GO-LIVE-CHECKLIST.md before announcing the beta.");
} catch (error) {
  console.error(`\nRELEASE SMOKE TEST FAILED: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
