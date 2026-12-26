import "server-only";

import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import type { IntelligenceFeed } from "@/lib/intelligence-events";

export type PersistenceResult =
  | { status: "stored"; eventCount: number; sourceRevisionCount: number }
  | { status: "not_configured" }
  | { status: "failed"; message: string };

function snapshotForRevision(event: IntelligenceFeed["events"][number]) {
  return {
    event_type: event.sourceType,
    category: event.category,
    title: event.title,
    summary: event.summary,
    publisher: event.publisher,
    published_at: event.publishedAt,
    event_at: event.eventAt,
    event_time_precision: event.eventTimePrecision,
    state: event.state,
    verification_state: event.verification,
    verification_reason: event.verificationReason,
    affected_instruments: event.affectedInstruments,
    facts: event.facts,
    interpretation: event.interpretation,
    uncertainty: event.uncertainty,
    source_url: event.sourceUrl,
  };
}

export async function persistPrimarySourceFeed(
  feed: IntelligenceFeed,
): Promise<PersistenceResult> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return { status: "not_configured" };
  }

  try {
    const supabase = createAdminClient();
    const now = new Date().toISOString();

    const eventRows = feed.events.map((event) => ({
      id: event.id,
      source_id: event.sourceId,
      event_type: event.sourceType,
      category: event.category,
      title: event.title,
      summary: event.summary,
      publisher: event.publisher,
      published_at: event.publishedAt,
      event_at: event.eventAt,
      event_time_precision: event.eventTimePrecision,
      state: event.state,
      verification_state: event.verification,
      verification_reason: event.verificationReason,
      affected_instruments: event.affectedInstruments,
      facts: event.facts,
      interpretation: event.interpretation,
      uncertainty: event.uncertainty,
      source_url: event.sourceUrl,
      is_illustrative: false,
      updated_at: now,
    }));

    const revisionRows = feed.events.map((event) => {
      const payload = snapshotForRevision(event);
      const revisionHash = createHash("sha256")
        .update(JSON.stringify(payload))
        .digest("hex");
      return {
        event_id: event.id,
        source_id: event.sourceId,
        source_record_id: event.sourceRecordId,
        revision_hash: revisionHash,
        payload,
      };
    });

    const sourceRows = feed.events.map((event) => ({
      event_id: event.id,
      source_id: event.sourceId,
      source_record_id: event.sourceRecordId,
      source_url: event.sourceUrl,
      published_at: event.publishedAt,
      is_primary: true,
      evidence: snapshotForRevision(event),
    }));

    if (eventRows.length > 0) {
      const { error } = await supabase
        .from("events")
        .upsert(eventRows, { onConflict: "id" });
      if (error) throw error;
    }

    if (revisionRows.length > 0) {
      const { error } = await supabase
        .from("event_revisions")
        .upsert(revisionRows, {
          onConflict: "source_id,source_record_id,revision_hash",
          ignoreDuplicates: true,
        });
      if (error) throw error;

      const { error: sourceError } = await supabase
        .from("event_sources")
        .upsert(sourceRows, {
          onConflict: "source_id,source_record_id",
        });
      if (sourceError) throw sourceError;
    }

    const healthRows = feed.sources.map((source) => ({
      source_id: source.id,
      status: source.status === "available" ? "available" : "unavailable",
      checked_at: source.checkedAt ?? feed.fetchedAt,
      message: source.message ?? "",
    }));

    if (healthRows.length > 0) {
      const { error } = await supabase.from("source_health").insert(healthRows);
      if (error) throw error;
    }

    return {
      status: "stored",
      eventCount: eventRows.length,
      sourceRevisionCount: revisionRows.length,
    };
  } catch (error) {
    return {
      status: "failed",
      message: error instanceof Error ? error.message : "Database persistence failed.",
    };
  }
}
