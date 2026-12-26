"use client";

import { useMemo, useState } from "react";
import {
  Activity, Bell, BookOpen, CalendarDays, Clock3, ExternalLink,
  FileText, LayoutDashboard, Radio, Search, ShieldCheck,
  SlidersHorizontal, Sparkles, Waves, X, Zap,
} from "lucide-react";
import { EconomicDataPanel } from "@/components/economic-data-panel";
import { ReleaseCalendarPanel } from "@/components/release-calendar-panel";
import { FederalReserveFeedPanel } from "@/components/federal-reserve-feed-panel";
import {
  illustrativeEvents,
  searchEvents,
  type EventCategory,
  type MarketEvent,
} from "@/lib/events";

type CategoryFilter = "All" | EventCategory;
const categories: CategoryFilter[] = ["All", "Macro", "Central banks", "Geopolitics"];

const instruments = [
  { symbol: "NAS100", name: "Nasdaq 100" },
  { symbol: "US30", name: "Dow Jones" },
  { symbol: "US500", name: "S&P 500" },
  { symbol: "XAUUSD", name: "Gold / US Dollar" },
];

function VerificationLabel({ state }: { state: MarketEvent["verification"] }) {
  const labels = {
    confirmed: "CONFIRMED",
    developing: "DEVELOPING",
    unverified: "UNVERIFIED",
  };
  return <span className={`tag verification ${state}`}>{labels[state]}</span>;
}

