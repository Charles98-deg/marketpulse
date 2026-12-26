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


export type OfacRelatedPressRelease = {
  title: string;
  url: string;
};

export type OfacNoticeDetails = {
  title: string;
  eventDate: string;
  summaryText: string;
  relatedPressReleases: OfacRelatedPressRelease[];
  sourceUrl: string;
  checkedAt: string;
};

function extractBalancedDivInner(html: string, openingIndex: number): string | null {
  const openingEnd = html.indexOf(">", openingIndex);
  if (openingEnd < 0) return null;
  const tokens = /<\/?div\b[^>]*>/gi;
  tokens.lastIndex = openingIndex;
  let depth = 0;
  let match: RegExpExecArray | null;

  while ((match = tokens.exec(html)) !== null) {
    const token = match[0];
    if (token.startsWith("</")) {
      depth -= 1;
      if (depth === 0) return html.slice(openingEnd + 1, match.index);
    } else if (!token.endsWith("/>")) {
      depth += 1;
    }
  }

  return null;
}

function safeStatePressUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !(url.hostname === "state.gov" || url.hostname.endsWith(".state.gov"))) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

function cleanNoticeText(value: string): string {
  return decodeHtml(
    value
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
      .replace(/<\/(?:p|h[1-6]|li|tr|div)>/gi, "\n")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]*>/g, " "),
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function parseOfacNoticeDetails(
  html: string,
  sourceUrl: string,
  checkedAt = new Date(),
): OfacNoticeDetails {
  const safeUrl = safeOfacUrl(sourceUrl);
  if (!safeUrl || html.length > 2_000_000) {
    throw new Error("OFAC notice response is invalid or exceeds the permitted size.");
  }

  const titleMatch = /<span[^>]*class=["'][^"']*treas-page-title[^"']*["'][^>]*>([\s\S]*?)<\/span>/i.exec(html);
  const dateMatch = /<div[^>]*class=["'][^"']*field--name-field-release-date[^"']*["'][^>]*>[\s\S]*?<time[^>]*>([^<]+)<\/time>/i.exec(html);
  const dateParts = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(dateMatch?.[1]?.trim() ?? "");
  if (!titleMatch || !dateParts) {
    throw new Error("OFAC notice title or release date could not be parsed.");
  }

  const month = Number(dateParts[1]);
  const day = Number(dateParts[2]);
  const year = Number(dateParts[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) throw new Error("OFAC notice release date is invalid.");

  const bodyFieldIndex = html.search(/class=["'][^"']*field--name-field-body[^"']*["']/i);
  const bodyItemIndex = html.indexOf('class="field__item"', bodyFieldIndex);
  const bodyStart = bodyItemIndex >= 0 ? html.lastIndexOf("<div", bodyItemIndex) : -1;
  const bodyHtml = bodyStart >= 0 ? extractBalancedDivInner(html, bodyStart) : null;
  if (!bodyHtml) throw new Error("OFAC notice body could not be extracted.");

  const paragraphs = [...bodyHtml.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((match) => cleanNoticeText(match[1]))
    .filter(Boolean)
    .slice(0, 3);
  const headings = [...bodyHtml.matchAll(/<h[34]\b[^>]*>([\s\S]*?)<\/h[34]>/gi)]
    .map((match) => cleanNoticeText(match[1]))
    .filter(Boolean)
    .slice(0, 16);

  const relatedFieldIndex = html.search(/class=["'][^"']*field--name-field-press-release-link[^"']*["']/i);
  const relatedItemIndex = html.indexOf('class="field__items"', relatedFieldIndex);
  const relatedStart = relatedItemIndex >= 0 ? html.lastIndexOf("<div", relatedItemIndex) : -1;
  const relatedHtml = relatedStart >= 0 ? extractBalancedDivInner(html, relatedStart) : null;
  const relatedPressReleases = relatedHtml
    ? [...relatedHtml.matchAll(/<a href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)]
        .flatMap((match): OfacRelatedPressRelease[] => {
          const url = safeStatePressUrl(match[1]);
          const title = cleanNoticeText(match[2]);
          return url && title ? [{ title, url }] : [];
        })
        .slice(0, 10)
    : [];

  const summaryParts = [
    ...paragraphs,
    ...headings.map((heading) => "Notice section: " + heading),
    ...relatedPressReleases.map((item) => "Related State Department publication: " + item.title),
  ];
  const summaryText = summaryParts.join("\n\n").slice(0, 5_000);
  if (summaryText.length < 100) {
    throw new Error("OFAC notice did not contain enough usable context.");
  }

  return {
    title: cleanNoticeText(titleMatch[1]),
    eventDate: date.toISOString().slice(0, 10),
    summaryText,
    relatedPressReleases,
    sourceUrl: safeUrl,
    checkedAt: checkedAt.toISOString(),
  };
}

export async function fetchOfacNoticeDetails(sourceUrl: string): Promise<OfacNoticeDetails> {
  const safeUrl = safeOfacUrl(sourceUrl);
  if (!safeUrl || !/\/recent-actions\/[0-9]{8}\/?$/.test(new URL(safeUrl).pathname)) {
    throw new Error("Only official OFAC Recent Actions notice URLs can be retrieved.");
  }

  const response = await fetch(safeUrl, {
    headers: { Accept: "text/html,application/xhtml+xml" },
    redirect: "error",
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) {
    throw new Error("OFAC notice request failed with HTTP " + response.status + ".");
  }

  const contentLength = Number(response.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > 2_000_000) {
    throw new Error("OFAC notice response exceeds the permitted size.");
  }

  const html = await response.text();
  return parseOfacNoticeDetails(html, safeUrl);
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
