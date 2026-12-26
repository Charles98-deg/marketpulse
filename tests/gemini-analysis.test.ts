import { describe, expect, it, vi } from "vitest";

vi.mock("../lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));
import { parseAnalysisOutput } from "../lib/ai/gemini-analysis";

const allowed = ["NAS100", "US30", "US500", "XAUUSD"];

describe("MarketPulse Gemini output contract", () => {
  it("accepts only allowed instruments and removes duplicate or unknown symbols", () => {
    const parsed = parseAnalysisOutput({
      summary: "A concise source-grounded summary.",
      whyItMayMatter: "The event can affect rate expectations through its policy implications.",
      instrumentChannels: [
        {
          symbol: "NAS100",
          transmissionChannel: "Discount-rate sensitivity.",
          conditionalScenario: "If yields rise, valuation pressure could increase.",
          confirmationEvidence: "A sustained move in timestamped Treasury yields.",
          contraryEvidence: "Yields fall or technology shares strengthen despite higher yields.",
        },
        {
          symbol: "NAS100",
          transmissionChannel: "Duplicate symbol should be removed.",
          conditionalScenario: "If...",
          confirmationEvidence: "Evidence.",
          contraryEvidence: "Contrary evidence.",
        },
        {
          symbol: "BTCUSD",
          transmissionChannel: "Unsupported instrument.",
          conditionalScenario: "If...",
          confirmationEvidence: "Evidence.",
          contraryEvidence: "Contrary evidence.",
        },
      ],
      uncertainties: ["No market price observations are connected."],
      whatToWatch: ["Review the original statement and Treasury yields."],
    }, { affectedInstruments: allowed });

    expect(parsed?.instrumentChannels).toHaveLength(1);
    expect(parsed?.instrumentChannels[0].symbol).toBe("NAS100");
  });

  it("rejects output missing uncertainty and monitoring fields", () => {
    expect(parseAnalysisOutput({
      summary: "Summary",
      whyItMayMatter: "Reason",
      instrumentChannels: [],
    }, { affectedInstruments: allowed })).toBeNull();
  });

  it("rejects output without a substantive summary", () => {
    expect(parseAnalysisOutput({
      summary: "",
      whyItMayMatter: "Reason",
      instrumentChannels: [],
      uncertainties: [],
      whatToWatch: [],
    }, { affectedInstruments: allowed })).toBeNull();
  });
});
