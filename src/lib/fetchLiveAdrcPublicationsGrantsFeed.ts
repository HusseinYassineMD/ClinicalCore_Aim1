import type { AdrcPublicationsGrantsFeed } from "@/lib/adrcPublicationsGrantsTypes";

const GITHUB_RAW =
  "https://raw.githubusercontent.com/HusseinYassineMD/ClinicalCore_Aim1/main/public/data/adrcPublicationsGrants.json";

function basePath(): string {
  const raw = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
  return raw.replace(/\/$/, "");
}

function isValidFeed(value: unknown): value is AdrcPublicationsGrantsFeed {
  if (!value || typeof value !== "object") return false;
  const v = value as AdrcPublicationsGrantsFeed;
  return (
    Boolean(v.meta?.lastSync) &&
    Array.isArray(v.publications) &&
    Array.isArray(v.grants)
  );
}

async function fetchFromUrl(url: string): Promise<AdrcPublicationsGrantsFeed | null> {
  const res = await fetch(url, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) return null;
  const data: unknown = await res.json();
  return isValidFeed(data) ? data : null;
}

export type LiveFeedResult = {
  feed: AdrcPublicationsGrantsFeed;
  sourceUrl: string;
};

function pickNewestFeed(
  entries: { feed: AdrcPublicationsGrantsFeed; sourceUrl: string }[],
): { feed: AdrcPublicationsGrantsFeed; sourceUrl: string } | null {
  if (!entries.length) return null;
  return [...entries].sort((a, b) => {
    const bySync = compareFeedSync(b.feed.meta.lastSync, a.feed.meta.lastSync);
    if (bySync !== 0) return bySync;
    return b.feed.publications.length - a.feed.publications.length;
  })[0]!;
}

/**
 * Load the newest NIH sync JSON (GitHub Actions daily job writes this file).
 * Fetches same-origin and raw GitHub in parallel and uses whichever is newer.
 */
export async function fetchLiveAdrcPublicationsGrantsFeed(): Promise<LiveFeedResult> {
  const bp = basePath();
  const cacheBust = `t=${Date.now()}`;
  const candidateUrls = [
    bp
      ? `${bp}/data/adrcPublicationsGrants.json?${cacheBust}`
      : `/data/adrcPublicationsGrants.json?${cacheBust}`,
    `${GITHUB_RAW}?${cacheBust}`,
  ];

  const settled = await Promise.allSettled(
    candidateUrls.map(async (url) => {
      const feed = await fetchFromUrl(url);
      if (!feed) throw new Error(`Empty feed: ${url}`);
      return {
        feed,
        sourceUrl: url.split("?")[0] ?? url,
      };
    }),
  );

  const ok = settled
    .filter((r): r is PromiseFulfilledResult<{ feed: AdrcPublicationsGrantsFeed; sourceUrl: string }> => r.status === "fulfilled")
    .map((r) => r.value);

  const best = pickNewestFeed(ok);
  if (!best) {
    const err = settled.find((r) => r.status === "rejected");
    throw err && err.status === "rejected"
      ? err.reason instanceof Error
        ? err.reason
        : new Error(String(err.reason))
      : new Error("Could not load live publications & grants feed.");
  }

  return {
    feed: {
      ...best.feed,
      meta: {
        ...best.feed.meta,
        liveFeedSources: candidateUrls.map((u) => u.split("?")[0] ?? u),
      },
    },
    sourceUrl: best.sourceUrl,
  };
}

export function compareFeedSync(
  a: string | undefined,
  b: string | undefined,
): number {
  if (!a || !b) return 0;
  return a.localeCompare(b);
}