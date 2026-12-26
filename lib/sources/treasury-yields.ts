export const TREASURY_YIELD_SOURCE = {
  id: "treasury-daily-yield-curve",
  publisher: "U.S. Department of the Treasury",
  pageUrl: "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView",
  cacheSeconds: 21_600,
} as const;

export type TreasuryYieldPoint = {
  maturity: "2Y" | "5Y" | "10Y" | "30Y";
  yieldPercent: number;
  changeBasisPoints: number | null;
};

export type TreasuryYieldContext = {
  sourceId: string;
  publisher: string;
  sourceUrl: string;
  checkedAt: string;
  effectiveDate: string;
  dataType: "daily_closing_market_derived";
  delayNote: string;
  yields: TreasuryYieldPoint[];
};

type CsvRow = {
  date: string;
  dateOnly: string;
  values: Record<string, number>;
};

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let value = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        value += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      fields.push(value.trim());
      value = "";
    } else {
      value += char;
    }
  }

  fields.push(value.trim());
  return fields;
}

function parseTreasuryDate(value: string): string | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const month = Number(match[1]);
  const day = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) return null;
  return date.toISOString().slice(0, 10);
}

export function parseTreasuryYieldCsv(csv: string): CsvRow[] {
  if (csv.length > 1_000_000) {
    throw new Error("Treasury CSV exceeds the permitted response size.");
  }

  const lines = csv.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) throw new Error("Treasury CSV contains no yield observations.");

  const headers = parseCsvLine(lines[0]);
  const dateIndex = headers.findIndex((header) => header.toLowerCase() === "date");
  const maturityNames = ["2 Yr", "5 Yr", "10 Yr", "30 Yr"] as const;
  const indices = Object.fromEntries(
    maturityNames.map((name) => [name, headers.findIndex((header) => header === name)]),
  ) as Record<(typeof maturityNames)[number], number>;

  if (dateIndex < 0 || maturityNames.some((name) => indices[name] < 0)) {
    throw new Error("Treasury CSV is missing required maturity columns.");
  }

  return lines.slice(1).flatMap((line): CsvRow[] => {
    const fields = parseCsvLine(line);
    const date = parseTreasuryDate(fields[dateIndex] ?? "");
    if (!date) return [];

    const values: Record<string, number> = {};
    for (const name of maturityNames) {
      const rawValue = fields[indices[name]]?.trim() ?? "";
      if (!rawValue) return [];
      const value = Number(rawValue);
      if (!Number.isFinite(value)) return [];
      values[name] = value;
    }

    return [{ date: fields[dateIndex], dateOnly: date, values }];
  }).sort((a, b) => a.dateOnly.localeCompare(b.dateOnly));
}

function csvUrl(yearMonth: string): string {
  return "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/all/" +
    yearMonth +
    "?type=daily_treasury_yield_curve&page=&_format=csv&field_tdr_date_value_month=" +
    yearMonth;
}

function previousMonth(year: number, month: number): string {
  const date = new Date(Date.UTC(year, month - 2, 1));
  return date.getUTCFullYear() + String(date.getUTCMonth() + 1).padStart(2, "0");
}

export async function fetchTreasuryYieldContext(): Promise<TreasuryYieldContext> {
  const now = new Date();
  const currentMonth = now.getUTCFullYear() + String(now.getUTCMonth() + 1).padStart(2, "0");
  const priorMonth = previousMonth(now.getUTCFullYear(), now.getUTCMonth() + 1);
  const months = [priorMonth, currentMonth];

  const responses = await Promise.allSettled(months.map(async (month) => {
    const response = await fetch(csvUrl(month), {
      headers: { Accept: "text/csv,application/csv;q=0.9,*/*;q=0.8" },
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) throw new Error("Treasury CSV request failed with HTTP " + response.status + ".");
    return parseTreasuryYieldCsv(await response.text());
  }));

  const rows = responses
    .flatMap((result) => result.status === "fulfilled" ? result.value : [])
    .filter((row, index, all) => all.findIndex((item) => item.dateOnly === row.dateOnly) === index)
    .sort((a, b) => a.dateOnly.localeCompare(b.dateOnly));

  if (rows.length === 0) throw new Error("No Treasury yield observations were available.");

  const latest = rows[rows.length - 1];
  const previous = rows.length > 1 ? rows[rows.length - 2] : null;
  const maturities = [
    ["2Y", "2 Yr"],
    ["5Y", "5 Yr"],
    ["10Y", "10 Yr"],
    ["30Y", "30 Yr"],
  ] as const;

  const checkedAt = new Date().toISOString();

  return {
    sourceId: TREASURY_YIELD_SOURCE.id,
    publisher: TREASURY_YIELD_SOURCE.publisher,
    sourceUrl: TREASURY_YIELD_SOURCE.pageUrl,
    checkedAt,
    effectiveDate: latest.dateOnly,
    dataType: "daily_closing_market_derived",
    delayNote: "Daily par yields are derived from indicative closing market bid quotations. This is daily context, not an intraday quote or proof of a reaction to a specific event.",
    yields: maturities.map(([maturity, column]) => ({
      maturity,
      yieldPercent: latest.values[column],
      changeBasisPoints: previous
        ? Math.round((latest.values[column] - previous.values[column]) * 1000) / 10
        : null,
    })),
  };
}
