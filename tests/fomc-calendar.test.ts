import { describe, expect, it } from "vitest";
import { parseFomcCalendar } from "../lib/sources/fomc-calendar";

const html = `<html><body>
  <div class="panel panel-default">
    <div class="panel-heading"><h4><a id="45694">2027 FOMC Meetings</a></h4></div>
    <div class="row fomc-meeting">
      <div class="fomc-meeting__month"><strong>January</strong></div>
      <div class="fomc-meeting__date">26-27</div>
    </div>
    <div class="row fomc-meeting">
      <div class="fomc-meeting__month"><strong>March</strong></div>
      <div class="fomc-meeting__date">16-17*</div>
    </div>
    <div class="panel-footer">* Summary of Economic Projections.</div>
  </div>
  <div class="panel panel-default">
    <div class="panel-heading"><h4><a id="42828">2026 FOMC Meetings</a></h4></div>
    <div class="row fomc-meeting">
      <div class="fomc-meeting__month"><strong>December</strong></div>
      <div class="fomc-meeting__date">8-9*</div>
    </div>
    <div class="panel-footer">Past year.</div>
  </div>
</body></html>`;

describe("FOMC date-only calendar adapter", () => {
  it("parses future meeting ranges without inventing publication times", () => {
    const meetings = parseFomcCalendar(html, new Date("2026-12-26T12:00:00.000Z"));

    expect(meetings).toHaveLength(2);
    expect(meetings[0]).toMatchObject({
      eventAt: "2027-01-26",
      eventTimePrecision: "date_only",
      verification: "developing",
      state: "scheduled",
      title: "FOMC meeting · 26–27 January 2027",
    });
    expect(meetings[1].facts).toContain(
      "The meeting is marked as associated with a Summary of Economic Projections.",
    );
    expect(meetings[0].summary).toContain("does not specify a statement publication time");
  });

  it("rejects malformed calendar markup", () => {
    expect(() => parseFomcCalendar("<html></html>")).toThrow("not valid");
  });
});
