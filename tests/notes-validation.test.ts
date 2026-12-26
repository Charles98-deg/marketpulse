import { describe, expect, it } from "vitest";
import { isValidResearchEventId, validateResearchNote } from "../lib/notes-validation";

describe("private research note validation", () => {
  it("trims and accepts a valid note", () => {
    expect(validateResearchNote({
      eventId: "  bls-cpi-2026  ",
      title: "  CPI follow-up  ",
      body: "  Check the revised seasonal adjustment.  ",
    })).toEqual({
      eventId: "bls-cpi-2026",
      title: "CPI follow-up",
      body: "Check the revised seasonal adjustment.",
    });
  });

  it("rejects empty bodies and oversized fields", () => {
    expect(validateResearchNote({ eventId: "event-1", title: "", body: " " })).toBeNull();
    expect(validateResearchNote({ eventId: "event-1", title: "x".repeat(161), body: "note" })).toBeNull();
    expect(validateResearchNote({ eventId: "event-1", title: "", body: "x".repeat(8001) })).toBeNull();
  });

  it("rejects malformed payloads and invalid event identifiers", () => {
    expect(validateResearchNote(null)).toBeNull();
    expect(validateResearchNote([])).toBeNull();
    expect(isValidResearchEventId(null)).toBe(false);
    expect(isValidResearchEventId("")).toBe(false);
    expect(isValidResearchEventId("x".repeat(513))).toBe(false);
  });
});
