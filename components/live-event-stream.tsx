"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { EventResearchNote } from "@/components/event-research-note";
import { BetaFeedbackForm } from "@/components/beta-feedback-form";
import {
  AlertTriangle, Bookmark, BookmarkCheck, ExternalLink, RefreshCw, Search, Sparkles, X,
} from "lucide-react";
import type {
  EventSourceStatus,
  IntelligenceEvent,
  IntelligenceFeed,
} from "@/lib/intelligence-events";

type CategoryFilter = "All" | "Macro" | "Central banks" | "Geopolitics";
type EventStateFilter = "All events" | "Upcoming" | "Published";
const EMPTY_EVENTS: IntelligenceEvent[] = [];

type Analysis = {
  eventId: string;
  model: string;
  generatedAt: string;
  summary: string;
  whyItMayMatter: string;
  instrumentChannels: Array<{
    symbol: string;
    transmissionChannel: string;
    conditionalScenario: string;
    confirmationEvidence: string;
    contraryEvidence: string;
  }>;
  uncertainties: string[];
  whatToWatch: string[];
  marketConfirmation: "not_available";
  persistenceStatus: "saved" | "not_configured" | "not_saved";
};

type AnalysisState =
  | { eventId: string; status: "loading" }
  | { eventId: string; status: "ready"; analysis: Analysis }
  | { eventId: string; status: "error"; message: string };
type State =
  | { status: "loading" }
  | { status: "ready"; feed: IntelligenceFeed }
  | { status: "error"; message: string };

const categories: CategoryFilter[] = ["All", "Macro", "Central banks", "Geopolitics"];
const eventStateFilters: EventStateFilter[] = ["All events", "Upcoming", "Published"];
const instruments = ["NAS100", "US30", "US500", "XAUUSD"];

function formatDate(
  value: string | null,
  precision: IntelligenceEvent["eventTimePrecision"] = null,
) {
  if (!value) return "Not provided";
  if (precision === "date_only" || /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeZone: "UTC",
    }).format(new Date(value + (value.length === 10 ? "T00:00:00Z" : ""))) + " · date only";
  }
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZoneName: "short",
  }).format(new Date(value));
}

function VerificationLabel({ event }: { event: IntelligenceEvent }) {
  const label = event.verification === "confirmed"
    ? "OFFICIAL SOURCE"
    : event.verification === "developing"
      ? "TENTATIVE SCHEDULE"
      : "UNVERIFIED";
  return (
    <span className={"tag verification " + event.verification} title={event.verificationReason}>
      {label}
    </span>
  );
}

function SourceHealth({ sources }: { sources: EventSourceStatus[] }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
  }, [sources]);

  return (
    <div id="source-monitor" className="live-source-strip" aria-label="Primary source connection status">
      {sources.map((source) => {
        const checkedAt = source.checkedAt ? new Date(source.checkedAt) : null;
        const ageMinutes = checkedAt && now !== null && Number.isFinite(checkedAt.getTime())
          ? Math.max(0, (now - checkedAt.getTime()) / 60_000)
          : null;
        const checkFreshness = ageMinutes === null
          ? "Unknown check age"
          : ageMinutes <= 20
            ? "Fresh check"
            : ageMinutes <= 60
              ? "Delayed check"
              : "Stale check";

        return (
          <span className="live-source-item" key={source.id}>
            <span className={source.status !== "available" ? "error-dot" : ageMinutes !== null && ageMinutes <= 20 ? "connected-dot" : "warning-dot"} />
            <span className="live-source-name">{source.publisher}</span>
            <strong className={source.status === "available" ? "source-status-available" : "source-status-unavailable"}>
              {source.status === "available" ? "Connected" : "Unavailable"}
            </strong>
            <small>
              {checkedAt
                ? "Checked " + checkedAt.toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "UTC",
                  }) + " UTC · " + checkFreshness
                : "Check time unavailable"}
            </small>
          </span>
        );
      })}
    </div>
  );
}

