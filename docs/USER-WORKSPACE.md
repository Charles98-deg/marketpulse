# User Workspace

## Private event research notes

MarketPulse allows an authenticated user to keep one private research note per event.

- Notes are tied to a normalized event ID.
- Each note has a title (maximum 160 characters) and body (maximum 8,000 characters).
- Users can create, update and delete only their own notes.
- The \`research_notes\` table uses Supabase Row Level Security and \`auth.uid() = user_id\` policies for all operations.
- The API derives the user ID from the verified Supabase session. It never accepts a client-supplied user ID.
- Notes are not public and are not sent to Gemini.
- If the event has not yet been persisted by the scheduled ingestion workflow, the API returns a conflict explaining that the user should retry after the next source sync.

### API

- \`GET /api/notes?eventId=...\` — retrieve the signed-in user's note for one event.
- \`POST /api/notes\` — upsert a note using \`{ eventId, title, body }\`.
- \`DELETE /api/notes?eventId=...\` — delete the signed-in user's note for one event.

Migration: \`supabase/migrations/0006_research_notes.sql\`.

## Beta feedback

Signed-in users can submit feedback categories for data accuracy, source quality, AI analysis, missing events, usability, bugs or other issues. Feedback is stored privately in `beta_feedback`; users can submit but cannot read other submissions. The event ID is attached when feedback is submitted from a selected event. The operator reviews submissions in the Supabase dashboard using an authorised admin account.

Migration: `supabase/migrations/0008_beta_feedback.sql`.
