"use client";

import { useEffect, useState } from "react";
import { ExternalLink, TrendingDown, TrendingUp } from "lucide-react";

type YieldPoint = {
  maturity: "2Y" | "5Y" | "10Y" | "30Y";
  yieldPercent: number;
  changeBasisPoints: number | null;
};

type YieldContext = {
  sourceId: string;
  publisher: string;
  sourceUrl: string;
  checkedAt: string;
  effectiveDate: string;
  dataType: "daily_closing_market_derived";
  delayNote: string;
  yields: YieldPoint[];
};

type ContextState =
  | { status: "loading" }
  | { status: "available"; context: YieldContext }
  | { status: "unavailable" };

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(value + "T00:00:00Z"));
}

function ChangeLabel({ value }: { value: number | null }) {
  if (value === null) return <span className="yield-change neutral">No prior observation</span>;
  const Icon = value > 0 ? TrendingUp : value < 0 ? TrendingDown : null;
  const label = (value > 0 ? "+" : "") + value.toFixed(1) + " bps";
  return (
    <span className={"yield-change " + (value > 0 ? "up" : value < 0 ? "down" : "neutral")}>
      {Icon ? <Icon size={11} /> : null}
      {label} vs prior session
    </span>
  );
}

export function TreasuryYieldPanel() {
  const [state, setState] = useState<ContextState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    async function loadContext() {
      try {
        const response = await fetch("/api/market-context", {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Treasury context unavailable");
        const payload = await response.json();
        if (!controller.signal.aborted && payload.context) {
          setState({ status: "available", context: payload.context as YieldContext });
        }
      } catch {
        if (!controller.signal.aborted) setState({ status: "unavailable" });
      }
    }

    void loadContext();
    return () => controller.abort();
  }, []);

  return (
    <section id="treasury-yields" className="panel treasury-yield-panel">
      <div className="panel-header">
        <div>
          <div className="panel-title">U.S. Treasury yield context</div>
          <div className="panel-meta panel-meta-spaced">Official daily par yield curve · not intraday quotes</div>
        </div>
        <span className="panel-meta">
          {state.status === "available" ? "Daily data" : state.status === "loading" ? "Loading" : "Unavailable"}
        </span>
      </div>

      {state.status === "loading" ? (
        <div className="treasury-yield-empty">Loading the latest official Treasury observation…</div>
      ) : state.status === "unavailable" ? (
        <div className="treasury-yield-empty">The official Treasury yield curve could not be retrieved. No values are substituted.</div>
      ) : (
        <>
          <div className="treasury-yield-asof">
            Effective date: <strong>{formatDate(state.context.effectiveDate)}</strong>
          </div>
          <div className="treasury-yield-grid">
            {state.context.yields.map((item) => (
              <div className="treasury-yield-cell" key={item.maturity}>
                <span>{item.maturity}</span>
                <strong>{item.yieldPercent.toFixed(2)}%</strong>
                <ChangeLabel value={item.changeBasisPoints} />
              </div>
            ))}
          </div>
          <div className="treasury-yield-disclaimer">
            {state.context.delayNote}
            <div className="treasury-yield-source">
              <a href={state.context.sourceUrl} target="_blank" rel="noreferrer">
                U.S. Treasury source <ExternalLink size={11} />
              </a>
              <span>Checked {new Date(state.context.checkedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })} UTC</span>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