export function LiveEventStream() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [retry, setRetry] = useState(0);
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [eventStateFilter, setEventStateFilter] = useState<EventStateFilter>("All events");
  const [query, setQuery] = useState("");
  const [instrument, setInstrument] = useState("All instruments");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [savedEventIds, setSavedEventIds] = useState<string[]>([]);
  const [savingEvent, setSavingEvent] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveEnabled, setSaveEnabled] = useState(false);
  const [analysisState, setAnalysisState] = useState<AnalysisState | null>(null);

  useEffect(() => {
    let active = true;
    let inFlight = false;
    let controller: AbortController | null = null;

    async function load(showLoading = false) {
      if (inFlight) return;
      inFlight = true;
      controller = new AbortController();
      if (showLoading) setState({ status: "loading" });

      try {
        const response = await fetch("/api/events", {
          signal: controller.signal,
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload?.error?.message ?? "Primary event sources are unavailable.");
        }
        if (active) setState({ status: "ready", feed: payload as IntelligenceFeed });
      } catch (error) {
        if (!active || (error instanceof Error && error.name === "AbortError")) return;
        setState({
          status: "error",
          message: error instanceof Error ? error.message : "Unable to load the event feed.",
        });
      } finally {
        inFlight = false;
      }
    }

    void load(true);
    const refreshTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 5 * 60 * 1000);
    const refreshOnReturn = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", refreshOnReturn);

    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      document.removeEventListener("visibilitychange", refreshOnReturn);
      controller?.abort();
    };
  }, [retry]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadSavedEvents() {
      try {
        const response = await fetch("/api/saved-events", {
          signal: controller.signal,
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        if (response.status === 401) {
          setSaveEnabled(true);
          return;
        }
        if (!response.ok) return;
        const data = await response.json();
        setSaveEnabled(Boolean(data.enabled));
        setSavedEventIds(Array.isArray(data.eventIds) ? data.eventIds : []);
      } catch {
        // The public event stream remains usable when account services are unavailable.
      }
    }
    void loadSavedEvents();
    return () => controller.abort();
  }, []);

  async function toggleSavedEvent(event: IntelligenceEvent) {
    if (savingEvent) return;
    const isSaved = savedEventIds.includes(event.id);
    setSavingEvent(true);
    setSaveMessage("");

    try {
      const response = await fetch("/api/saved-events", {
        method: isSaved ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: event.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "The event could not be saved.");
      setSavedEventIds((current) =>
        isSaved ? current.filter((id) => id !== event.id) : [...current, event.id],
      );
    } catch (error) {
      setSaveMessage(error instanceof Error ? error.message : "The event could not be saved.");
    } finally {
      setSavingEvent(false);
    }
  }

  async function generateAnalysis(event: IntelligenceEvent) {
    setAnalysisState({ eventId: event.id, status: "loading" });
    try {
      const response = await fetch("/api/analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: event.id }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Event analysis failed.");
      setAnalysisState({ eventId: event.id, status: "ready", analysis: payload as Analysis });
    } catch (error) {
      setAnalysisState({
        eventId: event.id,
        status: "error",
        message: error instanceof Error ? error.message : "Event analysis failed.",
      });
    }
  }

  const events = state.status === "ready" ? state.feed.events : EMPTY_EVENTS;
  const filteredEvents = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    return events.filter((event) => {
      const matchesCategory = category === "All" || event.category === category;
      const matchesState = eventStateFilter === "All events" ||
        (eventStateFilter === "Upcoming" ? event.state === "scheduled" : event.state === "published");
      const matchesInstrument =
        instrument === "All instruments" || event.affectedInstruments.includes(instrument);
      const searchable = [
        event.title,
        event.summary,
        event.publisher,
        event.category,
        ...event.affectedInstruments,
      ].join(" ").toLocaleLowerCase();
      return matchesCategory && matchesState && matchesInstrument && (!normalized || searchable.includes(normalized));
    });
  }, [events, category, eventStateFilter, instrument, query]);

  const selectedEvent =
    filteredEvents.find((event) => event.id === selectedId) ?? filteredEvents[0] ?? null;

  useEffect(() => {
    if (
      !selectedEvent ||
      selectedEvent.state !== "published" ||
      (selectedEvent.analysisEligible === false && selectedEvent.sourceId !== "ofac-recent-actions")
    ) {
      setAnalysisState(null);
      return;
    }

    const controller = new AbortController();
    setAnalysisState(null);

    async function loadSavedAnalysis() {
      try {
        const response = await fetch(
          "/api/analysis?eventId=" + encodeURIComponent(selectedEvent.id),
          { signal: controller.signal, cache: "no-store" },
        );
        if (!response.ok) return;
        const payload = await response.json();
        if (!controller.signal.aborted) {
          setAnalysisState({
            eventId: selectedEvent.id,
            status: "ready",
            analysis: payload as Analysis,
          });
        }
      } catch {
        // Saved analysis is optional until Supabase is configured.
      }
    }

    void loadSavedAnalysis();
    return () => controller.abort();
  }, [selectedEvent]);

  return (
    <section id="event-intelligence" className="panel live-event-panel" aria-labelledby="live-event-title">
      <div className="panel-header">
        <div>
          <div className="panel-title" id="live-event-title">Primary-source event stream</div>
          <div className="panel-meta panel-meta-spaced">
            BLS CPI and employment releases, BEA Personal Income and Outlays, FOMC calendar and Federal Reserve policy publications
          </div>
        </div>
        <button
          className="refresh-feed-button"
          onClick={() => setRetry((value) => value + 1)}
          disabled={state.status === "loading"}
        >
          <RefreshCw size={12} className={state.status === "loading" ? "spin-icon" : ""} />
          Refresh
        </button>
      </div>

      {state.status === "loading" && (
        <div className="economic-state" role="status">
          <RefreshCw size={15} className="spin-icon" /> Loading primary-source events…
        </div>
      )}

      {state.status === "error" && (
        <div className="economic-state economic-error" role="alert">
          <AlertTriangle size={16} />
          <div>
            <strong>Primary event sources are unavailable.</strong>
            <p>{state.message} No sample events are being substituted.</p>
            <button className="retry-button" onClick={() => setRetry((value) => value + 1)}>
              <RefreshCw size={12} /> Retry sources
            </button>
          </div>
        </div>
      )}

      {state.status === "ready" && (
        <>
          <SourceHealth sources={state.feed.sources} />
          {state.feed.partial && (
            <div className="partial-feed-notice">
              One or more providers are unavailable. The records below come only from the sources marked available.
            </div>
          )}
          <div className="event-controls">
            <label className="search-field">
              <Search size={14} />
              <input
                aria-label="Search primary-source events"
                placeholder="Search event, publisher or instrument…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query && (
                <button className="clear-search" onClick={() => setQuery("")} aria-label="Clear search">
                  <X size={13} />
                </button>
              )}
            </label>
            <label className="instrument-select-label">
              <span className="sr-only">Filter by instrument</span>
              <select value={instrument} onChange={(event) => setInstrument(event.target.value)}>
                <option>All instruments</option>
                {instruments.map((symbol) => <option key={symbol}>{symbol}</option>)}
              </select>
            </label>
          </div>
          <div className="event-state-filters" id="economic-calendar" aria-label="Filter by event status">
            {eventStateFilters.map((item) => (
              <button
                key={item}
                onClick={() => setEventStateFilter(item)}
                className={eventStateFilter === item ? "event-state-filter active" : "event-state-filter"}
                aria-pressed={eventStateFilter === item}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="event-filters">
            {categories.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={`filter ${category === item ? "active" : ""}`}
                aria-pressed={category === item}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="live-event-workspace">
            <div className="event-list">
              {filteredEvents.map((event) => (
                <button
                  className={`event-card ${selectedEvent?.id === event.id ? "selected" : ""}`}
                  key={event.id}
                  onClick={() => setSelectedId(event.id)}
                  aria-pressed={selectedEvent?.id === event.id}
                >
                  <div className="event-card-top">
                    <span className="event-category">{event.category}</span>
                    <span className={`event-state-pill ${event.state}`}>
                      {event.state === "scheduled" ? "SCHEDULED" : "PUBLISHED"}
                    </span>
                  </div>
                  <div className="event-title">{event.title}</div>
                  <div className="event-desc">{event.summary}</div>
                  <div className="event-card-bottom">
                    <span>{event.publisher}</span>
                    <VerificationLabel event={event} />
                  </div>
                  <div className="live-event-time">
                    {event.state === "scheduled" ? "Scheduled" : "Published"} ·
                    {" "}{formatDate(event.eventAt ?? event.publishedAt, event.eventTimePrecision)}
                  </div>
                </button>
              ))}
              {filteredEvents.length === 0 && (
                <div className="empty-state">
                  No primary-source records match these filters. Try another category or instrument.
                </div>
              )}
            </div>

            <aside className="event-detail" aria-live="polite">
              {selectedEvent ? (
                <>
                  <div className="detail-header">
                    <div>
                      <div className="eyebrow">PRIMARY-SOURCE RECORD</div>
                      <h2>{selectedEvent.title}</h2>
                    </div>
                    <VerificationLabel event={selectedEvent} />
                  </div>
                  <p className="detail-muted verification-reason">{selectedEvent.verificationReason}</p>
                  <div className="event-save-row">
                    {saveEnabled ? (
                      <button
                        className={"save-event-button " + (savedEventIds.includes(selectedEvent.id) ? "saved" : "")}
                        onClick={() => void toggleSavedEvent(selectedEvent)}
                        disabled={savingEvent}
                      >
                        {savedEventIds.includes(selectedEvent.id)
                          ? <BookmarkCheck size={13} />
                          : <Bookmark size={13} />}
                        {savingEvent
                          ? "Saving…"
                          : savedEventIds.includes(selectedEvent.id)
                            ? "Saved to workspace"
                            : "Save event"}
                      </button>
                    ) : (
                      <span className="save-event-unavailable">Personal saving will be available when account storage is connected.</span>
                    )}
                    {saveMessage && (
                      <div className="save-event-message" role="status">
                        {saveMessage}
                        {saveMessage.toLowerCase().includes("sign in") && <Link href="/sign-in">Sign in</Link>}
                      </div>
                    )}
                  </div>
                  <div className="detail-section">
                    <div className="detail-label">SOURCE & PROVENANCE</div>
                    <div className="detail-value">{selectedEvent.publisher}</div>
                    <div className="timestamp-grid">
                      <div>
                        <span>{selectedEvent.state === "scheduled" ? "Scheduled time" : "Publisher time"}</span>
                        <strong>{formatDate(selectedEvent.eventAt ?? selectedEvent.publishedAt, selectedEvent.eventTimePrecision)}</strong>
                      </div>
                      <div>
                        <span>Received by MarketPulse</span>
                        <strong>{formatDate(selectedEvent.receivedAt)}</strong>
                      </div>
                    </div>
                    <div className="detail-muted">{selectedEvent.verificationReason}</div>
                    <a className="source-link" href={selectedEvent.sourceUrl} target="_blank" rel="noreferrer">
                      Open original publisher <ExternalLink size={12} />
                    </a>
                  </div>
                  <div className="detail-section">
                    <div className="detail-label">RECORDED FACTS</div>
                    <ul className="detail-list">
                      {selectedEvent.facts.map((fact) => <li key={fact}>{fact}</li>)}
                    </ul>
                  </div>
                  <div className="detail-section">
                    <div className="detail-label">INTERPRETATION</div>
                    <p className="detail-paragraph">{selectedEvent.interpretation}</p>
                  </div>
                  {selectedEvent.analysisEligible === false && selectedEvent.sourceId === "ofac-recent-actions" && analysisState?.status !== "ready" ? (
                    <div className="analysis-not-available">
                      <p>{selectedEvent.analysisUnavailableReason ?? "The official notice context has not been retrieved."}</p>
                      <button
                        className="analysis-button"
                        onClick={() => void generateAnalysis(selectedEvent)}
                        disabled={analysisState?.status === "loading"}
                      >
                        <Sparkles size={13} />
                        {analysisState?.status === "loading" ? "Retrieving notice context…" : "Retrieve OFAC notice context & analyse"}
                      </button>
                      {analysisState?.eventId === selectedEvent.id && analysisState.status === "error" && (
                        <p role="alert">{analysisState.message}</p>
                      )}
                    </div>
                  ) : selectedEvent.analysisEligible === false && analysisState?.status !== "ready" ? (
                    <div className="analysis-not-available">
                      {selectedEvent.analysisUnavailableReason ?? "There is not enough source material for a reliable AI interpretation."}
                    </div>
                  ) : (
                    <div className="ai-analysis-action">
                      <button
                        className="analysis-button"
                        onClick={() => void generateAnalysis(selectedEvent)}
                        disabled={selectedEvent.state !== "published" || analysisState?.status === "loading"}
                      >
                        <Sparkles size={13} />
                        {selectedEvent.state !== "published"
                          ? "Analysis available after release"
                          : analysisState?.eventId === selectedEvent.id && analysisState.status === "ready"
                            ? "Refresh analysis"
                            : analysisState?.eventId === selectedEvent.id && analysisState.status === "loading"
                              ? "Analysing source…"
                              : "Generate AI interpretation"}
                      </button>
                      <span>Gemini · evidence-led · no trade signals</span>
                    </div>
                  )}
                  {analysisState?.eventId === selectedEvent.id && analysisState.status === "error" && (
                    <div className="analysis-error" role="alert">{analysisState.message}</div>
                  )}
                  {analysisState?.eventId === selectedEvent.id && analysisState.status === "ready" && (
                    <section className="ai-analysis-result" aria-label="AI event interpretation">
                      <div className="ai-analysis-heading">
                        <div className="detail-label">AI INTERPRETATION</div>
                        <span>{analysisState.analysis.model}</span>
                      </div>
                      <p className="detail-paragraph">{analysisState.analysis.summary}</p>
                      <div className="detail-label">WHY IT MAY MATTER</div>
                      <p className="detail-paragraph">{analysisState.analysis.whyItMayMatter}</p>
                      {analysisState.analysis.instrumentChannels.map((channel) => (
                        <div className="analysis-instrument" key={channel.symbol}>
                          <strong>{channel.symbol}</strong>
                          <p>{channel.transmissionChannel}</p>
                          <div><span>Conditional scenario</span>{channel.conditionalScenario}</div>
                          <div><span>Evidence to confirm</span>{channel.confirmationEvidence}</div>
                          <div><span>Contrary evidence</span>{channel.contraryEvidence}</div>
                        </div>
                      ))}
                      <div className="detail-label">UNCERTAINTIES</div>
                      <ul className="detail-list uncertainty-list">
                        {analysisState.analysis.uncertainties.map((item) => <li key={item}>{item}</li>)}
                      </ul>
                      <div className="detail-label">WHAT TO WATCH</div>
                      <ul className="detail-list">
                        {analysisState.analysis.whatToWatch.map((item) => <li key={item}>{item}</li>)}
                      </ul>
                      <div className="analysis-market-status">
                        Market confirmation: not available — no connected price, yield or volatility feed.
                      </div>
                      <div className="analysis-footnote">
                        AI-generated interpretation of the linked official source. Not a verified fact, forecast or trading instruction.
                      </div>
                      <div className="analysis-persistence">
                        {analysisState.analysis.persistenceStatus === "saved"
                          ? "Saved to shared analysis history."
                          : analysisState.analysis.persistenceStatus === "not_configured"
                            ? "Analysis history is not persisted until Supabase is configured."
                            : "Analysis generated, but could not be saved to history."}
                      </div>
                    </section>
                  )}
                  <div className="detail-section">
                    <div className="detail-label">UNCERTAINTY & MISSING EVIDENCE</div>
                    <ul className="detail-list uncertainty-list">
                      {selectedEvent.uncertainty.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                  </div>
                  <EventResearchNote eventId={selectedEvent.id} eventTitle={selectedEvent.title} />
                  <div className="detail-instruments">
                    <span className="detail-label">INSTRUMENTS TO REVIEW</span>
                    <div className="instrument-chips">
                      {selectedEvent.affectedInstruments.map((symbol) => <span key={symbol}>{symbol}</span>)}
                    </div>
                  </div>
                </>
              ) : (
                <div className="empty-state">Select a source record to inspect its evidence and provenance.</div>
              )}
            </aside>
          </div>
          <BetaFeedbackForm eventId={selectedEvent?.id ?? null} />
          <div className="live-feed-footer">
            Last assembled {formatDate(state.feed.fetchedAt)} · {state.feed.events.length} source records ·
            {" "}no illustrative records included
          </div>
        </>
      )}
    </section>
  );
}
