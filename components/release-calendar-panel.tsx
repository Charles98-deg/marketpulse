"use client";

import { useEffect, useState } from "react";
import { CalendarClock, ExternalLink, RefreshCw } from "lucide-react";

type Release = {
  id: string;
  title: string;
  startsAt: string;
  category: "Inflation" | "Employment" | "Other";
  affectedInstruments: string[];
};

type CalendarData = {
  source: {
    publisher: string;
    calendarUrl: string;
    checkedAt: string;
    cacheSeconds: number;
  };
  releases: Release[];
};

type State =
  | { status: "loading" }
  | { status: "ready"; data: CalendarData }
  | { status: "error" };

function localDateTime(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(value));
}

export function ReleaseCalendarPanel() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function load() {
      setState({ status: "loading" });
      try {
        const response = await fetch("/api/economic-calendar", {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error("Calendar unavailable");
        const data = await response.json() as CalendarData;
        if (active) setState({ status: "ready", data });
      } catch {
        if (active) setState({ status: "error" });
      }
    }

    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [retry]);

  return (
    <section className="panel release-panel" aria-labelledby="release-calendar-title">
      <div className="panel-header">
        <div>
          <div className="panel-title" id="release-calendar-title">Upcoming BLS releases</div>
          <div className="panel-meta panel-meta-spaced">Official publication schedule · times in your device timezone</div>
        </div>
        <a className="calendar-source-link" href="https://www.bls.gov/schedule/" target="_blank" rel="noreferrer">
          Official calendar <ExternalLink size={11} />
        </a>
      </div>

      {state.status === "loading" && (
        <div className="economic-state" role="status">
          <RefreshCw size={14} className="spin-icon" /> Loading official release schedule…
        </div>
      )}

      {state.status === "error" && (
        <div className="economic-state">
          <div>
            <strong>Release schedule unavailable.</strong>
            <button className="retry-button" onClick={() => setRetry((value) => value + 1)}>
              <RefreshCw size={12} /> Retry
            </button>
          </div>
        </div>
      )}

      {state.status === "ready" && (
        <>
          {state.data.releases.length > 0 ? (
            <div className="release-list">
              {state.data.releases.slice(0, 12).map((release) => (
                <article className="release-row" key={release.id}>
                  <div className="release-time">
                    <CalendarClock size={14} />
                    <time dateTime={release.startsAt}>{localDateTime(release.startsAt)}</time>
                  </div>
                  <div className="release-main">
                    <div className="release-title">{release.title}</div>
                    <div className="release-meta">
                      <span>{release.category}</span>
                      {release.affectedInstruments.length > 0 && (
                        <span>{release.affectedInstruments.join(" · ")}</span>
                      )}
                    </div>
                  </div>
                  <span className="release-status">SCHEDULED</span>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">No future releases are currently listed in the BLS calendar feed.</div>
          )}
          <div className="economic-caveat">
            Schedule supplied by the BLS. Release times can change; confirm important dates with the original publisher.
          </div>
        </>
      )}
    </section>
  );
}
