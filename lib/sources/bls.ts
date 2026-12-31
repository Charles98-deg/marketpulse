import { blsProxyHeaders, blsProxyUrl } from "@/lib/sources/bls-proxy";
export const BLS_SOURCE = {
  id: "bls-public-data-api",
  publisher: "U.S. Bureau of Labor Statistics",
  endpoint: "https://api.bls.gov/publicAPI",
  sourceUrl: "https://www.bls.gov/developers/",
  cacheSeconds: 3600,
  series: [
    {
      id: "CUSR0000SA0",
      key: "cpi",
      name: "Consumer Price Index",
      description: "CPI-U, all items, U.S. city average, seasonally adjusted",
      unit: "index",
      release: "Monthly",
    },
    {
      id: "LNS14000000",
      key: "unemployment",
      name: "Unemployment rate",
      description: "Civilian unemployment rate, seasonally adjusted",
      unit: "percent",
      release: "Monthly",
    },
    {
      id: "CES0000000001",
      key: "nonfarmPayrolls",
      name: "Total nonfarm employment",
      description: "All employees, total nonfarm, seasonally adjusted",
      unit: "thousands",
      release: "Monthly",
    },
  ],
} as const;

export type BlsSeriesKey = (typeof BLS_SOURCE.series)[number]["key"];

type BlsSeriesResponse = {
  seriesID: string;
  data?: unknown[];
};


export type EconomicObservation = {
  year: number;
  period: string;
  periodName: string;
  value: number | null;
  footnotes: string[];
};

export type EconomicSeries = {
  id: string;
  key: BlsSeriesKey;
  name: string;
  description: string;
  unit: string;
  release: string;
  observations: EconomicObservation[];
  latest: EconomicObservation | null;
};

export type BlsDataset = {
  source: {
    id: string;
    publisher: string;
    sourceUrl: string;
    endpointVersion: "v1" | "v2" | "fred-csv";
    status: "connected";
    checkedAt: string;
    cacheSeconds: number;
  };
  series: EconomicSeries[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isBlsSeriesResponse(value: unknown): value is BlsSeriesResponse {
  return isRecord(value) && typeof value.seriesID === "string" && Array.isArray(value.data);
}

function normalizeObservation(item: unknown): EconomicObservation | null {
  if (!isRecord(item)) return null;
  if (
    typeof item.year !== "string" ||
    typeof item.period !== "string" ||
    typeof item.periodName !== "string" ||
    typeof item.value !== "string"
  ) return null;

  const year = Number(item.year);
  const periodMatch = /^M([0-9]{2})$/.exec(item.period);
  const month = periodMatch ? Number(periodMatch[1]) : 0;
  if (!Number.isInteger(year) || month < 1 || month > 12) return null;

  const numericValue = Number(item.value);
  const footnotes = Array.isArray(item.footnotes)
    ? item.footnotes
        .filter(isRecord)
        .map((note) => typeof note.text === "string" ? note.text.trim() : "")
        .filter(Boolean)
    : [];

  return {
    year,
    period: item.period,
    periodName: item.periodName,
    value: item.value.trim() !== "" && Number.isFinite(numericValue) ? numericValue : null,
    footnotes,
  };
}

function getLatest(observations: EconomicObservation[]): EconomicObservation | null {
  return [...observations].sort((a, b) => {
    const aPeriod = Number(a.period.slice(1));
    const bPeriod = Number(b.period.slice(1));
    return b.year - a.year || bPeriod - aPeriod;
  })[0] ?? null;
}

async function fetchBlsDatasetFromBls(): Promise<BlsDataset> {
  const now = new Date();
  const endYear = now.getUTCFullYear();
  const startYear = endYear - 2;
  const registrationKey = process.env.BLS_REGISTRATION_KEY;
  const endpointVersion = registrationKey ? "v2" : "v1";
  const proxyUrl = blsProxyUrl("series");
  const endpoint = proxyUrl ?? `${BLS_SOURCE.endpoint}/${endpointVersion}/timeseries/data/`;

  const requestBody: Record<string, unknown> = {
    seriesid: BLS_SOURCE.series.map((series) => series.id),
    startyear: String(startYear),
    endyear: String(endYear),
  };
  if (registrationKey) requestBody.registrationkey = registrationKey;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(proxyUrl ? blsProxyHeaders() : {}),
    },
    body: JSON.stringify(requestBody),
    signal: AbortSignal.timeout(12_000),
  });

  if (!response.ok) {
    throw new Error(`BLS request failed with HTTP ${response.status}.`);
  }

  const payload: unknown = await response.json();
  if (!isRecord(payload) || payload.status !== "REQUEST_SUCCEEDED") {
    const messages = isRecord(payload) && Array.isArray(payload.message)
      ? payload.message.filter((item): item is string => typeof item === "string")
      : [];
    throw new Error(messages[0] ?? "BLS did not return a successful response.");
  }

  const resultGroups = isRecord(payload) && Array.isArray(payload.Results)
    ? payload.Results
    : [];
  const firstGroup = resultGroups[0];
  const rawResults = isRecord(firstGroup) && Array.isArray(firstGroup.series)
    ? firstGroup.series
    : [];
  const results = rawResults.filter(isBlsSeriesResponse);
  if (results.length === 0) {
    throw new Error("BLS response did not contain a valid series collection.");
  }

  const series = BLS_SOURCE.series.map((definition): EconomicSeries => {
    const rawSeries = results.find((item) => item.seriesID === definition.id);
    if (!rawSeries || !Array.isArray(rawSeries.data)) {
      throw new Error(`BLS response is missing series ${definition.id}.`);
    }
    const observations = rawSeries.data
      .map(normalizeObservation)
      .filter((item): item is EconomicObservation => item !== null)
      .sort((a, b) => a.year - b.year || Number(a.period.slice(1)) - Number(b.period.slice(1)));

    return {
      ...definition,
      observations,
      latest: getLatest(observations),
    };
  });

  return {
    source: {
      id: BLS_SOURCE.id,
      publisher: BLS_SOURCE.publisher,
      sourceUrl: BLS_SOURCE.sourceUrl,
      endpointVersion,
      status: "connected",
      checkedAt: new Date().toISOString(),
      cacheSeconds: BLS_SOURCE.cacheSeconds,
    },
    series,
  };
}


