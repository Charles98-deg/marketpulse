import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchBlsCalendar } from "../lib/sources/bls-calendar";
import { fetchBlsNewsFeeds } from "../lib/sources/bls-news";
import { fetchBeaPceNewsFeed } from "../lib/sources/bea-news";
import { fetchFomcCalendar } from "../lib/sources/fomc-calendar";
import { fetchStateDepartmentFeed } from "../lib/sources/state-department";
import { fetchOfacRecentActions } from "../lib/sources/ofac-recent-actions";
import { fetchFederalReserveFeed } from "../lib/sources/federal-reserve";
import { assemblePrimarySourceFeed } from "../lib/intelligence/assemble-feed";

vi.mock("../lib/sources/bls-calendar", () => ({ fetchBlsCalendar: vi.fn() }));
vi.mock("../lib/sources/bls-news", () => ({ fetchBlsNewsFeeds: vi.fn() }));
vi.mock("../lib/sources/bea-news", () => ({ fetchBeaPceNewsFeed: vi.fn() }));
vi.mock("../lib/sources/fomc-calendar", () => ({ fetchFomcCalendar: vi.fn() }));
vi.mock("../lib/sources/state-department", () => ({ fetchStateDepartmentFeed: vi.fn() }));
vi.mock("../lib/sources/ofac-recent-actions", () => ({ fetchOfacRecentActions: vi.fn() }));
vi.mock("../lib/sources/federal-reserve", () => ({ fetchFederalReserveFeed: vi.fn() }));

const checkedAt = "2026-12-26T14:00:00.000Z";

beforeEach(() => vi.resetAllMocks());

