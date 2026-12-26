"use client";

import { useEffect, useState } from "react";
import { FileText, Save, Trash2 } from "lucide-react";

type ResearchNote = {
  id: string;
  event_id: string;
  title: string;
  body: string;
  created_at: string;
  updated_at: string;
};

type NoteStatus = "loading" | "ready" | "saving" | "sign_in" | "unavailable" | "error";

export function EventResearchNote({
  eventId,
  eventTitle,
}: {
  eventId: string;
  eventTitle: string;
}) {
  const [noteId, setNoteId] = useState<string | null>(null);
  const [title, setTitle] = useState(eventTitle);
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<NoteStatus>("loading");
  const [message, setMessage] = useState("");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setNoteId(null);
    setTitle(eventTitle);
    setBody("");
    setStatus("loading");
    setMessage("");
    setDirty(false);

    async function loadNote() {
      try {
        const response = await fetch(
          "/api/notes?eventId=" + encodeURIComponent(eventId),
          { signal: controller.signal, cache: "no-store" },
        );

        if (response.status === 401) {
          if (!controller.signal.aborted) setStatus("sign_in");
          return;
        }
        if (response.status === 503) {
          if (!controller.signal.aborted) setStatus("unavailable");
          return;
        }
        if (!response.ok) throw new Error("Could not load this note.");

        const payload = await response.json();
        if (controller.signal.aborted) return;

        const note = payload.note as ResearchNote | null;
        if (note) {
          setNoteId(note.id);
          setTitle(note.title || eventTitle);
          setBody(note.body);
        }
        setStatus("ready");
      } catch {
        if (!controller.signal.aborted) {
          setStatus("error");
          setMessage("Could not load the research note. Try again.");
        }
      }
    }

    void loadNote();
    return () => controller.abort();
  }, [eventId, eventTitle]);

  async function saveNote() {
    if (!body.trim() || status === "saving") return;
    setStatus("saving");
    setMessage("");

    try {
      const response = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, title, body }),
      });
      const payload = await response.json();

      if (response.status === 401) {
        setStatus("sign_in");
        return;
      }
      if (!response.ok) throw new Error(payload.error ?? "The note could not be saved.");

      setNoteId(payload.note.id);
      setStatus("ready");
      setDirty(false);
      setMessage("Saved privately to your account.");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "The note could not be saved.");
    }
  }

  async function deleteNote() {
    if (!noteId || status === "saving") return;
    setStatus("saving");
    setMessage("");

    try {
      const response = await fetch("/api/notes?eventId=" + encodeURIComponent(eventId), {
        method: "DELETE",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "The note could not be deleted.");

      setNoteId(null);
      setTitle(eventTitle);
      setBody("");
      setDirty(false);
      setStatus("ready");
      setMessage("Research note deleted.");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "The note could not be deleted.");
    }
  }

  return (
    <section id="research-notes" className="event-research-note" aria-labelledby="research-note-title">
      <div className="research-note-heading">
        <div>
          <div className="detail-label">PRIVATE WORKSPACE</div>
          <h3 id="research-note-title"><FileText size={13} /> Research note</h3>
        </div>
        {noteId && <span className="research-note-saved">Saved</span>}
      </div>
      <p className="research-note-hint">Private to your account. Do not store passwords, API keys or account credentials here.</p>

      {status === "loading" ? (
        <p className="research-note-message">Loading your private note…</p>
      ) : status === "sign_in" ? (
        <p className="research-note-message">
          <a href="/sign-in">Sign in</a> to create a private research note for this event.
        </p>
      ) : status === "unavailable" ? (
        <p className="research-note-message">Private research notes are unavailable until Supabase is configured.</p>
      ) : (
        <>
          <label className="research-note-field">
            <span>Note title</span>
            <input
              value={title}
              maxLength={160}
              onChange={(event) => {
                setTitle(event.target.value);
                setDirty(true);
              }}
            />
          </label>
          <label className="research-note-field">
            <span>Your observations and questions</span>
            <textarea
              rows={5}
              maxLength={8000}
              value={body}
              placeholder="Record what you want to verify, the evidence you are watching, or questions to revisit…"
              onChange={(event) => {
                setBody(event.target.value);
                setDirty(true);
              }}
            />
          </label>
          <div className="research-note-actions">
            <button
              className="analysis-button"
              onClick={() => void saveNote()}
              disabled={status === "saving" || !body.trim() || (!dirty && Boolean(noteId))}
            >
              <Save size={12} />
              {status === "saving" ? "Saving…" : noteId ? "Update note" : "Save note"}
            </button>
            {noteId && (
              <button className="research-note-delete" onClick={() => void deleteNote()} disabled={status === "saving"}>
                <Trash2 size={12} /> Delete
              </button>
            )}
          </div>
          {message && <p className="research-note-message" role="status">{message}</p>}
        </>
      )}
    </section>
  );
}
