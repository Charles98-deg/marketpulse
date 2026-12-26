export const feedbackCategories = [
  "data_accuracy",
  "source_quality",
  "ai_analysis",
  "missing_event",
  "usability",
  "bug",
  "other",
] as const;

export type FeedbackCategory = (typeof feedbackCategories)[number];

export type ValidFeedbackInput = {
  category: FeedbackCategory;
  message: string;
  eventId: string | null;
  rating: number | null;
};

export function validateFeedback(value: unknown): ValidFeedbackInput | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  const category = input.category;
  const message = typeof input.message === "string" ? input.message.trim() : "";
  if (input.eventId !== undefined && input.eventId !== null && typeof input.eventId !== "string") return null;
  const eventId = typeof input.eventId === "string" ? input.eventId.trim() : "";
  const rating = input.rating === null || input.rating === undefined ? null : input.rating;

  if (!feedbackCategories.includes(category as FeedbackCategory)) return null;
  if (message.length < 5 || message.length > 4000) return null;
  if (eventId.length > 512) return null;
  if (rating !== null && (!Number.isInteger(rating) || (rating as number) < 1 || (rating as number) > 5)) return null;

  return {
    category: category as FeedbackCategory,
    message,
    eventId: eventId || null,
    rating: rating as number | null,
  };
}