describe("primary-source event assembly", () => {
  it("combines scheduled, BLS, BEA and Federal Reserve events", async () => {
    vi.mocked(fetchBlsCalendar).mockResolvedValue({
      source: { publisher: "BLS", checkedAt, calendarUrl: "https://www.bls.gov/schedule/", cacheSeconds: 900, status: "connected" },
      releases: [{
        id: "bls-scheduled-cpi",
        title: "Consumer Price Index",
        startsAt: "2027-01-13T13:30:00.000Z",
        publisher: "BLS",
        sourceUrl: "https://www.bls.gov/schedule/news_release/cpi.htm",
        category: "Inflation",
        affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
      }],
    });
    vi.mocked(fetchBlsNewsFeeds).mockResolvedValue({
      sources: [
        { id: "bls-cpi-atom", publisher: "BLS CPI", status: "available", checkedAt },
        { id: "bls-employment-atom", publisher: "BLS Employment", status: "available", checkedAt },
      ],
      announcements: [{
        id: "bls-cpi-release",
        title: "CPI published",
        summary: "Headline and core CPI release summary.",
        publishedAt: "2026-12-10T13:30:00.000Z",
        sourceUrl: "https://www.bls.gov/news.release/archives/cpi_12102026.htm",
        publisher: "BLS CPI",
        sourceId: "bls-cpi-atom",
        sourceRecordId: "cpi-2026-12",
        affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
      }],
    });
    vi.mocked(fetchBeaPceNewsFeed).mockResolvedValue({
      source: { id: "bea-personal-income-rss", publisher: "BEA PIO", status: "available", checkedAt },
      announcements: [{
        id: "bea-pio-release",
        sourceId: "bea-personal-income-rss",
        sourceRecordId: "bea-pio-2026-11",
        title: "Personal Income and Outlays, November 2026",
        summary: "Personal income and PCE spending increased.",
        publisher: "BEA PIO",
        publishedAt: "2026-12-23T13:30:00.000Z",
        sourceUrl: "https://www.bea.gov/news/2026/personal-income-and-outlays-november-2026",
        period: "November 2026",
        personalIncomePercentChange: "+0.3",
        previousPeriod: "October 2026",
        previousIncomePercentChange: "+0.8",
        pceSpendingPercentChange: "0.4",
        pceSpendingAmountBillions: "89.2",
        nextReleaseDate: "January 28, 2027",
        unitsOfMeasure: "BLN$",
        changeUnit: "PCT",
        affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
      }],
    });
    vi.mocked(fetchFomcCalendar).mockResolvedValue({
      source: {
        id: "federal-reserve-fomc-calendar",
        publisher: "Federal Reserve FOMC",
        status: "available",
        checkedAt,
      },
      meetings: [{
        id: "fomc-2027-01-26-27",
        sourceId: "federal-reserve-fomc-calendar",
        sourceRecordId: "fomc-2027-01-26-27",
        sourceType: "official_schedule",
        category: "Central banks",
        title: "FOMC meeting · 26–27 January 2027",
        summary: "Official FOMC calendar meeting date range.",
        publisher: "Federal Reserve FOMC",
        publishedAt: null,
        eventAt: "2027-01-26",
        eventTimePrecision: "date_only",
        receivedAt: checkedAt,
        state: "scheduled",
        verification: "developing",
        verificationReason: "Future date is tentative.",
        affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
        facts: ["Meeting dates: 26–27 January 2027."],
        interpretation: "No decision before the meeting.",
        uncertainty: ["Exact statement time not supplied."],
        sourceUrl: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm",
        isIllustrative: false,
      }],
    });
    vi.mocked(fetchStateDepartmentFeed).mockResolvedValue({
      source: {
        id: "state-department-press-rss",
        publisher: "U.S. Department of State",
        status: "available",
        checkedAt,
      },
      releases: [{
        id: "state-security-statement",
        sourceId: "state-department-press-rss",
        sourceRecordId: "state-preview-123",
        title: "Statement on regional security cooperation",
        summary: "The Secretary discussed regional security and diplomatic cooperation.",
        publisher: "U.S. Department of State — Office of the Spokesperson",
        documentType: "Media Note",
        location: "Washington, DC",
        publishedAt: "2026-12-24T16:40:39.000Z",
        sourceUrl: "https://www.state.gov/releases/office-of-the-spokesman/2026/12/security-cooperation/",
        affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
      }],
    });
    vi.mocked(fetchOfacRecentActions).mockResolvedValue({
      source: {
        id: "ofac-recent-actions",
        publisher: "U.S. Treasury OFAC",
        status: "available",
        checkedAt,
      },
      actions: [{
        id: "ofac-20261218",
        sourceId: "ofac-recent-actions",
        sourceRecordId: "20261218",
        title: "Iran-related sanctions designations",
        summary: "OFAC lists this action under Sanctions List Updates. Full notice text has not been retrieved.",
        publisher: "U.S. Treasury OFAC",
        categoryLabel: "Sanctions List Updates",
        eventDate: "2026-12-18",
        receivedAt: checkedAt,
        sourceUrl: "https://ofac.treasury.gov/recent-actions/20261218/",
        affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
      }],
    });
    vi.mocked(fetchFederalReserveFeed).mockResolvedValue({
      source: { id: "federal-reserve-monetary-policy-rss", publisher: "Federal Reserve", feedUrl: "https://www.federalreserve.gov/feeds/press_monetary.xml", checkedAt, cacheSeconds: 900, status: "connected" },
      announcements: [{
        id: "fed-statement",
        title: "FOMC statement",
        summary: "The Federal Reserve published a policy statement.",
        category: "Central banks",
        publisher: "Federal Reserve",
        publishedAt: "2026-12-09T19:00:00.000Z",
        receivedAt: checkedAt,
        sourceUrl: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm",
        verification: "confirmed",
        verificationReason: "Published in the official Fed feed.",
        affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
      }],
    });

    const result = await assemblePrimarySourceFeed();

    expect(result.unavailable).toBe(false);
    expect(result.feed.partial).toBe(false);
    expect(result.feed.events).toHaveLength(7);
    expect(result.feed.events.map((event) => event.sourceType)).toContain("official_schedule");
    expect(result.feed.events.some((event) => event.sourceId === "bea-personal-income-rss")).toBe(true);
    expect(result.feed.events.some((event) => event.eventTimePrecision === "date_only")).toBe(true);
    expect(result.feed.events.some((event) => event.category === "Geopolitics")).toBe(true);
    expect(result.feed.events.some((event) => event.analysisEligible === false)).toBe(true);
    expect(result.feed.sources).toHaveLength(8);
  });

  it("keeps available source events when one provider fails", async () => {
    vi.mocked(fetchBlsCalendar).mockRejectedValue(new Error("calendar down"));
    vi.mocked(fetchBlsNewsFeeds).mockResolvedValue({
      sources: [
        { id: "bls-cpi-atom", publisher: "BLS CPI", status: "available", checkedAt },
        { id: "bls-employment-atom", publisher: "BLS Employment", status: "available", checkedAt },
      ],
      announcements: [],
    });
    vi.mocked(fetchBeaPceNewsFeed).mockRejectedValue(new Error("BEA down"));
    vi.mocked(fetchFomcCalendar).mockResolvedValue({
      source: {
        id: "federal-reserve-fomc-calendar",
        publisher: "Federal Reserve FOMC",
        status: "available",
        checkedAt,
      },
      meetings: [],
    });
    vi.mocked(fetchStateDepartmentFeed).mockResolvedValue({
      source: {
        id: "state-department-press-rss",
        publisher: "U.S. Department of State",
        status: "available",
        checkedAt,
      },
      releases: [],
    });
    vi.mocked(fetchOfacRecentActions).mockResolvedValue({
      source: {
        id: "ofac-recent-actions",
        publisher: "U.S. Treasury OFAC",
        status: "available",
        checkedAt,
      },
      actions: [],
    });
    vi.mocked(fetchFederalReserveFeed).mockResolvedValue({
      source: { id: "federal-reserve-monetary-policy-rss", publisher: "Federal Reserve", feedUrl: "https://www.federalreserve.gov/feeds/press_monetary.xml", checkedAt, cacheSeconds: 900, status: "connected" },
      announcements: [],
    });

    const result = await assemblePrimarySourceFeed();

    expect(result.unavailable).toBe(false);
    expect(result.feed.partial).toBe(true);
    expect(result.feed.sources.filter((source) => source.status === "unavailable")).toHaveLength(2);
  });
});
