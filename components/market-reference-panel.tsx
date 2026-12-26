"use client";

import { useEffect, useRef } from "react";
import { ExternalLink } from "lucide-react";

const markets = [
  {
    symbol: "OANDA:NAS100USD",
    tradingViewSymbol: "OANDA-NAS100USD",
    label: "NAS100",
    name: "US Nas 100",
  },
  {
    symbol: "OANDA:US30USD",
    tradingViewSymbol: "OANDA-US30USD",
    label: "US30",
    name: "US Wall St 30",
  },
  {
    symbol: "OANDA:SPX500USD",
    tradingViewSymbol: "OANDA-SPX500USD",
    label: "US500",
    name: "S&P 500",
  },
  {
    symbol: "OANDA:XAUUSD",
    tradingViewSymbol: "OANDA-XAUUSD",
    label: "XAUUSD",
    name: "Gold Spot / USD",
  },
] as const;

function TradingViewSymbolCard({
  symbol,
  tradingViewSymbol,
  label,
  name,
}: (typeof markets)[number]) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.replaceChildren();

    const widget = document.createElement("div");
    widget.className = "tradingview-widget-container__widget";
    widget.style.width = "100%";
    widget.style.height = "100%";
    container.appendChild(widget);

    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-symbol-overview.js";
    script.type = "text/javascript";
    script.async = true;
    script.text = JSON.stringify({
      symbols: [[name, symbol + "|1D"]],
      chartOnly: false,
      width: "100%",
      height: "100%",
      locale: "en",
      colorTheme: "dark",
      autosize: true,
      showVolume: false,
      showMA: false,
      hideDateRanges: false,
      hideMarketStatus: false,
      hideSymbolLogo: false,
      scalePosition: "right",
      scaleMode: "Normal",
      fontFamily: "Trebuchet MS, sans-serif",
      fontSize: "10",
      noTimeScale: false,
      valuesTracking: "1",
      changeMode: "price-and-percent",
      chartType: "area",
      lineWidth: 2,
      lineType: 0,
      dateRanges: ["1d", "1m", "3m", "12m", "all"],
    });
    container.appendChild(script);

    return () => {
      container.replaceChildren();
    };
  }, [name, symbol]);

  return (
    <article className="market-reference-card">
      <div className="market-reference-heading">
        <div>
          <strong>{label}</strong>
          <span>{name}</span>
        </div>
        <a
          href={"https://www.tradingview.com/symbols/" + tradingViewSymbol + "/"}
          target="_blank"
          rel="noreferrer"
          aria-label={"Open " + name + " on TradingView"}
        >
          <ExternalLink size={12} />
        </a>
      </div>
      <div className="market-reference-widget tradingview-widget-container" ref={containerRef} />
    </article>
  );
}

export function MarketReferencePanel() {
  return (
    <section className="panel market-reference-panel">
      <div className="panel-header">
        <div>
          <div className="panel-title">Market reference desk</div>
          <div className="panel-meta panel-meta-spaced">
            OANDA reference instruments · embedded TradingView charts
          </div>
        </div>
        <span className="panel-meta">External data</span>
      </div>
      <div className="market-reference-grid">
        {markets.map((market) => (
          <TradingViewSymbolCard key={market.symbol} {...market} />
        ))}
      </div>
      <div className="market-reference-attribution">
        Charts provided by <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer">TradingView</a> using OANDA reference symbols.
      </div>
      <div className="market-reference-disclaimer">
        These are third-party OANDA reference instruments, not a quote from your broker. Market availability, session status and data delay depend on the provider and TradingView access. MarketPulse does not extract or store widget data, and AI analysis does not use these charts as market confirmation.
      </div>
    </section>
  );
}
