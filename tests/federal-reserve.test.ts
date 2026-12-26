import { describe, expect, it } from "vitest";
import { parseFederalReserveFeed } from "../lib/sources/federal-reserve";

const xml = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0">
  <channel>
    <title>Federal Reserve monetary policy</title>
    <item>
      <title><![CDATA[Federal Reserve issues FOMC statement]]></title>
      <link><![CDATA[https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm]]></link>
      <guid><![CDATA[https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm]]></guid>
      <description><![CDATA[Federal Reserve issues FOMC statement]]></description>
      <category>Monetary Policy</category>
      <pubDate><![CDATA[Wed, 9 Dec 2026 19:00:00 GMT]]></pubDate>
    </item>
    <item>
      <title>Minutes of the Board&#39;s discount rate meetings</title>
      <link>https://www.federalreserve.gov/newsevents/pressreleases/monetary20261124a.htm</link>
      <guid>https://www.federalreserve.gov/newsevents/pressreleases/monetary20261124a.htm</guid>
      <description>Minutes of the Board&#39;s discount rate meetings</description>
      <category>Monetary Policy</category>
      <pubDate>Tue, 24 Nov 2026 19:00:00 GMT</pubDate>
    </item>
  </channel>
</rss>`;

describe("Federal Reserve RSS adapter", () => {
  it("extracts publisher-confirmed items and preserves publication and receipt timestamps", () => {
    const receivedAt = new Date("2026-12-26T12:00:00.000Z");
    const announcements = parseFederalReserveFeed(xml, receivedAt);

    expect(announcements).toHaveLength(2);
    expect(announcements[0]).toMatchObject({
      title: "Federal Reserve issues FOMC statement",
      publishedAt: "2026-12-09T19:00:00.000Z",
      receivedAt: "2026-12-26T12:00:00.000Z",
      category: "Monetary Policy",
      verification: "confirmed",
    });
    expect(announcements[1].title).toBe("Minutes of the Board's discount rate meetings");
  });

  it("rejects links outside the Federal Reserve domain", () => {
    const unsafe = xml.replace(
      "https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm",
      "https://example.com/fake",
    );
    const announcements = parseFederalReserveFeed(unsafe);
    expect(announcements.every((item) => item.sourceUrl.startsWith("https://www.federalreserve.gov/"))).toBe(true);
  });

  it("rejects non-RSS documents", () => {
    expect(() => parseFederalReserveFeed("<html>not an RSS feed</html>")).toThrow("not a valid RSS");
  });
});
