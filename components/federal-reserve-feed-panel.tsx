"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Landmark, RefreshCw } from "lucide-react";

type Announcement = {
  id: string;
  title: string;
  summary: string;
  category: string;
  publishedAt: string;
  receivedAt: string;
  publisher: string;
  sourceUrl: string;
  verification: "confirmed";
};

type Feed = {
  source: {
    publisher: string;
    checkedAt: string;
    cacheSeconds: number;
  };
  announcements: Announcement[];
};

type State =
  | { status: "loading" }
  | { status: "ready"; feed: Feed }
  | { status: "error" };

function formatPublishedAt(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(value));
}

export function FederalReserveFeedPanel() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function load() {
      setState({ status: "loading" });
      try {
        const response = await fetch("/api/federal-reserve/announcements", {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error("Federal Reserve feed unavailable");
        const feed = await response.json() as Feed;
        if (active) setState({ status: "ready", feed });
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
    <section className="panel fed-panel" aria-labelledby="fed-feed-title">
      <div className="panel-header">
        <div>
          <div className="panel-title" id="fed-feed-title">Federal Reserve · Monetary policy</div>
          <div className="panel-meta panel-meta-spaced">Official publisher feed · statements, minutes and policy notices</div>
        </div>
        <span className="fed-source-label"><span className="connected-dot" /> PRIMARY SOURCE</span>
      </div>

      {state.status === "loading" && (
        <div className="economic-state" role="status">
          <RefreshCw size={14} className="spin-icon" /> Loading Federal Reserve announcements…
        </div>
      )}

      {state.status === "error" && (
        <div className="economic-state">
          <div>
            <strong>Federal Reserve feed unavailable.</strong>
            <button className="retry-button" onClick={() => setRetry((value) => value + 1)}>
              <RefreshCw size={12} /> Retry
            </button>
          </div>
        </div>
      )}

      {state.status === "ready" && (
        <>
          {state.feed.announcements.length > 0 ? (
            <div className="fed-list">
              {state.feed.announcements.slice(0, 8).map((item) => (
                <article className="fed-item" key={item.id}>
                  <div className="fed-item-top">
                    <span className="fed-category"><Landmark size={11} /> {item.category}</span>
                    <time dateTime={item.publishedAt}>{formatPublishedAt(item.publishedAt)}</time>
                  </div>
                  <a className="fed-item-title" href={item.sourceUrl} target="_blank" rel="noreferrer">
                    {item.title} <ExternalLink size={11} />
                  </a>
                  {item.summary && <p className="fed-item-summary">{item.summary}</p>}
                  <div className="fed-item-foot">
                    <span>Published by Federal Reserve</span>
                    <span className="verification confirmed">OFFICIAL SOURCE</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">No announcements are present in the current Federal Reserve feed response.</div>
          )}
          <div className="economic-caveat">
            Publisher verification confirms that the Federal Reserve issued the item; it does not validate third-party interpretations or imply a market reaction.
          </div>
        </>
      )}
    </section>
  );
}
