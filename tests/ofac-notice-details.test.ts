import { describe, expect, it } from "vitest";
import { parseOfacNoticeDetails } from "../lib/sources/ofac-recent-actions";

const notice = `<html><body>
  <span class="treas-page-title">Sanctions and General License Updates</span>
  <article class="node node--type-ofac-recent-action">
    <div class="field field--name-field-release-date"><div class="field__item"><time>12/18/2026</time></div></div>
    <div class="field field--name-field-press-release-link">
      <div class="field__items">
        <div class="field__item"><a href="https://www.state.gov/releases/office-of-the-spokesman/2026/12/related-sanctions/">Related State Department sanctions statement</a></div>
        <div class="field__item"><a href="https://example.com/unsafe">Unsafe link</a></div>
      </div>
    </div>
    <div class="clearfix text-formatted usa-prose field field--name-field-body field--type-text-long">
      <div class="field__item">
        <p>OFAC is issuing Iran-related General License II authorizing a wind down of certain transactions.</p>
        <p>OFAC is also issuing Russia-related General License 131M and updated frequently asked questions.</p>
        <p>OFAC has made changes to the Specially Designated Nationals and Blocked Persons List.</p>
        <h3>Specially Designated Nationals List Updates</h3>
        <h4>The following individuals have been added to OFAC's SDN List</h4>
        <p>Example Person; DOB 01 Jan 1970; Passport X123456; home address.</p>
      </div>
    </div>
  </article>
</body></html>`;

describe("OFAC on-demand notice context", () => {
  it("extracts official notice context without copying personal identifiers", () => {
    const result = parseOfacNoticeDetails(
      notice,
      "https://ofac.treasury.gov/recent-actions/20261218/",
      new Date("2026-12-26T14:00:00.000Z"),
    );

    expect(result).toMatchObject({
      title: "Sanctions and General License Updates",
      eventDate: "2026-12-18",
      relatedPressReleases: [{
        title: "Related State Department sanctions statement",
        url: "https://www.state.gov/releases/office-of-the-spokesman/2026/12/related-sanctions/",
      }],
    });
    expect(result.summaryText).toContain("General License II");
    expect(result.summaryText).toContain("Specially Designated Nationals List Updates");
    expect(result.summaryText).not.toContain("Example Person");
    expect(result.summaryText).not.toContain("Passport X123456");
    expect(result.summaryText).not.toContain("Unsafe link");
  });

  it("rejects non-OFAC source URLs", () => {
    expect(() => parseOfacNoticeDetails(notice, "https://example.com/recent-actions/20261218/")).toThrow();
  });
});
