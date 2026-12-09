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

/**
 * Load the newest NIH sync JSON (GitHub Actions daily job writes this file).
 * Tries same-origin public copy first, then raw GitHub main (updates before Pages rebuild).
 */
export async function fetchLiveAdrcPublicationsGrantsFeed(): Promise<LiveFeedResult> {
  const bp = basePath();
  const cacheBust = `t=${Date.now()}`;
  const candidates = [
    bp
      ? `${bp}/data/adrcPublicationsGrants.json?${cacheBust}`
      : `/data/adrcPublicationsGrants.json?${cacheBust}`,
    `${GITHUB_RAW}?${cacheBust}`,
  ];

  let lastError: Error | null = null;
  for (const url of candidates) {
    try {
      const feed = await fetchFromUrl(url);
      if (feed) {
        return {
          feed: {
            ...feed,
            meta: {
              ...feed.meta,
              liveFeedSources: candidates,
            },
          },
          sourceUrl: url.split("?")[0] ?? url,
        };
      }
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw lastError ?? new Error("Could not load live publications & grants feed.");
}

export function compareFeedSync(
  a: string | undefined,
  b: string | undefined,
): number {
  if (!a || !b) return 0;
  return a.localeCompare(b);
}