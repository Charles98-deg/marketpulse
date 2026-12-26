import { describe, expect, it } from "vitest";
import { parseTreasuryYieldCsv } from "../lib/sources/treasury-yields";

const csv = `Date,1 Mo,1.5 Mo,2 Mo,3 Mo,4 Mo,6 Mo,1 Yr,2 Yr,3 Yr,5 Yr,7 Yr,10 Yr,20 Yr,30 Yr
12/23/2026,4.35,4.42,4.46,4.46,4.57,4.66,4.75,4.86,4.86,4.87,4.93,5.03,5.45,5.42
12/24/2026,4.35,4.44,4.48,4.46,4.57,4.66,4.77,4.85,4.85,4.86,4.93,5.04,5.46,5.43`;

describe("Treasury yield CSV adapter", () => {
  it("parses maturity columns and normalizes dates", () => {
    const rows = parseTreasuryYieldCsv(csv);
    expect(rows).toHaveLength(2);
    expect(rows[1]).toMatchObject({
      dateOnly: "2026-12-24",
      values: {
        "2 Yr": 4.85,
        "5 Yr": 4.86,
        "10 Yr": 5.04,
        "30 Yr": 5.43,
      },
    });
  });

  it("rejects CSV documents without required maturities", () => {
    expect(() => parseTreasuryYieldCsv("Date,2 Yr\n12/24/2026,4.85")).toThrow("missing required maturity columns");
  });

  it("rejects invalid or incomplete observation rows", () => {
    expect(parseTreasuryYieldCsv("Date,2 Yr,5 Yr,10 Yr,30 Yr\nbad-date,4,4,4,4")).toEqual([]);
    expect(parseTreasuryYieldCsv("Date,2 Yr,5 Yr,10 Yr,30 Yr\n12/24/2026,4.8,,5,5")).toEqual([]);
  });
});
