"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

type PceObservation = {
  year: number;
  period: string;
  periodName: string;
  value: number | null;
  unit: string;
  metric: string;
};

type PceSeries = {
  key: "headline" | "core";
  name: string;
  latest: PceObservation | null;
};

type Dataset = {
  source: {
    publisher: string;
    sourceUrl: string;
    checkedAt: string;
  };
  series: PceSeries[];
};

type State =
  | { status: "loading" }
  | { status: "ready"; dataset: Dataset }
  | { status: "not_configured" }
  | { status: "error" };

function displayValue(value: number | null) {
  if (value === null) return "Not reported";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 }).format(value);
}

export function BeaPcePanel() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function load() {
      setState({ status: "loading" });
      try {
        const response = await fetch("/api/bea-pce", {
          signal: controller.signal,
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        const payload = await response.json();
        if (payload?.source?.status === "not_configured") {
          if (active) setState({ status: "not_configured" });
          return;
        }
        if (!response.ok) throw new Error("BEA source unavailable");
        if (active) setState({ status: "ready", dataset: payload as Dataset });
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
    <section className="panel bea-panel" aria-labelledby="bea-pce-title">
      <div className="panel-header">
        <div>
          <div className="panel-title" id="bea-pce-title">PCE price indexes · BEA / FRED</div>
          <div className="panel-meta panel-meta-spaced">Headline and core PCE price indexes · BEA-origin series</div>
        </div>
        <span className="panel-meta">BEA / FRED</span>
      </div>

      {state.status === "loading" && (
        <div className="economic-state" role="status">
          <RefreshCw size={14} className="spin-icon" /> Checking BEA PCE data…
        </div>
      )}

      {state.status === "not_configured" && (
        <div className="economic-state bea-not-configured">
          <div>
            <strong>Direct BEA API key unavailable.</strong>
            <p>MarketPulse will use the FRED secondary distribution of BEA-origin PCE series when direct BEA access is unavailable.</p>
          </div>
        </div>
      )}

      {state.status === "error" && (
        <div className="economic-state economic-error" role="alert">
          <AlertTriangle size={15} />
          <div>
            <strong>BEA PCE data is unavailable.</strong>
            <button className="retry-button" onClick={() => setRetry((value) => value + 1)}>
              <RefreshCw size={12} /> Retry
            </button>
          </div>
        </div>
      )}

      {state.status === "ready" && (
        <>
          <div className="bea-metric-grid">
            {state.dataset.series.map((series) => (
              <div className="bea-metric" key={series.key}>
                <div className="economic-metric-name">{series.name}</div>
                <div className="economic-metric-value">{displayValue(series.latest?.value ?? null)}</div>
                <div className="economic-metric-period">
                  {series.latest
                    ? series.latest.periodName + " " + series.latest.year + " · " + series.latest.unit
                    : "No observation returned"}
                </div>
              </div>
            ))}
          </div>
          <div className="economic-attribution">
            <span>{state.dataset.source.publisher}</span>
            <span>Retrieved {new Date(state.dataset.source.checkedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC</span>
            <a href={state.dataset.source.sourceUrl} target="_blank" rel="noreferrer">Series source ↗</a>
          </div>
          <div className="economic-caveat">
            Index levels are not monthly or annual inflation rates. When the publisher is FRED, the values are secondary-distributed BEA-origin observations and may appear after the original BEA release.
          </div>
        </>
      )}
    </section>
  );
}