export default function Home() {
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [query, setQuery] = useState("");
  const [instrument, setInstrument] = useState("All instruments");
  const [selectedId, setSelectedId] = useState<string | null>(illustrativeEvents[0]?.id ?? null);
  const [activeNav, setActiveNav] = useState("Overview");

  const filteredEvents = useMemo(() => {
    const byCategory = category === "All"
      ? illustrativeEvents
      : illustrativeEvents.filter((event) => event.category === category);
    const byInstrument = instrument === "All instruments"
      ? byCategory
      : byCategory.filter((event) => event.affectedInstruments.includes(instrument));
    return searchEvents(byInstrument, query);
  }, [category, instrument, query]);

  const selectedEvent = filteredEvents.find((event) => event.id === selectedId) ?? filteredEvents[0] ?? null;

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
          <span className="demo-pill">SAMPLE EVENT FEED</span>
          <span><span className="status-dot" />Broad news feed disconnected</span>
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

          <section className="panel">
            <div className="panel-header">
              <div>
                <div className="panel-title">Event stream</div>
                <div className="panel-meta panel-meta-spaced">Search, filter and inspect structured event records</div>
              </div>
              <span className="panel-meta">{filteredEvents.length} records</span>
            </div>
            <div className="event-controls">
              <label className="search-field">
                <Search size={14} />
                <input
                  aria-label="Search events"
                  placeholder="Search event, source or instrument..."
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                {query && <button className="clear-search" onClick={() => setQuery("")} aria-label="Clear search"><X size={13} /></button>}
              </label>
              <label className="instrument-select-label">
                <span className="sr-only">Filter by instrument</span>
                <select value={instrument} onChange={(event) => setInstrument(event.target.value)}>
                  <option>All instruments</option>
                  {instruments.map((item) => <option key={item.symbol}>{item.symbol}</option>)}
                </select>
              </label>
            </div>
            <div className="event-filters">
              {categories.map((item) => (
                <button key={item} onClick={() => setCategory(item)} className={`filter ${category === item ? "active" : ""}`} aria-pressed={category === item}>{item}</button>
              ))}
            </div>

            <div className="event-workspace">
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
                      <span className="sample-label">SAMPLE</span>
                    </div>
                    <div className="event-title">{event.title}</div>
                    <div className="event-desc">{event.summary}</div>
                    <div className="event-card-bottom">
                      <span>{event.affectedInstruments.join(" · ")}</span>
                      <VerificationLabel state={event.verification} />
                    </div>
                  </button>
                ))}
                {filteredEvents.length === 0 && (
                  <div className="empty-state">No records match these filters. Try another category, instrument or search term.</div>
                )}
              </div>

              <aside className="event-detail" aria-live="polite">
                {selectedEvent ? (
                  <>
                    <div className="detail-header">
                      <div>
                        <div className="eyebrow">EVENT RECORD</div>
                        <h2>{selectedEvent.title}</h2>
                      </div>
                      <VerificationLabel state={selectedEvent.verification} />
                    </div>
                    <div className="detail-section">
                      <div className="detail-label">SOURCE & PROVENANCE</div>
                      <div className="detail-value">{selectedEvent.publisher}</div>
                      <div className="timestamp-grid">
                        <div><span>Publisher time</span><strong>Not available</strong></div>
                        <div><span>Received by MarketPulse</span><strong>Not received</strong></div>
                      </div>
                      {selectedEvent.sourceUrl ? (
                        <a className="source-link" href={selectedEvent.sourceUrl} target="_blank" rel="noreferrer">Open original source <ExternalLink size={12} /></a>
                      ) : <div className="detail-muted">No original source attached to this sample.</div>}
                    </div>
                    <div className="detail-section">
                      <div className="detail-label">RECORDED FACTS</div>
                      <ul className="detail-list">{selectedEvent.facts.map((fact) => <li key={fact}>{fact}</li>)}</ul>
                    </div>
                    <div className="detail-section">
                      <div className="detail-label">INTERPRETATION</div>
                      <p className="detail-paragraph">{selectedEvent.interpretation}</p>
                    </div>
                    <div className="detail-section">
                      <div className="detail-label">UNCERTAINTY & MISSING EVIDENCE</div>
                      <ul className="detail-list uncertainty-list">{selectedEvent.uncertainty.map((item) => <li key={item}>{item}</li>)}</ul>
                    </div>
                    <div className="detail-instruments">
                      <span className="detail-label">INSTRUMENTS TO REVIEW</span>
                      <div className="instrument-chips">{selectedEvent.affectedInstruments.map((symbol) => <span key={symbol}>{symbol}</span>)}</div>
                    </div>
                  </>
                ) : (
                  <div className="empty-state">Select an event record to inspect its evidence and analysis fields.</div>
                )}
              </aside>
            </div>
            <div className="sample-notice"><Sparkles size={13} /> These are fictional walkthrough records, not current events. No live source or market data is connected.</div>
          </section>

          <FederalReserveFeedPanel />

          <ReleaseCalendarPanel />

          <div className="lower-grid">
            <section className="panel">
              <div className="panel-header"><div className="panel-title">Other source connections</div><span className="panel-meta">1 pending</span></div>
              {[
                ["Bureau of Economic Analysis", "PCE & GDP · connector pending"],
              ].map(([name, detail]) => (
                <div className="watch-row" key={name}>
                  <div><div className="watch-name">{name}</div><div className="watch-desc">{detail}</div></div>
                  <span className="watch-state">Not connected</span>
                </div>
              ))}
            </section>
            <section className="panel">
              <div className="panel-header"><div className="panel-title">Live desk</div><span className="panel-meta"><Radio size={12} /> Media</span></div>
              <div className="media-placeholder">
                <div>
                  <div className="media-icon"><Radio size={15} /></div>
                  <div className="media-title">No media source connected</div>
                  Authorised live streams and publisher links will appear here.
                </div>
              </div>
            </section>
          </div>

          <div className="disclaimer">
            MarketPulse is an informational research workspace, not financial advice or a trading signal service. The event stream currently contains illustrative records. BLS monthly economic observations are retrieved separately. No broad multi-publisher news feed or market prices are connected. Official Federal Reserve monetary-policy announcements are displayed separately.
          </div>
          <footer className="footer">
            <span>MARKETPULSE · EVENT INTELLIGENCE</span>
            <span>Build 0.3.0 · BLS data connector · <a href="https://github.com/Charles98-deg/marketpulse" target="_blank" rel="noreferrer">GitHub <ExternalLink size={10} /></a></span>
          </footer>
        </main>
      </div>
    </div>
  );
}
