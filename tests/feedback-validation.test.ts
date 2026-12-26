import { describe, expect, it } from "vitest";
import { validateFeedback } from "../lib/feedback-validation";

describe("beta feedback validation", () => {
  it("trims and accepts a valid feedback submission", () => {
    expect(validateFeedback({
      category: "ai_analysis",
      rating: 4,
      message: "  The source context was useful.  ",
      eventId: "  event-123  ",
    })).toEqual({
      category: "ai_analysis",
      rating: 4,
      message: "The source context was useful.",
      eventId: "event-123",
    });
  });

  it("accepts general feedback without a linked event or rating", () => {
    expect(validateFeedback({
      category: "usability",
      message: "The filters are easy to use.",
    })).toMatchObject({ eventId: null, rating: null });
  });

  it("rejects invalid categories, short messages, oversized fields and bad ratings", () => {
    expect(validateFeedback({ category: "unknown", message: "Valid message" })).toBeNull();
    expect(validateFeedback({ category: "bug", message: "no" })).toBeNull();
    expect(validateFeedback({ category: "bug", message: "x".repeat(4001) })).toBeNull();
    expect(validateFeedback({ category: "bug", message: "Valid message", rating: 6 })).toBeNull();
    expect(validateFeedback({ category: "bug", message: "Valid message", eventId: {} })).toBeNull();
  });
});
