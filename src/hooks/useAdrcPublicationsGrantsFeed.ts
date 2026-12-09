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

type RefreshOptions = {
  /** Fetch newest server JSON only; no spinner or live NIH query. */
  silent?: boolean;
  /** Live NIH query on open (shows progress); default on dashboard load. */
  auto?: boolean;
  /** Team refresh button — full live NIH sync with explicit status messages. */
  manual?: boolean;
};

export type AdrcFeedRefreshMode = "auto" | "manual" | null;

const AUTO_LIVE_ON_MOUNT =
  process.env.NEXT_PUBLIC_ADRC_AUTO_LIVE_REFRESH !== "false";

/** One live NIH run per full page load (React Strict Mode safe). */
let liveNihRunForPageLoad = false;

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
  const [refreshMode, setRefreshMode] = useState<AdrcFeedRefreshMode>(null);
  const mounted = useRef(true);
  const refreshInFlight = useRef(false);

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
    async (opts?: RefreshOptions) => {
      const silent = opts?.silent ?? false;
      const auto = !silent && (opts?.auto ?? false);
      const manual = !silent && !auto && (opts?.manual ?? !opts?.silent);
      const runLiveNih = manual || auto;

      if (silent) {
        /* background server JSON only */
      } else if (refreshInFlight.current) {
        return;
      }

      if (runLiveNih) {
        refreshInFlight.current = true;
        setRefreshMode(auto ? "auto" : "manual");
        setStatus("loading");
        setMessage(
          auto
            ? "Automatic NIH check — querying PubMed + RePORTER live (metrics and charts update when finished)…"
            : "Manual refresh — querying PubMed + RePORTER live now; all metrics and charts will update when finished.",
        );
        setProgress(null);
        if (manual) void triggerAdrcPubsGrantsGithubSync();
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
        if (runLiveNih) {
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
        const changed = commitFeed(live, runLiveNih);

        if (runLiveNih) {
          setProgress(null);
          if (auto) {
            setMessage(
              changed
                ? `Automatic NIH check complete — metrics, lists, and charts refreshed (${live.meta.totalPublicationsInFeed} publications · ${live.meta.totalGrantsInFeed} grants).`
                : "Automatic NIH check complete — counts already match NIH live.",
            );
          } else if (changed) {
            setMessage(
              `Refresh complete — metrics, lists, and charts updated (${live.meta.totalPublicationsInFeed} publications · ${live.meta.totalGrantsInFeed} grants). ${live.meta.apis}`,
            );
          } else {
            setMessage(
              "Refresh complete — NIH live matches what is on screen; metrics and charts re-checked.",
            );
          }
        }
        setLastCheckedAt(new Date().toISOString());
        setStatus("success");
      } catch (err) {
        if (!mounted.current) return;
        if (
          runLiveNih &&
          (await persistedFallback(
            err,
            commitFeed,
            setMessage,
            setProgress,
            auto,
          ))
        ) {
          setLastCheckedAt(new Date().toISOString());
          setStatus("success");
          return;
        }
        setStatus("error");
        if (runLiveNih) {
          setProgress(null);
          setMessage(
            err instanceof Error ? err.message : "Refresh failed. Try again in a moment.",
          );
        }
      } finally {
        if (runLiveNih) refreshInFlight.current = false;
        if (mounted.current && runLiveNih) {
          setRefreshMode(null);
          setStatus((s) => (s === "loading" ? "idle" : s));
        }
      }
    },
    [commitFeed],
  );

  const refreshFromButton = useCallback(() => refresh({ manual: true }), [refresh]);

  useEffect(() => {
    void (async () => {
      await refresh({ silent: true });
      if (!AUTO_LIVE_ON_MOUNT || liveNihRunForPageLoad) return;
      liveNihRunForPageLoad = true;
      await refresh({ auto: true });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once on mount
  }, []);

  return {
    feed,
    feedKey,
    refreshGeneration,
    refresh,
    refreshFromButton,
    refreshStatus: status,
    refreshMode,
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
  auto = false,
): Promise<boolean> {
  try {
    const r = await fetchLiveAdrcPublicationsGrantsFeed();
    const live = normalizeAdrcPublicationsGrantsFeed(r.feed);
    commitFeed(live, true);
    setProgress(null);
    const prefix = auto
      ? "Live NIH query unavailable on load;"
      : "Live NIH query unavailable;";
    setMessage(
      `${prefix} loaded latest server sync (${live.meta.lastSync.slice(0, 10)}). ${err instanceof Error ? err.message : ""}`.trim(),
    );
    return true;
  } catch {
    return false;
  }
}