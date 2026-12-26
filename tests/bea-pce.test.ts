import { describe, expect, it } from "vitest";
import { parseBeaPceResponse } from "../lib/sources/bea";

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

  it("rejects a malformed BEA response", () => {
    expect(() => parseBeaPceResponse({ invalid: true })).toThrow("expected API envelope");
  });

  it("rejects an API response without data", () => {
    expect(() => parseBeaPceResponse({ BEAAPI: { Results: { Error: "Invalid key" } } }))
      .toThrow("Invalid key");
  });
});
