"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import bundledFeed from "@/data/adrcPublicationsGrants.json";
import type { AdrcPublicationsGrantsFeed } from "@/lib/adrcPublicationsGrantsTypes";
import {
  compareFeedSync,
  fetchLiveAdrcPublicationsGrantsFeed,
} from "@/lib/fetchLiveAdrcPublicationsGrantsFeed";
import {
  feedContentKey,
  normalizeAdrcPublicationsGrantsFeed,
} from "@/lib/normalizeAdrcPublicationsGrantsFeed";

type RefreshStatus = "idle" | "loading" | "success" | "error";

const bundled = normalizeAdrcPublicationsGrantsFeed(
  bundledFeed as AdrcPublicationsGrantsFeed,
);

export function useAdrcPublicationsGrantsFeed() {
  const [feed, setFeed] = useState<AdrcPublicationsGrantsFeed>(bundled);
  const [feedKey, setFeedKey] = useState(() => feedContentKey(bundled));
  const [refreshGeneration, setRefreshGeneration] = useState(0);
  const [status, setStatus] = useState<RefreshStatus>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const refresh = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) {
      setStatus("loading");
      setMessage(null);
    }
    try {
      const { feed: raw, sourceUrl } = await fetchLiveAdrcPublicationsGrantsFeed();
      const live = normalizeAdrcPublicationsGrantsFeed(raw);
      if (!mounted.current) return;

      let changed = false;
      setFeed((prev) => {
        const manual = !opts?.silent;
        const newer = compareFeedSync(live.meta.lastSync, prev.meta.lastSync) > 0;
        const diff = feedContentKey(live) !== feedContentKey(prev);
        if (manual || newer || diff) {
          changed = true;
          return live;
        }
        return prev;
      });

      if (changed || !opts?.silent) {
        setFeedKey(feedContentKey(live));
        setRefreshGeneration((n) => n + 1);
      }

      if (!opts?.silent) {
        if (changed) {
          setMessage(
            `Feed updated — publications, grants, and charts now match NIH sync (${live.meta.lastSync.slice(0, 10)}) from ${sourceUrl}.`,
          );
        } else {
          setMessage(
            `Already on the latest NIH sync (${live.meta.lastSync.slice(0, 10)}); metrics and charts are up to date.`,
          );
        }
      }
      setLastCheckedAt(new Date().toISOString());
      setStatus("success");
    } catch (err) {
      if (!mounted.current) return;
      setStatus("error");
      if (!opts?.silent) {
        setMessage(
          err instanceof Error ? err.message : "Refresh failed. Try again in a moment.",
        );
      }
    } finally {
      if (mounted.current && !opts?.silent) {
        setStatus((s) => (s === "loading" ? "idle" : s));
      }
    }
  }, []);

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
    lastCheckedAt,
    bundledLastSync: bundled.meta.lastSync,
  };
}