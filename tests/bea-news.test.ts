import { describe, expect, it } from "vitest";
import { parseBeaPceNewsFeed } from "../lib/sources/bea-news";

const rss = `<?xml version="1.0" encoding="us-ascii"?>
<rss version="2.0">
  <channel>
    <title>U.S. Bureau of Economic Analysis</title>
    <item name="Personal Income and Outlays">
      <title>Personal Income and Outlays, November 2026</title>
      <link>https://www.bea.gov/news/2026/personal-income-and-outlays-november-2026</link>
      <guid isPermaLink="true">https://www.bea.gov/news/2026/personal-income-and-outlays-november-2026</guid>
      <description><![CDATA[<p>Personal income increased $94.3 billion (0.3 percent) and PCE increased $89.2 billion (0.4 percent).</p>]]></description>
      <data>
        <main>
          <current>
            <infoDate>November 2026</infoDate>
            <percentChange>+0.3</percentChange>
          </current>
          <previous>
            <infoDate>October 2026</infoDate>
            <percentChange>+0.8</percentChange>
          </previous>
        </main>
        <supplemental name="Personal Consumption Expenditures">
          <current>
            <percentChange>0.4</percentChange>
            <rateChange>89.2</rateChange>
          </current>
        </supplemental>
      </data>
      <NextReleaseDate>January 28, 2027</NextReleaseDate>
      <unitsOfMeasure>BLN$</unitsOfMeasure>
      <changeUnit>PCT</changeUnit>
      <pubDate>Wed, 23 Dec 2026 08:30:00 EST</pubDate>
    </item>
    <item name="GDP">
      <title>GDP third estimate</title>
      <link>https://www.bea.gov/news/2026/gdp-third-estimate</link>
      <guid>https://www.bea.gov/news/2026/gdp-third-estimate</guid>
      <description><![CDATA[<p>GDP increased.</p>]]></description>
      <pubDate>Wed, 23 Dec 2026 08:30:00 EST</pubDate>
    </item>
  </channel>
</rss>`;

describe("BEA Personal Income and Outlays RSS adapter", () => {
  it("extracts PCE spending and personal income values with publisher provenance", () => {
    const announcements = parseBeaPceNewsFeed(rss);

    expect(announcements).toHaveLength(1);
    expect(announcements[0]).toMatchObject({
      title: "Personal Income and Outlays, November 2026",
      publishedAt: "2026-12-23T13:30:00.000Z",
      period: "November 2026",
      personalIncomePercentChange: "+0.3",
      previousPeriod: "October 2026",
      previousIncomePercentChange: "+0.8",
      pceSpendingPercentChange: "0.4",
      pceSpendingAmountBillions: "89.2",
      nextReleaseDate: "January 28, 2027",
      unitsOfMeasure: "BLN$",
      changeUnit: "PCT",
    });
    expect(announcements[0].summary).toContain("PCE increased $89.2 billion");
  });

  it("rejects links outside the official BEA domain", () => {
    const unsafe = rss.replace(
      "https://www.bea.gov/news/2026/personal-income-and-outlays-november-2026",
      "https://example.com/fake",
    );
    expect(parseBeaPceNewsFeed(unsafe)).toEqual([]);
  });

  it("rejects malformed RSS documents", () => {
    expect(() => parseBeaPceNewsFeed("<feed></feed>")).toThrow("not a valid RSS feed");
  });
});
