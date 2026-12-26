import { describe, expect, it } from "vitest";
import { parseBlsCalendar } from "../lib/sources/bls-calendar";

const fixture = [
  "BEGIN:VCALENDAR",
  "VERSION:2.0",
  "BEGIN:VEVENT",
  "UID:future-cpi",
  "DTSTART;TZID=US-Eastern:20270108T083000",
  "SUMMARY:Consumer Price Index",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "UID:past-release",
  "DTSTART;TZID=US-Eastern:20261201T083000",
  "SUMMARY:Past Consumer Price Index",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "UID:future-employment",
  "DTSTART;TZID=US-Eastern:20270108T100000",
  "SUMMARY:Employment ",
  " Situation",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n");

describe("BLS release calendar parser", () => {
  it("keeps upcoming events, sorts them and converts Eastern time to UTC", () => {
    const now = new Date("2027-01-01T00:00:00.000Z");
    const releases = parseBlsCalendar(fixture, now);

    expect(releases).toHaveLength(2);
    expect(releases[0]).toMatchObject({
      id: "future-cpi",
      title: "Consumer Price Index",
      startsAt: "2027-01-08T13:30:00.000Z",
      category: "Inflation",
      affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
    });
    expect(releases[1]).toMatchObject({
      id: "future-employment",
      title: "Employment Situation",
      startsAt: "2027-01-08T15:00:00.000Z",
      category: "Employment",
    });
  });

  it("unfolds continued iCalendar lines", () => {
    const folded = [
      "BEGIN:VCALENDAR",
      "BEGIN:VEVENT",
      "UID:folded-event",
      "DTSTART;TZID=US-Eastern:20270108T100000",
      "SUMMARY:Employment ",
      " Situation",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const releases = parseBlsCalendar(folded, new Date("2027-01-01T00:00:00.000Z"));
    expect(releases[0]?.title).toBe("Employment Situation");
  });

  it("ignores malformed calendar dates", () => {
    const invalid = [
      "BEGIN:VCALENDAR",
      "BEGIN:VEVENT",
      "UID:invalid-date",
      "DTSTART;TZID=US-Eastern:20270230T083000",
      "SUMMARY:Impossible release date",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    expect(parseBlsCalendar(invalid, new Date("2027-01-01T00:00:00.000Z"))).toEqual([]);
  });
});
