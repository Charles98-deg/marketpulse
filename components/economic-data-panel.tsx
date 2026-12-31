"use client";

import { useEffect, useState } from "react";
import { Activity, AlertTriangle, RefreshCw } from "lucide-react";

type Observation = {
  year: number;
  period: string;
  periodName: string;
  value: number | null;
  footnotes: string[];
};

type Series = {
  id: string;
  key: string;
  name: string;
  description: string;
  unit: string;
  latest: Observation | null;
};

type Dataset = {
  source: {
    publisher: string;
    sourceUrl: string;
    endpointVersion: "v1" | "v2" | "fred-csv";
    checkedAt: string;
    cacheSeconds: number;
  };
  series: Series[];
};

type LoadState =
  | { status: "loading" }
  | { status: "ready"; dataset: Dataset }
  | { status: "error"; message: string };

function formatValue(value: number | null, unit: string) {
  if (value === null) return "Not reported";
  const formatted = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: unit === "index" ? 3 : 1,
  }).format(value);
  if (unit === "percent") return formatted + "%";
  if (unit === "thousands") return formatted + " thousand";
  return formatted + " index points";
}

export function EconomicDataPanel() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function load() {
      setState({ status: "loading" });
      try {
        const response = await fetch("/api/economic-data", {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload?.error?.message ?? "The BLS and FRED sources are unavailable.");
        }
        if (!active) return;
        setState({ status: "ready", dataset: payload as Dataset });
      } catch (error) {
        if (!active || (error instanceof Error && error.name === "AbortError")) return;
        setState({
          status: "error",
          message: error instanceof Error ? error.message : "Unable to load economic data.",
        });
      }
    }

    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [retry]);

  return (
    <section className="panel economic-panel" aria-labelledby="economic-data-title">
      <div className="panel-header">
        <div>
          <div className="panel-title" id="economic-data-title">Official economic data</div>
          <div className="panel-meta panel-meta-spaced">Monthly BLS-origin series · FRED fallback when direct BLS access is blocked</div>
        </div>
        <div className="economic-source-state">
          {state.status === "ready" ? (
            <><span className="connected-dot" /> SOURCE CONNECTED</>
          ) : state.status === "error" ? (
            <><span className="error-dot" /> SOURCE UNAVAILABLE</>
          ) : (
            <><span className="status-dot" /> CHECKING SOURCE</>
          )}
        </div>
      </div>

      {state.status === "loading" && (
        <div className="economic-state" role="status">
          <RefreshCw size={15} className="spin-icon" /> Requesting the latest available CPI, unemployment and payroll observations…
        </div>
      )}

      {state.status === "error" && (
        <div className="economic-state economic-error" role="alert">
          <AlertTriangle size={16} />
          <div>
            <strong>Economic data could not be loaded.</strong>
            <p>{state.message} The event feed remains available independently.</p>
            <button className="retry-button" onClick={() => setRetry((value) => value + 1)}>
              <RefreshCw size={12} /> Retry connection
            </button>
          </div>
        </div>
      )}

      {state.status === "ready" && (
        <>
          <div className="economic-grid">
            {state.dataset.series.map((series) => (
              <article className="economic-metric" key={series.id}>
                <div className="economic-metric-name">{series.name}</div>
                <div className="economic-metric-value">
                  {formatValue(series.latest?.value ?? null, series.unit)}
                </div>
                <div className="economic-metric-period">
                  {series.latest
                    ? `${series.latest.periodName} ${series.latest.year}`
                    : "No observation returned"}
                </div>
                {series.latest?.footnotes.map((note) => (
                  <div className="economic-footnote" key={note}>{note}</div>
                ))}
              </article>
            ))}
          </div>
          <div className="economic-attribution">
            <span><Activity size={12} /> {state.dataset.source.publisher}</span>
            <span>
              Retrieved {new Date(state.dataset.source.checkedAt).toLocaleString("en-US", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "UTC",
              })} UTC
            </span>
            <a href={state.dataset.source.sourceUrl} target="_blank" rel="noreferrer">
              Source methodology ↗
            </a>
          </div>
          <div className="economic-caveat">
            These are the latest published monthly observations, not live market prices or intraday indicators.
            Values may be revised by the publisher. Cached for up to {Math.round(state.dataset.source.cacheSeconds / 60)} minutes.
          </div>
        </>
      )}
    </section>
  );
}
