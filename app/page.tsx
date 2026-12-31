"use client";

import { useEffect, useState } from "react";
import {
  Activity, Bell, BookOpen, CalendarDays, Clock3, ExternalLink,
  FileText, LayoutDashboard, MessageSquareText, ShieldCheck, Waves, Zap,
} from "lucide-react";
import { EconomicDataPanel } from "@/components/economic-data-panel";
import { BeaPcePanel } from "@/components/bea-pce-panel";
import { LiveEventStream } from "@/components/live-event-stream";
import { MarketReferencePanel } from "@/components/market-reference-panel";
import { TreasuryYieldPanel } from "@/components/treasury-yield-panel";
import { LiveMediaPanel } from "@/components/live-media-panel";
const instruments = [
  { symbol: "NAS100", name: "Nasdaq 100" },
  { symbol: "US30", name: "Dow Jones" },
  { symbol: "US500", name: "S&P 500" },
  { symbol: "XAUUSD", name: "Gold / US Dollar" },
];

export default function Home() {
  const [activeNav, setActiveNav] = useState("Overview");
  const [accountDeleted, setAccountDeleted] = useState(false);

  useEffect(() => {
    setAccountDeleted(new URLSearchParams(window.location.search).get("accountDeleted") === "1");
  }, []);

  const navItems = [
    { label: "Overview", href: "#overview", icon: LayoutDashboard },
    { label: "Event intelligence", href: "#event-intelligence", icon: Zap },
    { label: "Economic calendar", href: "#economic-calendar", icon: CalendarDays },
    { label: "Source monitor", href: "#source-monitor", icon: ShieldCheck },
    { label: "Market context", href: "#market-context", icon: Activity },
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
          {navItems.map(({ label, href, icon: Icon }) => (
            <a key={label} href={href} className={activeNav === label ? "nav-item active" : "nav-item"} onClick={() => setActiveNav(label)} aria-current={activeNav === label ? "page" : undefined}>
              <Icon size={15} /> <span>{label}</span>
            </a>
          ))}
          <div className="side-label">TOOLS</div>
          <a className="nav-item" href="#research-notes"><BookOpen size={15} /> Research notes</a>
          <a className="nav-item" href="#beta-feedback"><MessageSquareText size={15} /> Feedback</a>
          <a className="nav-item" href="/account#saved-events"><FileText size={15} /> Saved events</a>
          <a className="nav-item" href="/account">Account & watchlist</a>
          <div className="sidebar-note">
            <div className="sidebar-note-title">Early access</div>
            Official BLS, BEA and Federal Reserve sources are monitored. Market charts are display-only references; programmatic quotes are not connected.
          </div>
        </aside>

        <main className="main">
          {accountDeleted && (
          <div className="account-deleted-banner" role="status">
            Your account and personal workspace data have been deleted.
          </div>
        )}
        <div className="page-heading" id="overview">
            <div>
              <div className="eyebrow">MARKET INTELLIGENCE / {activeNav.toUpperCase()}</div>
              <h1>Event intelligence terminal</h1>
              <p className="subheading">The context behind the move. Evidence first, interpretation second.</p>
            </div>
            <div className="updated"><Clock3 size={12} /> Primary sources · auto-refresh every 5 minutes</div>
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

          <div id="economic-data">
            <EconomicDataPanel />
            <BeaPcePanel />
          </div>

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

          <div id="market-context">
            <TreasuryYieldPanel />
            <MarketReferencePanel />
          </div>

          <div id="live-media">
            <LiveMediaPanel />
          </div>

          <div className="disclaimer">
            MarketPulse is an informational research workspace, not a trading signal service. The event stream combines official BLS CPI and employment releases, BEA Personal Income and Outlays releases, BLS and FOMC schedules, and Federal Reserve policy publications. On-demand AI interpretation requires a server-side Gemini key; persistent analysis history requires Supabase. TradingView charts are third-party reference displays and are not used as programmatic market confirmation. Broad multi-publisher breaking news and licensed programmatic quotes are not connected.
          </div>
          <footer className="footer">
            <span>MARKETPULSE · EVENT INTELLIGENCE</span>
            <span>Build 0.5.0 · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="https://github.com/Charles98-deg/marketpulse" target="_blank" rel="noreferrer">GitHub <ExternalLink size={10} /></a></span>
          </footer>
        </main>
      </div>
    </div>
  );
}
