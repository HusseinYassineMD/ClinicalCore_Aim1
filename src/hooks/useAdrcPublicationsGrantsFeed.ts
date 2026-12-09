"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import bundledFeed from "@/data/adrcPublicationsGrants.json";
import type { AdrcPublicationsGrantsFeed } from "@/lib/adrcPublicationsGrantsTypes";
import {
  syncAdrcPublicationsGrantsFromNihApis,
  type NihSyncProgress,
} from "@/lib/adrcSync/syncFromNihApis";
import {
  compareFeedSync,
  fetchLiveAdrcPublicationsGrantsFeed,
} from "@/lib/fetchLiveAdrcPublicationsGrantsFeed";
import {
  feedContentKey,
  normalizeAdrcPublicationsGrantsFeed,
} from "@/lib/normalizeAdrcPublicationsGrantsFeed";
import { triggerAdrcPubsGrantsGithubSync } from "@/lib/triggerAdrcPubsGrantsGithubSync";

type RefreshStatus = "idle" | "loading" | "success" | "error";

const bundled = normalizeAdrcPublicationsGrantsFeed(
  bundledFeed as AdrcPublicationsGrantsFeed,
);

function applyLiveFeed(
  live: AdrcPublicationsGrantsFeed,
  opts: { silent?: boolean },
  prev: AdrcPublicationsGrantsFeed,
): boolean {
  const manual = !opts.silent;
  const newer = compareFeedSync(live.meta.lastSync, prev.meta.lastSync) > 0;
  const diff = feedContentKey(live) !== feedContentKey(prev);
  return manual || newer || diff;
}

export function useAdrcPublicationsGrantsFeed() {
  const [feed, setFeed] = useState<AdrcPublicationsGrantsFeed>(bundled);
  const [feedKey, setFeedKey] = useState(() => feedContentKey(bundled));
  const [refreshGeneration, setRefreshGeneration] = useState(0);
  const [status, setStatus] = useState<RefreshStatus>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState<NihSyncProgress | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const commitFeed = useCallback((live: AdrcPublicationsGrantsFeed, manual: boolean) => {
    let changed = false;
    setFeed((prev) => {
      if (applyLiveFeed(live, { silent: !manual }, prev)) {
        changed = true;
        return live;
      }
      return prev;
    });
    if (changed || manual) {
      setFeedKey(feedContentKey(live));
      setRefreshGeneration((n) => n + 1);
    }
    return changed;
  }, []);

  const refresh = useCallback(
    async (opts?: { silent?: boolean }) => {
      const manual = !opts?.silent;
      if (manual) {
        setStatus("loading");
        setMessage(null);
        setProgress(null);
        void triggerAdrcPubsGrantsGithubSync();
      }
      let persisted: AdrcPublicationsGrantsFeed | null = null;
      try {
        try {
          const r = await fetchLiveAdrcPublicationsGrantsFeed();
          persisted = normalizeAdrcPublicationsGrantsFeed(r.feed);
        } catch {
          persisted = null;
        }

        let live: AdrcPublicationsGrantsFeed;
        if (manual) {
          live = await syncAdrcPublicationsGrantsFromNihApis({
            persistedFeed: persisted,
            onProgress: (p) => {
              if (mounted.current) setProgress(p);
            },
          });
        } else if (persisted) {
          live = persisted;
        } else {
          throw new Error("Could not load publications & grants feed.");
        }

        if (!mounted.current) return;
        const changed = commitFeed(live, manual);

        if (manual) {
          setProgress(null);
          if (changed) {
            setMessage(
              `Live NIH refresh complete — metrics, lists, and charts updated (${live.meta.totalPublicationsInFeed} publications · ${live.meta.totalGrantsInFeed} grants). ${live.meta.apis}`,
            );
          } else {
            setMessage(
              "Live NIH query matches what is already on screen; metrics and charts are up to date.",
            );
          }
        }
        setLastCheckedAt(new Date().toISOString());
        setStatus("success");
      } catch (err) {
        if (!mounted.current) return;
        if (
          manual &&
          (await persistedFallback(err, commitFeed, setMessage, setProgress))
        ) {
          setLastCheckedAt(new Date().toISOString());
          setStatus("success");
          return;
        }
        setStatus("error");
        if (manual) {
          setProgress(null);
          setMessage(
            err instanceof Error ? err.message : "Refresh failed. Try again in a moment.",
          );
        }
      } finally {
        if (mounted.current && manual) {
          setStatus((s) => (s === "loading" ? "idle" : s));
        }
      }
    },
    [commitFeed],
  );

  useEffect(() => {
    void refresh({ silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once on mount
  }, []);

  return {
    feed,
    feedKey,
    refreshGeneration,
    refresh,
    refreshStatus: status,
    refreshMessage: message,
    refreshProgress: progress,
    lastCheckedAt,
    bundledLastSync: bundled.meta.lastSync,
  };
}

async function persistedFallback(
  err: unknown,
  commitFeed: (live: AdrcPublicationsGrantsFeed, manual: boolean) => boolean,
  setMessage: (m: string | null) => void,
  setProgress: (p: NihSyncProgress | null) => void,
): Promise<boolean> {
  try {
    const r = await fetchLiveAdrcPublicationsGrantsFeed();
    const live = normalizeAdrcPublicationsGrantsFeed(r.feed);
    commitFeed(live, true);
    setProgress(null);
    setMessage(
      `Live NIH query unavailable; loaded latest server sync (${live.meta.lastSync.slice(0, 10)}). ${err instanceof Error ? err.message : ""}`.trim(),
    );
    return true;
  } catch {
    return false;
  }
}