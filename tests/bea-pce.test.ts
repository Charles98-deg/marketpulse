import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchBeaPceDataset, parseBeaPceResponse } from "../lib/sources/bea";

const payload = {
  BEAAPI: {
    Results: {
      Data: [
        {
          LineNumber: "1",
          LineDescription: "Personal consumption expenditures (PCE)",
          TimePeriod: "2026M11",
          DataValue: "132.500",
          CL_UNIT: "Index 2017=100",
          Metric_Name: "Fisher price index",
        },
        {
          LineNumber: "1",
          LineDescription: "Personal consumption expenditures (PCE)",
          TimePeriod: "2026M2",
          DataValue: "130.250",
          CL_UNIT: "Index 2017=100",
          Metric_Name: "Fisher price index",
        },
        {
          LineNumber: "25",
          LineDescription: "PCE excluding food and energy",
          TimePeriod: "2026M11",
          DataValue: "131.800",
          CL_UNIT: "Index 2017=100",
          Metric_Name: "Fisher price index",
        },
        {
          LineNumber: "25",
          LineDescription: "PCE excluding food and energy",
          TimePeriod: "2026M2",
          DataValue: "129.900",
          CL_UNIT: "Index 2017=100",
          Metric_Name: "Fisher price index",
        },
      ],
    },
  },
};


afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("BEA PCE adapter", () => {
  it("keeps headline and core PCE observations in their own series", () => {
    const series = parseBeaPceResponse(payload);

    expect(series).toHaveLength(2);
    expect(series[0].latest).toMatchObject({
      year: 2026,
      period: "2026M11",
      value: 132.5,
    });
    expect(series[1].latest).toMatchObject({
      year: 2026,
      period: "2026M11",
      value: 131.8,
    });
    expect(series[0].observations).toHaveLength(2);
    expect(series[1].observations).toHaveLength(2);
  });


  it("uses the FRED secondary distribution when the direct BEA key is absent", async () => {
    vi.stubEnv("BEA_API_KEY", "");
    const csv = [
      "observation_date,PCEPI,PCEPILFE",
      "2026-10-01,132.500,131.400",
      "2026-11-01,132.847,131.710",
    ].join("\n");
    const fetchMock = vi.fn().mockResolvedValue(new Response(csv, {
      status: 200,
      headers: { "Content-Type": "text/csv" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const dataset = await fetchBeaPceDataset();

    expect(dataset.source.publisher).toContain("FRED");
    expect(dataset.series[0].latest?.value).toBe(132.847);
    expect(dataset.series[1].latest?.value).toBe(131.71);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("rejects a malformed BEA response", () => {
    expect(() => parseBeaPceResponse({ invalid: true })).toThrow("expected API envelope");
  });

  it("rejects an API response without data", () => {
    expect(() => parseBeaPceResponse({ BEAAPI: { Results: { Error: "Invalid key" } } }))
      .toThrow("Invalid key");
  });
});
