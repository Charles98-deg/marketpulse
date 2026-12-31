import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchBlsDataset } from "../lib/sources/bls";

const validPayload = {
  status: "REQUEST_SUCCEEDED",
  Results: [{
    series: [
      {
        seriesID: "CUSR0000SA0",
        data: [
          { year: "2026", period: "M11", periodName: "November", value: "324.5", footnotes: [] },
          { year: "2026", period: "M13", periodName: "Annual", value: "320.0", footnotes: [] },
          { year: "2026", period: "M10", periodName: "October", value: "323.9", footnotes: [] },
        ],
      },
      {
        seriesID: "LNS14000000",
        data: [
          { year: "2026", period: "M11", periodName: "November", value: "4.2", footnotes: [] },
        ],
      },
      {
        seriesID: "CES0000000001",
        data: [
          { year: "2026", period: "M11", periodName: "November", value: "159000.5", footnotes: [] },
        ],
      },
    ],
  }],
};

function mockBlsResponse(payload: unknown, status = 200) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(payload), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("BLS economic data adapter", () => {
  it("normalizes the configured monthly series and excludes annual M13 records", async () => {
    vi.stubEnv("BLS_REGISTRATION_KEY", "");
    const fetchMock = mockBlsResponse(validPayload);

    const dataset = await fetchBlsDataset();

    expect(dataset.source.publisher).toBe("U.S. Bureau of Labor Statistics");
    expect(dataset.source.endpointVersion).toBe("v1");
    expect(dataset.series).toHaveLength(3);
    expect(dataset.series[0].latest).toMatchObject({
      year: 2026,
      period: "M11",
      value: 324.5,
    });
    expect(dataset.series[0].observations).toHaveLength(2);
    expect(dataset.series[1].latest?.value).toBe(4.2);
    expect(dataset.series[2].latest?.value).toBe(159000.5);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain("/v1/timeseries/data/");
    expect(options?.method).toBe("POST");
    expect(options?.cache).toBeUndefined();
    expect(JSON.parse(String(options?.body)).seriesid).toEqual([
      "CUSR0000SA0",
      "LNS14000000",
      "CES0000000001",
    ]);
  });

  it("uses the registered v2 endpoint when a registration key is configured", async () => {
    vi.stubEnv("BLS_REGISTRATION_KEY", "test-registration-key");
    const fetchMock = mockBlsResponse(validPayload);

    const dataset = await fetchBlsDataset();

    expect(dataset.source.endpointVersion).toBe("v2");
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain("/v2/timeseries/data/");
    expect(JSON.parse(String(options?.body)).registrationkey).toBe("test-registration-key");
  });

  it("uses the FRED fallback when BLS rejects a configured series", async () => {
    const fredCsv = [
      "observation_date,CPIAUCSL,UNRATE,PAYEMS",
      "2026-11-01,324.5,4.2,159000",
    ].join("\n");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        status: "REQUEST_NOT_PROCESSED",
        message: ["Invalid series ID"],
      }), { status: 200, headers: { "Content-Type": "application/json" } }))
      .mockResolvedValueOnce(new Response(fredCsv, { status: 200, headers: { "Content-Type": "text/csv" } }));
    vi.stubGlobal("fetch", fetchMock);

    const dataset = await fetchBlsDataset();

    expect(dataset.source.publisher).toContain("FRED");
    expect(dataset.series[0].latest?.value).toBe(324.5);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("uses the FRED fallback when BLS omits one configured series", async () => {
    const fredCsv = [
      "observation_date,CPIAUCSL,UNRATE,PAYEMS",
      "2026-11-01,324.5,4.2,159000",
    ].join("\n");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        status: "REQUEST_SUCCEEDED",
        Results: [{ series: validPayload.Results[0].series.slice(0, 2) }],
      }), { status: 200, headers: { "Content-Type": "application/json" } }))
      .mockResolvedValueOnce(new Response(fredCsv, { status: 200, headers: { "Content-Type": "text/csv" } }));
    vi.stubGlobal("fetch", fetchMock);

    const dataset = await fetchBlsDataset();

    expect(dataset.source.publisher).toContain("FRED");
    expect(dataset.series[2].latest?.value).toBe(159000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });


  it("uses FRED when BLS returns a non-success API status", async () => {
    vi.stubEnv("BLS_REGISTRATION_KEY", "");
    const fredCsv = [
      "observation_date,CPIAUCSL,UNRATE,PAYEMS",
      "2026-11-01,324.5,4.2,159000",
    ].join("\n");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        status: "REQUEST_NOT_PROCESSED",
        message: ["BLS upstream temporarily unavailable"],
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }))
      .mockResolvedValueOnce(new Response(fredCsv, {
        status: 200,
        headers: { "Content-Type": "text/csv" },
      }));
    vi.stubGlobal("fetch", fetchMock);

    const dataset = await fetchBlsDataset();

    expect(dataset.source.publisher).toContain("FRED");
    expect(dataset.series[0].latest?.value).toBe(324.5);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("uses the FRED BLS-origin fallback when the BLS transport is unavailable", async () => {
    vi.stubEnv("BLS_REGISTRATION_KEY", "");
    const fredCsv = [
      "observation_date,CPIAUCSL,UNRATE,PAYEMS",
      "2024-01-01,308.0,3.7,157000",
      "2026-11-01,324.5,4.2,159000",
    ].join("\n");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("{}", { status: 503 }))
      .mockResolvedValueOnce(new Response(fredCsv, {
        status: 200,
        headers: { "Content-Type": "text/csv" },
      }));
    vi.stubGlobal("fetch", fetchMock);

    const dataset = await fetchBlsDataset();

    expect(dataset.source.publisher).toContain("FRED");
    expect(dataset.source.endpointVersion).toBe("fred-csv");
    expect(dataset.series[0].latest?.value).toBe(324.5);
    expect(dataset.series[1].latest?.value).toBe(4.2);
    expect(dataset.series[2].latest?.value).toBe(159000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
