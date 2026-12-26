"use client";

import { useMemo, useState } from "react";
import {
  Activity, Bell, BookOpen, CalendarDays, ChevronDown, CircleHelp,
  Clock3, Command, ExternalLink, Eye, FileText, Filter, Gauge,
  Globe2, LayoutDashboard, Play, Radio, Search, ShieldCheck,
  SlidersHorizontal, Sparkles, Waves, Zap,
} from "lucide-react";

type Category = "All" | "Macro" | "Central banks" | "Geopolitics";

const demoEvents = [
  {
    time: "09:30 ET",
    category: "Macro",
    title: "US economic calendar monitoring",
    description: "Scheduled releases will appear here when a verified source connector is configured. No live release data is currently connected.",
    source: "Source connector: not configured",
    status: "AWAITING SOURCE",
  },
  {
    time: "08:00 ET",
    category: "Central banks",
    title: "Federal Reserve communications watch",
    description: "Official statements and speeches will be collected with their original publication timestamps and source links.",
    source: "Source connector: not configured",
    status: "AWAITING SOURCE",
  },
  {
    time: "07:00 ET",
    category: "Geopolitics",
    title: "Verified headline monitoring",
    description: "Developing reports will remain unconfirmed until corroborated against attributable primary or trusted sources.",
    source: "Source connector: not configured",
    status: "AWAITING SOURCE",
  },
] as const;

const instruments = [
  { symbol: "NAS100", name: "Nasdaq 100" },
  { symbol: "US30", name: "Dow Jones" },
  { symbol: "US500", name: "S&P 500" },
  { symbol: "XAUUSD", name: "Gold / US Dollar" },
];

