export type EventCategory = "Macro" | "Central banks" | "Geopolitics";
export type VerificationState = "confirmed" | "developing" | "unverified";

export type MarketEvent = {
  id: string;
  category: EventCategory;
  title: string;
  summary: string;
  publisher: string;
  publishedAt: string | null;
  receivedAt: string | null;
  verification: VerificationState;
  affectedInstruments: string[];
  facts: string[];
  interpretation: string;
  uncertainty: string[];
  sourceUrl: string | null;
  isIllustrative: true;
};

/**
 * Deliberately fictional walkthrough records. They contain no market claims
 * and must never be rendered as live events or used for trading decisions.
 * Replace this module with validated server data when ingestion is ready.
 */
export const illustrativeEvents: MarketEvent[] = [
  {
    id: "sample-cpi",
    category: "Macro",
    title: "Example: US inflation release record",
    summary:
      "A walkthrough record showing where an official inflation release, its source timestamps and its extracted values will appear.",
    publisher: "Example publisher — not connected",
    publishedAt: null,
    receivedAt: null,
    verification: "unverified",
    affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
    facts: [
      "No release value is supplied in this example.",
      "Forecast provider and consensus value have not been configured.",
      "Publisher publication time and MarketPulse receipt time are intentionally empty.",
    ],
    interpretation:
      "No market interpretation is generated from this placeholder. A real analysis requires a verified release, comparable prior and forecast values, and timestamped market observations.",
    uncertainty: [
      "No primary-source payload is connected.",
      "No market prices or cross-asset observations are available.",
    ],
    sourceUrl: null,
    isIllustrative: true,
  },
  {
    id: "sample-fed",
    category: "Central banks",
    title: "Example: Federal Reserve policy communication",
    summary:
      "A sample central-bank event showing how source verification and instrument relevance will be recorded.",
    publisher: "Federal Reserve — connector not configured",
    publishedAt: null,
    receivedAt: null,
    verification: "unverified",
    affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
    facts: [
      "This is a fictional interface example, not an actual Fed announcement.",
      "No statement, speech or policy decision is attached.",
    ],
    interpretation:
      "Policy implications must be assessed from the original communication and compared with market expectations. This example makes no claim about the current policy outlook.",
    uncertainty: [
      "No original Federal Reserve document is attached.",
      "No rate expectations or yield observations are connected.",
    ],
    sourceUrl: null,
    isIllustrative: true,
  },
  {
    id: "sample-geopolitics",
    category: "Geopolitics",
    title: "Example: Developing geopolitical report",
    summary:
      "A sample developing-story record illustrating how unverified claims will be separated from confirmed facts.",
    publisher: "No publisher attached",
    publishedAt: null,
    receivedAt: null,
    verification: "unverified",
    affectedInstruments: ["XAUUSD", "US500"],
    facts: [
      "No real-world incident is represented by this record.",
      "There is no attributable report or official confirmation.",
    ],
    interpretation:
      "No directional market conclusion should be drawn. A real assessment would first establish the event, location, official response and any measurable disruption.",
    uncertainty: [
      "No attributable primary or trusted source.",
      "No independently verified market impact.",
    ],
    sourceUrl: null,
    isIllustrative: true,
  },
];

export function searchEvents(events: MarketEvent[], query: string): MarketEvent[] {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) return events;

  return events.filter((event) =>
    [
      event.title,
      event.summary,
      event.category,
      event.publisher,
      ...event.affectedInstruments,
    ]
      .join(" ")
      .toLocaleLowerCase()
      .includes(normalized),
  );
}
