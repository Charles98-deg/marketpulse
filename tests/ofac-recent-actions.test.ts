import { describe, expect, it } from "vitest";
import { parseOfacRecentActions } from "../lib/sources/ofac-recent-actions";

const html = `<html><body>
  <div class="view view-recent-actions-search view-recent-actions-search--pagefind">
    <div id="actions-list" class="view-content">
      <div class="margin-bottom-4 search-result views-row">
        <div><div class="font-sans-lg margin-bottom-05 margin-top-1 text-no-underline">
          <a href="https://ofac.treasury.gov/recent-actions/20261218/">Counter Terrorism, Cuba, Iran-related, and Russia-related Designations &amp; Updates</a>
        </div></div>
        <div><div class="margin-top-1 font-sans-2xs line-height-sans-3 margin-bottom-1">
          December 18, 2026 - <a href="https://ofac.treasury.gov/recent-actions/sanctions-list-updates/">Sanctions List Updates</a>
        </div></div>
      </div>
    </div>
  </div>
</body></html>`;

describe("OFAC Recent Actions adapter", () => {
  it("parses official sanctions headlines and date-only release dates", () => {
    const actions = parseOfacRecentActions(html, new Date("2026-12-26T14:00:00.000Z"));
    expect(actions).toHaveLength(1);
    expect(actions[0]).toMatchObject({
      id: "ofac-20261218",
      title: "Counter Terrorism, Cuba, Iran-related, and Russia-related Designations & Updates",
      eventDate: "2026-12-18",
      categoryLabel: "Sanctions List Updates",
      sourceId: "ofac-recent-actions",
    });
    expect(actions[0].summary).toContain("full notice text has not been retrieved");
  });

  it("rejects non-OFAC action links", () => {
    const unsafe = html.replace(
      "https://ofac.treasury.gov/recent-actions/20261218/",
      "https://example.com/recent-actions/20261218/",
    );
    expect(parseOfacRecentActions(unsafe)).toEqual([]);
  });

  it("rejects malformed index pages", () => {
    expect(() => parseOfacRecentActions("<html></html>")).toThrow("not valid");
  });
});
