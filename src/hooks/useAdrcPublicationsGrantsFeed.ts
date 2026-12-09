"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import bundledFeed from "@/data/adrcPublicationsGrants.json";
import type { AdrcPublicationsGrantsFeed } from "@/lib/adrcPublicationsGrantsTypes";
import {
  compareFeedSync,
  fetchLiveAdrcPublicationsGrantsFeed,
} from "@/lib/fetchLiveAdrcPublicationsGrantsFeed";

type RefreshStatus = "idle" | "loading" | "success" | "error";

const bundled = bundledFeed as AdrcPublicationsGrantsFeed;

export function useAdrcPublicationsGrantsFeed() {
  const [feed, setFeed] = useState<AdrcPublicationsGrantsFeed>(bundled);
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
      const { feed: live, sourceUrl } = await fetchLiveAdrcPublicationsGrantsFeed();
      if (!mounted.current) return;
      let adopted = false;
      setFeed((prev) => {
        if (compareFeedSync(live.meta.lastSync, prev.meta.lastSync) > 0) {
          adopted = true;
          return live;
        }
        return prev;
      });
      if (!opts?.silent) {
        if (adopted) {
          setMessage(
            `Updated from NIH sync (${live.meta.lastSync.slice(0, 10)}) via ${sourceUrl}.`,
          );
        } else {
          setMessage(`Already on the latest NIH sync (${live.meta.lastSync.slice(0, 10)}).`);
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
    refresh,
    refreshStatus: status,
    refreshMessage: message,
    lastCheckedAt,
    bundledLastSync: bundled.meta.lastSync,
  };
}