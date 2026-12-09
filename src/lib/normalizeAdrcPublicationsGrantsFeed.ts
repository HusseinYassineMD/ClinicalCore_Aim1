import type { AdrcPublicationsGrantsFeed } from "@/lib/adrcPublicationsGrantsTypes";

/** Recompute header metrics from row arrays so tiles, lists, and charts stay aligned. */
export function normalizeAdrcPublicationsGrantsFeed(
  feed: AdrcPublicationsGrantsFeed,
): AdrcPublicationsGrantsFeed {
  const publications = feed.publications ?? [];
  const grants = feed.grants ?? [];
  return {
    ...feed,
    publications,
    grants,
    meta: {
      ...feed.meta,
      totalPublicationsInFeed: publications.length,
      totalGrantsInFeed: grants.length,
      newPublicationsThisMonth: publications.filter((p) => p.isNewThisMonth).length,
      newGrantsThisMonth: grants.filter((g) => g.isNewThisMonth).length,
      uniqueScholarsInPublicationFeed:
        feed.meta.uniqueScholarsInPublicationFeed ??
        new Set(
          publications.flatMap((p) => {
            const matches = p.rosterMatches ?? [];
            if (matches.length) return matches.map((m) => m.personId);
            return p.personId ? [p.personId] : [];
          }),
        ).size,
    },
  };
}

export function feedContentKey(feed: AdrcPublicationsGrantsFeed): string {
  return [
    feed.meta.lastSync,
    feed.publications.length,
    feed.grants.length,
    feed.meta.newPublicationsThisMonth,
    feed.meta.newGrantsThisMonth,
  ].join("|");
}