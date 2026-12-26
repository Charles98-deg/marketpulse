import { describe, expect, it } from "vitest";
import { BLS_NEWS_FEEDS, parseBlsAtomFeed } from "../lib/sources/bls-news";

const atom = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Consumer Price Index</title>
  <entry>
    <title>CPI for all items decreases 0.1% in November</title>
    <link href="https://www.bls.gov/news.release/archives/cpi_12102026.htm"/>
    <id>cpi-2026_12_10__08_00_44</id>
    <content>In November, the CPI fell 0.1 percent month over month.</content>
    <published>2026-12-10T08:00:44.161-05:00</published>
  </entry>
  <entry>
    <title>Older CPI release</title>
    <link href="https://www.bls.gov/news.release/archives/cpi_11102026.htm"/>
    <id>cpi-2026_11_10__07_55_47</id>
    <content>In October, the CPI rose 0.4 percent.</content>
    <published>2026-11-10T07:55:47.272-05:00</published>
  </entry>
</feed>`;

describe("BLS Atom news adapter", () => {
  it("parses official release facts and converts publisher timestamps to UTC", () => {
    const releases = parseBlsAtomFeed(atom, BLS_NEWS_FEEDS[0]);

    expect(releases).toHaveLength(2);
    expect(releases[0]).toMatchObject({
      title: "CPI for all items decreases 0.1% in November",
      publishedAt: "2026-12-10T13:00:44.161Z",
      sourceId: "bls-cpi-atom",
      sourceRecordId: "cpi-2026_12_10__08_00_44",
      affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
    });
    expect(releases[0].summary).toContain("fell 0.1 percent");
  });

  it("rejects links outside the official BLS domain", () => {
    const unsafe = atom.replace(
      "https://www.bls.gov/news.release/archives/cpi_12102026.htm",
      "https://example.com/fake",
    );
    const releases = parseBlsAtomFeed(unsafe, BLS_NEWS_FEEDS[0]);
    expect(releases).toHaveLength(1);
    expect(releases[0].sourceUrl).toContain("cpi_11102026.htm");
  });

  it("rejects malformed XML feeds", () => {
    expect(() => parseBlsAtomFeed("<rss></rss>", BLS_NEWS_FEEDS[0]))
      .toThrow("not a valid Atom feed");
  });
});
