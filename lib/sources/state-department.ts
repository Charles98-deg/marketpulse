export const STATE_DEPARTMENT_SOURCE = {
  id: "state-department-press-rss",
  publisher: "U.S. Department of State",
  feedUrl: "https://www.state.gov/rss-feed/press-releases/feed/",
  cacheSeconds: 900,
} as const;

export type StateDepartmentRelease = {
  id: string;
  sourceId: string;
  sourceRecordId: string;
  title: string;
  summary: string;
  publisher: string;
  documentType: string | null;
  location: string | null;
  publishedAt: string;
  sourceUrl: string;
  affectedInstruments: string[];
};

export type StateDepartmentFeed = {
  source: {
    id: string;
    publisher: string;
    status: "available";
    checkedAt: string;
  };
  releases: StateDepartmentRelease[];
};

function decodeXml(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&ndash;|&#8211;/g, "–")
    .replace(/&mdash;|&#8212;/g, "—")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .trim();
}

function extractTag(xml: string, tag: string): string {
  const expression = new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + tag + ">", "i");
  return decodeXml(expression.exec(xml)?.[1] ?? "");
}

function stripMarkup(value: string): string {
  return decodeXml(
    value
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
      .replace(/<input\b[^>]*>/gi, " ")
      .replace(/<[^>]*>/g, " "),
  ).replace(/\s+/g, " ").trim().slice(0, 5_000);
}

function safeStateUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      !(url.hostname === "state.gov" || url.hostname.endsWith(".state.gov"))
    ) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function parseStateDepartmentFeed(xml: string): StateDepartmentRelease[] {
  if (xml.length > 4_000_000 || !/<rss(?:\s|>)/i.test(xml)) {
    throw new Error("State Department response is not a valid RSS feed.");
  }

  const items = xml.match(/<item\b[^>]*>[\s\S]*?<\/item>/gi) ?? [];
  const releases = items.flatMap((item): StateDepartmentRelease[] => {
    const title = extractTag(item, "title");
    const sourceRecordId = extractTag(item, "guid") || extractTag(item, "link");
    const sourceUrl = safeStateUrl(extractTag(item, "link"));
    const summary = stripMarkup(extractTag(item, "description"));
    const publishedText = extractTag(item, "pubDate");
    const publishedDate = new Date(publishedText);
    const creator = extractTag(item, "dc:creator") || "U.S. Department of State";
    const encoded = extractTag(item, "content:encoded");
    const documentTypeMatch = /<p[^>]*class=["'][^"']*doctype-meta[^"']*["'][^>]*>([\s\S]*?)<\/p>/i.exec(encoded);
    const locationMatch = /<p[^>]*class=["'][^"']*article-meta__location[^"']*["'][^>]*>([\s\S]*?)<\/p>/i.exec(encoded);
    const documentType = documentTypeMatch ? stripMarkup(documentTypeMatch[1]) : null;
    const location = locationMatch ? stripMarkup(locationMatch[1]) : null;

    if (
      !title ||
      !sourceRecordId ||
      !sourceUrl ||
      !summary ||
      !publishedText ||
      !Number.isFinite(publishedDate.getTime())
    ) return [];

    const safeId = sourceRecordId.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 180);
    return [{
      id: "state-" + safeId,
      sourceId: STATE_DEPARTMENT_SOURCE.id,
      sourceRecordId,
      title,
      summary,
      publisher: "U.S. Department of State — " + creator,
      documentType,
      location,
      publishedAt: publishedDate.toISOString(),
      sourceUrl,
      affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
    }];
  });

  const unique = new Map<string, StateDepartmentRelease>();
  for (const release of releases) {
    if (!unique.has(release.sourceRecordId)) unique.set(release.sourceRecordId, release);
  }

  return [...unique.values()].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export async function fetchStateDepartmentFeed(): Promise<StateDepartmentFeed> {
  const response = await fetch(STATE_DEPARTMENT_SOURCE.feedUrl, {
    headers: { Accept: "application/rss+xml, application/xml;q=0.9, */*;q=0.8" },
    signal: AbortSignal.timeout(12_000),
  });

  if (!response.ok) {
    throw new Error("State Department RSS request failed with HTTP " + response.status + ".");
  }

  const xml = await response.text();
  const releases = parseStateDepartmentFeed(xml);
  if (releases.length === 0) throw new Error("No State Department press releases could be parsed.");
  const checkedAt = new Date().toISOString();

  return {
    source: {
      id: STATE_DEPARTMENT_SOURCE.id,
      publisher: STATE_DEPARTMENT_SOURCE.publisher,
      status: "available",
      checkedAt,
    },
    releases,
  };
}