const FRED_SERIES_IDS: Record<BlsSeriesKey, string> = {
  cpi: "CPIAUCSL",
  unemployment: "UNRATE",
  nonfarmPayrolls: "PAYEMS",
};

async function fetchFredBlsDataset(): Promise<BlsDataset> {
  const url = "https://fred.stlouisfed.org/graph/fredgraph.csv?id=CPIAUCSL,UNRATE,PAYEMS";
  const response = await fetch(url, {
    headers: { Accept: "text/csv" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error("FRED fallback request failed with HTTP " + response.status + ".");
  }

  const csv = (await response.text()).replace(/^\uFEFF/, "");
  const lines = csv.trim().split(/\r?\n/);
  if (lines.length < 2) throw new Error("FRED returned an empty economic series CSV.");

  const headers = lines[0].split(",").map((value) => value.trim());
  const dateIndex = headers.indexOf("observation_date");
  if (dateIndex < 0) throw new Error("FRED CSV is missing its observation date column.");

  const startYear = new Date().getUTCFullYear() - 2;
  const observationsByKey = new Map<BlsSeriesKey, EconomicObservation[]>(
    BLS_SOURCE.series.map((series) => [series.key, []]),
  );

  for (const line of lines.slice(1)) {
    const cells = line.split(",");
    const match = /^(\d{4})-(\d{2})-01$/.exec(cells[dateIndex]?.trim() ?? "");
    if (!match) continue;
    const year = Number(match[1]);
    const month = Number(match[2]);
    if (year < startYear || month < 1 || month > 12) continue;

    for (const definition of BLS_SOURCE.series) {
      const valueIndex = headers.indexOf(FRED_SERIES_IDS[definition.key]);
      const rawValue = valueIndex >= 0 ? cells[valueIndex]?.trim() : "";
      if (!rawValue || rawValue === ".") continue;
      const value = Number(rawValue);
      if (!Number.isFinite(value)) continue;

      observationsByKey.get(definition.key)?.push({
        year,
        period: "M" + String(month).padStart(2, "0"),
        periodName: new Date(Date.UTC(year, month - 1, 1)).toLocaleString("en-US", {
          month: "long",
          timeZone: "UTC",
        }),
        value,
        footnotes: [],
      });
    }
  }

  const series = BLS_SOURCE.series.map((definition): EconomicSeries => {
    const observations = observationsByKey.get(definition.key) ?? [];
    if (observations.length === 0) {
      throw new Error("FRED fallback is missing " + FRED_SERIES_IDS[definition.key] + ".");
    }
    return {
      ...definition,
      id: FRED_SERIES_IDS[definition.key],
      observations,
      latest: getLatest(observations),
    };
  });

  return {
    source: {
      id: "fred-bls-economic-series",
      publisher: "Federal Reserve Bank of St. Louis — FRED (series sourced from BLS)",
      sourceUrl: url,
      endpointVersion: "fred-csv",
      status: "connected",
      checkedAt: new Date().toISOString(),
      cacheSeconds: 3600,
    },
    series,
  };
}

export async function fetchBlsDataset(): Promise<BlsDataset> {
  try {
    return await fetchBlsDatasetFromBls();
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Unknown BLS API error.";
    const isTransportFailure = error instanceof TypeError ||
      (error instanceof Error && (
        error.name === "AbortError" ||
        error.message.startsWith("BLS request failed with HTTP ") ||
        error.message === "BLS did not return a successful response."
      ));
    if (!isTransportFailure) throw error;
    console.warn("[MarketPulse] BLS API unavailable; trying the FRED BLS-origin fallback.", detail);
    return fetchFredBlsDataset();
  }
}
