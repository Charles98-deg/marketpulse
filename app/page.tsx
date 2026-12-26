"use client";

import { useState } from "react";
import {
  Activity, Bell, BookOpen, CalendarDays, Clock3, ExternalLink,
  FileText, LayoutDashboard, ShieldCheck, SlidersHorizontal, Waves, Zap,
} from "lucide-react";
import { EconomicDataPanel } from "@/components/economic-data-panel";
import { BeaPcePanel } from "@/components/bea-pce-panel";
import { LiveEventStream } from "@/components/live-event-stream";
import { MarketReferencePanel } from "@/components/market-reference-panel";
import { LiveMediaPanel } from "@/components/live-media-panel";
const instruments = [
  { symbol: "NAS100", name: "Nasdaq 100" },
  { symbol: "US30", name: "Dow Jones" },
  { symbol: "US500", name: "S&P 500" },
  { symbol: "XAUUSD", name: "Gold / US Dollar" },
];

export default function Home() {
  const [activeNav, setActiveNav] = useState("Overview");

  const navItems = [
    { label: "Overview", icon: LayoutDashboard },
    { label: "Event intelligence", icon: Zap },
    { label: "Economic calendar", icon: CalendarDays },
    { label: "Source monitor", icon: ShieldCheck },
    { label: "Market context", icon: Activity },
  ];

  return (
    <div className="terminal">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark"><Waves size={16} /></span>
          <span>marketpulse</span>
          <span className="brand-beta">BETA</span>
        </div>
        <div className="top-actions">
          <span className="demo-pill">PRIMARY SOURCES</span>
          <span><span className="status-dot" />Broad news feed disconnected</span>
          <a className="account-link" href="/account">Account</a>
          <Bell size={16} aria-label="Notifications unavailable" />
        </div>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <div className="side-label">WORKSPACE</div>
          {navItems.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${activeNav === label ? "active" : ""}`} onClick={() => setActiveNav(label)}>
              <Icon size={15} /> <span>{label}</span>
            </button>
          ))}
          <div className="side-label">TOOLS</div>
          <button className={`nav-item ${activeNav === "Research notes" ? "active" : ""}`} onClick={() => setActiveNav("Research notes")}><BookOpen size={15} /> Research notes</button>
          <button className={`nav-item ${activeNav === "Saved events" ? "active" : ""}`} onClick={() => setActiveNav("Saved events")}><FileText size={15} /> Saved events</button>
          <button className={`nav-item ${activeNav === "Preferences" ? "active" : ""}`} onClick={() => setActiveNav("Preferences")}><SlidersHorizontal size={15} /> Preferences</button>
          <div className="sidebar-note">
            <div className="sidebar-note-title">Early access</div>
            BLS economic data and official Federal Reserve policy updates are connected separately. Broader news and market-price providers are not connected.
          </div>
        </aside>

        <main className="main">
          <div className="page-heading">
            <div>
              <div className="eyebrow">MARKET INTELLIGENCE / {activeNav.toUpperCase()}</div>
              <h1>Event intelligence terminal</h1>
              <p className="subheading">The context behind the move. Evidence first, interpretation second.</p>
            </div>
            <div className="updated"><Clock3 size={12} /> Economic data: BLS connector</div>
          </div>

          <section className="instrument-grid" aria-label="Instrument watchlist">
            {instruments.map((item) => (
              <div className="instrument" key={item.symbol}>
                <div className="instrument-top"><span className="instrument-symbol">{item.symbol}</span><span className="placeholder">NO QUOTE</span></div>
                <div className="instrument-value">— —</div>
                <div className="instrument-change">{item.name} <span className="float-muted">No price feed</span></div>
              </div>
            ))}
          </section>

          <EconomicDataPanel />

          <BeaPcePanel />

          <LiveEventStream />


          <div className="lower-grid">
            <section className="panel">
              <div className="panel-header"><div className="panel-title">Other source connections</div><span className="panel-meta">1 pending</span></div>
              <div className="watch-row">
                <div><div className="watch-name">Bureau of Economic Analysis</div><div className="watch-desc">Headline/core PCE price index · BEA_API_KEY required</div></div>
                <span className="watch-state">Key pending</span>
              </div>
            </section>
          </div>

          <MarketReferencePanel />

          <LiveMediaPanel />

          <div className="disclaimer">
            MarketPulse is an informational research workspace, not financial advice or a trading signal service. The event stream combines official BLS scheduled releases and Federal Reserve monetary-policy publications. Publisher confirmation does not establish market impact. AI interpretation, broad multi-publisher news and market prices are not connected yet.
          </div>
          <footer className="footer">
            <span>MARKETPULSE · EVENT INTELLIGENCE</span>
            <span>Build 0.4.0 · BLS + Federal Reserve sources · <a href="https://github.com/Charles98-deg/marketpulse" target="_blank" rel="noreferrer">GitHub <ExternalLink size={10} /></a></span>
          </footer>
        </main>
      </div>
    </div>
  );
}
