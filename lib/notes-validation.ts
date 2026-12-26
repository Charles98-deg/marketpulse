export type ValidResearchNoteInput = {
  eventId: string;
  title: string;
  body: string;
};

export function isValidResearchEventId(value: string | null): value is string {
  return Boolean(value && value.trim().length > 0 && value.length <= 512);
}

export function validateResearchNote(value: unknown): ValidResearchNoteInput | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;

  const payload = value as Record<string, unknown>;
  const eventId = typeof payload.eventId === "string" ? payload.eventId.trim() : "";
  const title = typeof payload.title === "string" ? payload.title.trim() : "";
  const body = typeof payload.body === "string" ? payload.body.trim() : "";

  if (!isValidResearchEventId(eventId)) return null;
  if (title.length > 160 || body.length < 1 || body.length > 8000) return null;

  return { eventId, title, body };
}
