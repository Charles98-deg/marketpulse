export const OFAC_RECENT_ACTIONS_SOURCE = {
  id: "ofac-recent-actions",
  publisher: "U.S. Department of the Treasury — Office of Foreign Assets Control",
  url: "https://ofac.treasury.gov/recent-actions",
  cacheSeconds: 900,
} as const;

export type OfacRecentAction = {
  id: string;
  sourceId: string;
  sourceRecordId: string;
  title: string;
  summary: string;
  publisher: string;
  categoryLabel: string;
  eventDate: string;
  receivedAt: string;
  sourceUrl: string;
  affectedInstruments: string[];
};

export type OfacRecentActionsResult = {
  source: {
    id: string;
    publisher: string;
    status: "available";
    checkedAt: string;
  };
  actions: OfacRecentAction[];
};

function decodeHtml(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&ndash;/g, "–")
    .replace(/&mdash;/g, "—")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function stripTags(value: string): string {
  return decodeHtml(value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ")).trim();
}

function safeOfacUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      !(url.hostname === "ofac.treasury.gov" || url.hostname.endsWith(".ofac.treasury.gov"))
    ) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function parseOfacRecentActions(
  html: string,
  checkedAt = new Date(),
): OfacRecentAction[] {
  if (html.length > 3_000_000 || !html.includes("view-recent-actions-search")) {
    throw new Error("OFAC Recent Actions response is not valid.");
  }

  const pattern = /<a href=["']([^"']*ofac\.treasury\.gov\/recent-actions\/[^"']+)["']>([\s\S]*?)<\/a>\s*<\/div>\s*<\/div>\s*<div>\s*<div[^>]*>([\s\S]*?)\s*-\s*<a href=["'][^"']+["']>([\s\S]*?)<\/a>/gi;
  const actions = [...html.matchAll(pattern)].flatMap((match): OfacRecentAction[] => {
    const sourceUrl = safeOfacUrl(match[1]);
    const title = stripTags(match[2]);
    const dateText = stripTags(match[3]);
    const categoryLabel = stripTags(match[4]);
    const parsedDate = new Date(dateText + " UTC");

    if (
      !sourceUrl ||
      !title ||
      !categoryLabel ||
      !Number.isFinite(parsedDate.getTime())
    ) return [];

    const eventDate = parsedDate.toISOString().slice(0, 10);
    const sourceRecordId = sourceUrl.split("/").filter(Boolean).at(-1) ?? "";
    if (!sourceRecordId) return [];

    const safeId = sourceRecordId.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 140);
    return [{
      id: "ofac-" + safeId,
      sourceId: OFAC_RECENT_ACTIONS_SOURCE.id,
      sourceRecordId,
      title,
      summary: "OFAC lists this action under " + categoryLabel +
        ". The listing confirms the published headline and date; the full notice text has not been retrieved into this event record.",
      publisher: OFAC_RECENT_ACTIONS_SOURCE.publisher,
      categoryLabel,
      eventDate,
      receivedAt: checkedAt.toISOString(),
      sourceUrl,
      affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
    }];
  });

  const unique = new Map<string, OfacRecentAction>();
  for (const action of actions) {
    if (!unique.has(action.sourceRecordId)) unique.set(action.sourceRecordId, action);
  }

  return [...unique.values()].slice(0, 10);
}

export async function fetchOfacRecentActions(): Promise<OfacRecentActionsResult> {
  const response = await fetch(OFAC_RECENT_ACTIONS_SOURCE.url, {
    headers: { Accept: "text/html,application/xhtml+xml" },
    signal: AbortSignal.timeout(12_000),
  });

  if (!response.ok) {
    throw new Error("OFAC Recent Actions request failed with HTTP " + response.status + ".");
  }

  const html = await response.text();
  const checkedAt = new Date();
  const actions = parseOfacRecentActions(html, checkedAt);
  if (actions.length === 0) {
    throw new Error("No OFAC Recent Actions entries could be parsed.");
  }

  return {
    source: {
      id: OFAC_RECENT_ACTIONS_SOURCE.id,
      publisher: OFAC_RECENT_ACTIONS_SOURCE.publisher,
      status: "available",
      checkedAt: checkedAt.toISOString(),
    },
    actions,
  };
}
