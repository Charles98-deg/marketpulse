import { ExternalLink, Radio, Tv } from "lucide-react";

const mediaSources = [
  {
    name: "Bloomberg Television",
    type: "Live business news",
    description: "Official Bloomberg TV live page. Stream availability and regional access may vary.",
    url: "https://www.bloomberg.com/live/us",
    icon: Tv,
  },
  {
    name: "Bloomberg Radio",
    type: "Live audio",
    description: "Official Bloomberg audio stream and radio programming.",
    url: "https://www.bloomberg.com/live/radio",
    icon: Radio,
  },
  {
    name: "CNBC Live TV",
    type: "Live business news",
    description: "Official CNBC television livestream page. Provider access requirements may apply.",
    url: "https://www.cnbc.com/live-tv/",
    icon: Tv,
  },
] as const;

export function LiveMediaPanel() {
  return (
    <section className="panel live-media-panel">
      <div className="panel-header">
        <div>
          <div className="panel-title">Live media desk</div>
          <div className="panel-meta panel-meta-spaced">Official publisher video and audio sources</div>
        </div>
        <span className="panel-meta">External streams</span>
      </div>
      <div className="live-media-list">
        {mediaSources.map((source) => {
          const Icon = source.icon;
          return (
            <article className="live-media-source" key={source.name}>
              <div className="live-media-icon"><Icon size={15} /></div>
              <div className="live-media-copy">
                <div className="live-media-name">{source.name}</div>
                <div className="live-media-type">{source.type}</div>
                <p>{source.description}</p>
              </div>
              <a href={source.url} target="_blank" rel="noreferrer" aria-label={"Open " + source.name}>
                <ExternalLink size={13} />
              </a>
            </article>
          );
        })}
      </div>
      <div className="live-media-disclaimer">
        MarketPulse links to broadcaster-owned players rather than rehosting their streams. Availability, authentication, advertising and geographic restrictions are controlled by each publisher. No unofficial audio or video feed is presented as an authorised squawk service.
      </div>
    </section>
  );
}
