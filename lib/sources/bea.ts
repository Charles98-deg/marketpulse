export const BEA_PCE_SOURCE = {
  id: "bea-pce-api",
  publisher: "U.S. Bureau of Economic Analysis",
  endpoint: "https://apps.bea.gov/api/data/",
  sourceUrl: "https://www.bea.gov/data/personal-consumption-expenditures-price-index",
  tableName: "T20304",
  cacheSeconds: 3600,
  series: [
    {
      lineNumber: "1",
      key: "headline",
      name: "PCE price index",
      description: "Personal consumption expenditures price index",
    },
    {
      lineNumber: "25",
      key: "core",
      name: "Core PCE price index",
      description: "PCE price index excluding food and energy",
    },
  ],
} as const;

export type BeaPceObservation = {
  year: number;
  period: string;
  periodName: string;
  value: number | null;
  unit: string;
  metric: string;
};

export type BeaPceSeries = {
  lineNumber: string;
  key: "headline" | "core";
  name: string;
  description: string;
  observations: BeaPceObservation[];
  latest: BeaPceObservation | null;
};

export type BeaPceDataset = {
  source: {
    id: string;
    publisher: string;
    sourceUrl: string;
    tableName: string;
    checkedAt: string;
    cacheSeconds: number;
    status: "connected";
  };
  series: BeaPceSeries[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeBeaObservation(item: unknown): BeaPceObservation | null {
  if (!isRecord(item)) return null;
  const lineNumber = String(item.LineNumber ?? "");
  const definition = BEA_PCE_SOURCE.series.find((series) => series.lineNumber === lineNumber);
  if (!definition || typeof item.TimePeriod !== "string") return null;

  const match = /^(\d{4})M(\d{1,2})$/.exec(item.TimePeriod);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;

  const rawValue = typeof item.DataValue === "string" || typeof item.DataValue === "number"
    ? String(item.DataValue)
    : "";
  const numericValue = Number(rawValue.replace(/,/g, ""));
  const value = rawValue.trim() !== "" && Number.isFinite(numericValue) ? numericValue : null;

  return {
    year,
    period: item.TimePeriod,
    periodName: new Date(Date.UTC(year, month - 1, 1)).toLocaleString("en-US", {
      month: "long",
      timeZone: "UTC",
    }),
    value,
    unit: typeof item.CL_UNIT === "string" ? item.CL_UNIT : "Index",
    metric: typeof item.Metric_Name === "string" ? item.Metric_Name : "Price index",
  };
}

export function parseBeaPceResponse(payload: unknown): BeaPceSeries[] {
  if (!isRecord(payload) || !isRecord(payload.BEAAPI)) {
    throw new Error("BEA response did not contain the expected API envelope.");
  }

  const beaApi = payload.BEAAPI;
  const results = isRecord(beaApi.Results) ? beaApi.Results : null;
  const rawData = results && Array.isArray(results.Data) ? results.Data : null;

  if (!rawData) {
    const error = results && typeof results.Error === "string" ? results.Error : null;
    throw new Error(error ?? "BEA response did not contain a data collection.");
  }

  return BEA_PCE_SOURCE.series.map((definition): BeaPceSeries => {
    const observations = rawData
      .map(normalizeBeaObservation)
      .filter((item): item is BeaPceObservation => item !== null)
      .filter((item) => {
        const raw = rawData.find((candidate) =>
          isRecord(candidate) &&
          String(candidate.LineNumber ?? "") === definition.lineNumber &&
          candidate.TimePeriod === item.period,
        );
        return Boolean(raw);
      })
      .sort((a, b) => a.year - b.year || a.period.localeCompare(b.period));

    return {
      ...definition,
      observations,
      latest: observations[observations.length - 1] ?? null,
    };
  });
}

export async function fetchBeaPceDataset(): Promise<BeaPceDataset> {
  const apiKey = process.env.BEA_API_KEY;
  if (!apiKey) {
    throw new Error("BEA_API_KEY is not configured.");
  }

  const endYear = new Date().getUTCFullYear();
  const params = new URLSearchParams({
    UserID: apiKey,
    method: "GetData",
    DatasetName: "NIPA",
    TableName: BEA_PCE_SOURCE.tableName,
    Frequency: "M",
    Year: (endYear - 1) + "," + endYear,
    LineNumber: BEA_PCE_SOURCE.series.map((series) => series.lineNumber).join(","),
    ResultFormat: "JSON",
  });

  const response = await fetch(BEA_PCE_SOURCE.endpoint + "?" + params.toString(), {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12_000),
  });

  if (!response.ok) {
    throw new Error("BEA request failed with HTTP " + response.status + ".");
  }

  const payload: unknown = await response.json();
  const series = parseBeaPceResponse(payload);

  if (series.some((item) => item.observations.length === 0)) {
    throw new Error("BEA did not return all configured PCE series.");
  }

  return {
    source: {
      id: BEA_PCE_SOURCE.id,
      publisher: BEA_PCE_SOURCE.publisher,
      sourceUrl: BEA_PCE_SOURCE.sourceUrl,
      tableName: BEA_PCE_SOURCE.tableName,
      checkedAt: new Date().toISOString(),
      cacheSeconds: BEA_PCE_SOURCE.cacheSeconds,
      status: "connected",
    },
    series,
  };
}
