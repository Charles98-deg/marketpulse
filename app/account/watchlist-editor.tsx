"use client";

import { useEffect, useState } from "react";
import { Check, Plus, RefreshCw } from "lucide-react";

const instruments = [
  { symbol: "NAS100", name: "Nasdaq 100" },
  { symbol: "US30", name: "Dow Jones" },
  { symbol: "US500", name: "S&P 500" },
  { symbol: "XAUUSD", name: "Gold / US Dollar" },
] as const;

type State = "loading" | "ready" | "error";

export function WatchlistEditor() {
  const [symbols, setSymbols] = useState<string[]>([]);
  const [state, setState] = useState<State>("loading");
  const [busySymbol, setBusySymbol] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/watchlist", { signal: controller.signal });
        if (!response.ok) throw new Error("Watchlist unavailable");
        const data = await response.json();
        if (!controller.signal.aborted) {
          setSymbols(data.symbols);
          setState("ready");
        }
      } catch {
        if (!controller.signal.aborted) setState("error");
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  async function toggleSymbol(symbol: string) {
    if (busySymbol) return;
    const adding = !symbols.includes(symbol);
    setBusySymbol(symbol);
    setMessage("");

    try {
      const response = await fetch("/api/watchlist", {
        method: adding ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symbol }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Watchlist update failed.");
      setSymbols((current) =>
        adding
          ? [...current, symbol]
          : current.filter((item) => item !== symbol),
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Watchlist update failed.");
    } finally {
      setBusySymbol(null);
    }
  }

  return (
    <section className="panel account-watchlist">
      <div className="panel-header">
        <div>
          <div className="panel-title">My instrument watchlist</div>
          <div className="panel-meta panel-meta-spaced">Choose the markets shown in your workspace</div>
        </div>
        <span className="panel-meta">{symbols.length} selected</span>
      </div>

      {state === "loading" && (
        <div className="economic-state"><RefreshCw size={14} className="spin-icon" /> Loading your watchlist…</div>
      )}
      {state === "error" && (
        <div className="economic-state">Your watchlist could not be loaded. Check your database connection and refresh.</div>
      )}
      {state === "ready" && (
        <div className="account-instrument-list">
          {instruments.map((item) => {
            const selected = symbols.includes(item.symbol);
            return (
              <button
                className={`account-instrument ${selected ? "selected" : ""}`}
                key={item.symbol}
                onClick={() => void toggleSymbol(item.symbol)}
                disabled={busySymbol !== null}
                aria-pressed={selected}
              >
                <span><strong>{item.symbol}</strong><small>{item.name}</small></span>
                {selected ? <Check size={15} /> : <Plus size={15} />}
              </button>
            );
          })}
        </div>
      )}
      {message && <div className="auth-message account-watchlist-message" role="alert">{message}</div>}
    </section>
  );
}