export default function Home() {
  const [category, setCategory] = useState<Category>("All");
  const [activeNav, setActiveNav] = useState("Overview");
  const categories: Category[] = ["All", "Macro", "Central banks", "Geopolitics"];
  const events = useMemo(
    () => category === "All" ? demoEvents : demoEvents.filter((event) => event.category === category),
    [category],
  );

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
          <span style={{ color: "#64727e", fontWeight: 400, fontSize: 10 }}>BETA</span>
        </div>
        <div className="top-actions">
          <span className="demo-pill">DEMO ENVIRONMENT</span>
          <span><span className="status-dot" />No live feeds</span>
          <Bell size={16} />
          <CircleHelp size={16} />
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
          <button className="nav-item" onClick={() => setActiveNav("Research notes")}><BookOpen size={15} /> Research notes</button>
          <button className="nav-item" onClick={() => setActiveNav("Saved events")}><FileText size={15} /> Saved events</button>
          <button className="nav-item" onClick={() => setActiveNav("Preferences")}><SlidersHorizontal size={15} /> Preferences</button>
          <div className="sidebar-note">
            <div style={{ color: "#d4ded8", fontWeight: 650, marginBottom: 5 }}>Early access</div>
            This workspace is a UI foundation. Market feeds and source verification are not connected yet.
          </div>
        </aside>

        <main className="main">
          <div className="page-heading">
            <div>
              <div className="eyebrow">MARKET INTELLIGENCE / {activeNav.toUpperCase()}</div>
              <h1>Event intelligence terminal</h1>
              <p className="subheading">The context behind the move. Evidence first, interpretation second.</p>
            </div>
            <div className="updated"><Clock3 size={12} style={{ display: "inline", marginRight: 5 }} />Data connection: not configured</div>
          </div>

          <section className="instrument-grid" aria-label="Instrument watchlist">
            {instruments.map((item) => (
              <div className="instrument" key={item.symbol}>
                <div className="instrument-top"><span className="instrument-symbol">{item.symbol}</span><span className="placeholder">QUOTE UNAVAILABLE</span></div>
                <div className="instrument-value">— —</div>
                <div className="instrument-change">{item.name} <span style={{ float: "right" }}>No price feed</span></div>
              </div>
            ))}
          </section>

          <div className="content-grid">
            <section className="panel">
              <div className="panel-header">
                <div>
                  <div className="panel-title">Event stream</div>
                  <div className="panel-meta" style={{ marginTop: 4 }}>Chronological intelligence · source connectors pending</div>
                </div>
                <button className="filter" aria-label="More filters"><Filter size={14} /></button>
              </div>
              <div style={{ padding: "10px 13px", borderBottom: "1px solid var(--line)" }}>
                <div className="filters">
                  {categories.map((item) => (
                    <button key={item} onClick={() => setCategory(item)} className={`filter ${category === item ? "active" : ""}`}>{item}</button>
                  ))}
                </div>
              </div>
              {events.map((event) => (
                <article className="event-row" key={event.title}>
                  <div className="event-time">{event.time}</div>
                  <div>
                    <div className="event-category">{event.category}</div>
                    <div className="event-title">{event.title}</div>
                    <div className="event-desc">{event.description}</div>
                    <div className="event-source">{event.source}</div>
                  </div>
                  <span className="tag demo">{event.status}</span>
                </article>
              ))}
              {events.length === 0 && <div className="empty-state">No items in this category yet.</div>}
              <div className="empty-state" style={{ borderTop: "1px solid var(--line)", fontSize: 10 }}>
                Demo placeholders only. Live event ingestion has not been enabled.
              </div>
            </section>

            <div className="right-stack">
              <section className="panel">
                <div className="panel-header">
                  <div className="panel-title">Source health</div>
                  <span className="panel-meta">0 connected</span>
                </div>
                {[
                  ["Bureau of Labor Statistics", "Economic releases"],
                  ["Bureau of Economic Analysis", "Inflation & GDP"],
                  ["Federal Reserve", "Policy & communications"],
                ].map(([name, detail]) => (
                  <div className="watch-row" key={name}>
                    <div><div className="watch-name">{name}</div><div className="watch-desc">{detail}</div></div>
                    <span className="watch-state">Not connected</span>
                  </div>
                ))}
                <div style={{ padding: "10px 15px", color: "#74818c", fontSize: 10, lineHeight: 1.5 }}>
                  Source status will reflect actual checks, not assumed availability.
                </div>
              </section>

              <section className="panel">
                <div className="panel-header">
                  <div className="panel-title">Live desk</div>
                  <span className="panel-meta"><Radio size={12} style={{ display: "inline", marginRight: 4 }} />Media</span>
                </div>
                <div className="media-placeholder">
                  <div>
                    <div className="media-icon"><Play size={15} /></div>
                    <div style={{ color: "#d2dbe2", fontWeight: 650, marginBottom: 5 }}>No media source connected</div>
                    Authorised live streams and publisher links will appear here.
                  </div>
                </div>
                <div style={{ padding: "10px 14px", display: "flex", justifyContent: "space-between", color: "#788590", fontSize: 10 }}>
                  <span>External media only</span><span>Source terms apply</span>
                </div>
              </section>

              <section className="panel">
                <div className="panel-header">
                  <div className="panel-title">Analysis framework</div>
                  <Sparkles size={14} color="#5ed6a0" />
                </div>
                <div style={{ padding: "13px 15px", color: "#8996a2", fontSize: 11, lineHeight: 1.8 }}>
                  <div style={{ color: "#dce5eb", marginBottom: 5 }}>Every event analysis will separate:</div>
                  <div>01 &nbsp; Confirmed facts and original sources</div>
                  <div>02 &nbsp; Market interpretation and scenarios</div>
                  <div>03 &nbsp; Observed price / cross-asset response</div>
                  <div>04 &nbsp; Uncertainty and invalidation conditions</div>
                </div>
              </section>
            </div>
          </div>

          <div className="disclaimer">
            MarketPulse is an informational research workspace, not financial advice or a trading signal service. Prices and event information are currently unavailable because no live data providers are connected. Verify material information with the original publisher.
          </div>
          <footer className="footer">
            <span>MARKETPULSE · EARLY ACCESS FOUNDATION</span>
            <span>Build 0.1.0 · Live ingestion disabled · <a href="https://github.com/Charles98-deg/marketpulse" target="_blank" rel="noreferrer" style={{ color: "#8fa1ad" }}>GitHub <ExternalLink size={10} style={{ display: "inline" }} /></a></span>
          </footer>
        </main>
      </div>
    </div>
  );
}
