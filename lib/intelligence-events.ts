import type { EventCategory } from "@/lib/events";

export type IntelligenceEvent = {
  id: string;
  sourceId: string;
  sourceRecordId: string;
  sourceType: "official_schedule" | "official_announcement";
  category: EventCategory;
  title: string;
  summary: string;
  publisher: string;
  publishedAt: string | null;
  eventAt: string | null;
  eventTimePrecision: "instant" | "date_only" | null;
  receivedAt: string;
  state: "scheduled" | "published";
  verification: "confirmed" | "developing" | "unverified";
  verificationReason: string;
  affectedInstruments: string[];
  facts: string[];
  interpretation: string;
  uncertainty: string[];
  analysisEligible?: boolean;
  analysisUnavailableReason?: string;
  sourceUrl: string;
  isIllustrative: false;
};

export type EventSourceStatus = {
  id: string;
  publisher: string;
  status: "available" | "unavailable";
  checkedAt: string | null;
  message?: string;
};

export type IntelligenceFeed = {
  fetchedAt: string;
  partial: boolean;
  events: IntelligenceEvent[];
  sources: EventSourceStatus[];
};
