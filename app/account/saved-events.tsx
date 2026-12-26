"use client";

import { useEffect, useState } from "react";
import { BookmarkX, ExternalLink, RefreshCw } from "lucide-react";

type SavedEvent = {
  id: string;
  title: string;
  category: string;
  publisher: string;
  source_url: string;
  published_at: string | null;
  event_at: string | null;
  createdAt: string;
};

function formatDate(value: string | null) {
  if (!value) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export function SavedEventsPanel() {
  const [events, setEvents] = useState<SavedEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setMessage("");
      try {
        const response = await fetch("/api/saved-events", {
          signal: controller.signal,
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Saved events could not be loaded.");
        if (!controller.signal.aborted) {
          setEvents(Array.isArray(data.savedEvents) ? data.savedEvents : []);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setMessage(error instanceof Error ? error.message : "Saved events could not be loaded.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  async function removeEvent(eventId: string) {
    setRemoving(eventId);
    setMessage("");
    try {
      const response = await fetch("/api/saved-events", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "The event could not be removed.");
      setEvents((current) => current.filter((event) => event.id !== eventId));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The event could not be removed.");
    } finally {
      setRemoving(null);
    }
  }

  return (
    <section id="saved-events" className="panel saved-events-panel">
      <div className="panel-header">
        <div>
          <div className="panel-title">Saved events</div>
          <div className="panel-meta panel-meta-spaced">Primary-source records saved to your workspace</div>
        </div>
        <span className="panel-meta">{events.length} saved</span>
      </div>

      {loading ? (
        <div className="economic-state"><RefreshCw size={14} className="spin-icon" /> Loading saved events…</div>
      ) : events.length === 0 ? (
        <div className="empty-state">You have not saved any events yet. Save a primary-source event from the terminal.</div>
      ) : (
        <div className="saved-event-list">
          {events.map((event) => (
            <article className="saved-event-row" key={event.id}>
              <div>
                <span className="event-category">{event.category}</span>
                <div className="saved-event-title">{event.title}</div>
                <div className="saved-event-meta">{event.publisher} · {formatDate(event.event_at ?? event.published_at)}</div>
                <a className="source-link" href={event.source_url} target="_blank" rel="noreferrer">
                  Original source <ExternalLink size={11} />
                </a>
              </div>
              <button
                className="remove-saved-event"
                onClick={() => void removeEvent(event.id)}
                disabled={removing !== null}
                aria-label={"Remove " + event.title + " from saved events"}
              >
                <BookmarkX size={14} />
              </button>
            </article>
          ))}
        </div>
      )}
      {message && <div className="auth-message saved-event-message" role="alert">{message}</div>}
    </section>
  );
}
