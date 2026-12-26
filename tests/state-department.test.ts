import { describe, expect, it } from "vitest";
import { parseStateDepartmentFeed } from "../lib/sources/state-department";

const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:content="http://purl.org/rss/1.0/modules/content/"
  xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <item>
      <title>Statement on regional security cooperation</title>
      <link>https://www.state.gov/releases/office-of-the-spokesman/2026/12/security-cooperation/</link>
      <dc:creator><![CDATA[Office of the Spokesperson]]></dc:creator>
      <pubDate>Thu, 24 Dec 2026 16:40:39 +0000</pubDate>
      <guid isPermaLink="false">https://www.state.gov/releases/preview/719620/</guid>
      <description><![CDATA[<p>Office of the Spokesperson</p><p>The Secretary discussed regional security and diplomatic cooperation.</p>]]></description>
      <content:encoded><![CDATA[
        <p class="article-meta doctype-meta">Media Note</p>
        <p class="article-meta__location">Washington, DC</p>
      ]]></content:encoded>
    </item>
  </channel>
</rss>`;

describe("State Department press release adapter", () => {
  it("parses official statement metadata, content and publisher timestamp", () => {
    const releases = parseStateDepartmentFeed(rss);
    expect(releases).toHaveLength(1);
    expect(releases[0]).toMatchObject({
      title: "Statement on regional security cooperation",
      publishedAt: "2026-12-24T16:40:39.000Z",
      publisher: "U.S. Department of State — Office of the Spokesperson",
      documentType: "Media Note",
      location: "Washington, DC",
      sourceId: "state-department-press-rss",
    });
    expect(releases[0].summary).toContain("regional security");
    expect(releases[0].summary).not.toContain("<p>");
  });

  it("rejects links outside the official State Department domain", () => {
    const unsafe = rss.replace(
      "https://www.state.gov/releases/office-of-the-spokesman/2026/12/security-cooperation/",
      "https://example.com/fake",
    );
    expect(parseStateDepartmentFeed(unsafe)).toEqual([]);
  });

  it("rejects malformed RSS documents", () => {
    expect(() => parseStateDepartmentFeed("<feed></feed>")).toThrow("not a valid RSS feed");
  });
});
