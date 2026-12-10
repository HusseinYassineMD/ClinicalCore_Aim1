"use client";

import {
  feedDefaultWindow,
  formatReportingWindowLabel,
  isValidReportingWindow,
  loadStoredReportingWindow,
  presetReportingWindow,
  saveReportingWindow,
  type AdrcReportingWindow,
  type ReportingWindowPresetId,
  windowsEqual,
} from "@/lib/adrcReportingWindow";
import { formatScopeDate } from "@/lib/formatScopeDate";
import { useCallback, useEffect, useId, useState } from "react";

type MetaWindow = { windowStart: string; windowEnd: string };

export function useAdrcReportingWindow(meta: MetaWindow) {
  const feedDefault = feedDefaultWindow(meta);
  const [reportingWindow, setReportingWindow] = useState<AdrcReportingWindow>(
    () => loadStoredReportingWindow() ?? feedDefault,
  );
  const [preset, setPreset] = useState<ReportingWindowPresetId>(() => {
    const stored = loadStoredReportingWindow();
    if (!stored) return "feedDefault";
    if (windowsEqual(stored, feedDefault)) return "feedDefault";
    return "custom";
  });
  const [draftStart, setDraftStart] = useState(reportingWindow.start);
  const [draftEnd, setDraftEnd] = useState(reportingWindow.end);

  useEffect(() => {
    setDraftStart(reportingWindow.start);
    setDraftEnd(reportingWindow.end);
  }, [reportingWindow.start, reportingWindow.end]);

  useEffect(() => {
    saveReportingWindow(reportingWindow);
  }, [reportingWindow]);

  const applyWindow = useCallback((next: AdrcReportingWindow, nextPreset: ReportingWindowPresetId) => {
    if (!isValidReportingWindow(next)) return;
    setReportingWindow(next);
    setPreset(nextPreset);
  }, []);

  const onPresetChange = useCallback(
    (id: ReportingWindowPresetId): boolean => {
      if (id === "custom") {
        setPreset("custom");
        return false;
      }
      applyWindow(presetReportingWindow(id, meta), id);
      return true;
    },
    [applyWindow, meta],
  );

  const onApplyCustom = useCallback((): boolean => {
    const next = { start: draftStart.slice(0, 10), end: draftEnd.slice(0, 10) };
    if (!isValidReportingWindow(next)) return false;
    applyWindow(next, "custom");
    return true;
  }, [applyWindow, draftStart, draftEnd]);

  const resetToFeedDefault = useCallback(() => {
    const next = feedDefaultWindow(meta);
    applyWindow(next, "feedDefault");
  }, [applyWindow, meta]);

  const rangeLabel = formatReportingWindowLabel(reportingWindow);
  const isFeedDefault = windowsEqual(reportingWindow, feedDefault);

  return {
    reportingWindow,
    rangeLabel,
    preset,
    draftStart,
    draftEnd,
    setDraftStart,
    setDraftEnd,
    onPresetChange,
    onApplyCustom,
    resetToFeedDefault,
    isFeedDefault,
    feedDefault,
  };
}

export default function AdrcReportingWindowControls({
  rangeLabel,
  preset,
  draftStart,
  draftEnd,
  setDraftStart,
  setDraftEnd,
  onPresetChange,
  onApplyCustom,
  resetToFeedDefault,
  isFeedDefault,
  feedDefault,
  onRangeCommitted,
  refreshBusy,
}: {
  rangeLabel: string;
  preset: ReportingWindowPresetId;
  draftStart: string;
  draftEnd: string;
  setDraftStart: (v: string) => void;
  setDraftEnd: (v: string) => void;
  onPresetChange: (id: ReportingWindowPresetId) => boolean;
  onApplyCustom: () => boolean;
  resetToFeedDefault: () => void;
  isFeedDefault: boolean;
  feedDefault: AdrcReportingWindow;
  /** Runs full NIH refresh after the range is saved (same as Refresh live feed). */
  onRangeCommitted: () => void;
  refreshBusy: boolean;
}) {
  const startId = useId();
  const endId = useId();
  const presetId = useId();
  const customValid = isValidReportingWindow({
    start: draftStart.slice(0, 10),
    end: draftEnd.slice(0, 10),
  });

  return (
    <div className="mx-auto mt-4 w-full max-w-3xl rounded-xl border border-cpbh-mist bg-white/80 px-4 py-3 text-left shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-cpbh-navy/55">
        Reporting date range
      </p>
      <p className="mt-1 text-sm text-cpbh-navy/75">
        Counts, filters, and “new in range” badges use{" "}
        <strong className="font-medium text-cpbh-navy">{rangeLabel}</strong>
        {isFeedDefault ? (
          <span className="text-cpbh-navy/50"> (daily sync default)</span>
        ) : null}
        .
      </p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div className="min-w-[10rem] flex-1">
          <label
            htmlFor={presetId}
            className="block text-[11px] font-medium text-cpbh-navy/55 mb-1"
          >
            Quick preset
          </label>
          <select
            id={presetId}
            value={preset}
            disabled={refreshBusy}
            onChange={(e) => {
              const id = e.target.value as ReportingWindowPresetId;
              if (onPresetChange(id)) onRangeCommitted();
            }}
            className="w-full rounded-lg border border-cpbh-mist bg-white px-3 py-2 text-sm text-cpbh-navy disabled:opacity-60"
          >
            <option value="feedDefault">
              Sync default ({formatScopeDate(feedDefault.start)} –{" "}
              {formatScopeDate(feedDefault.end)})
            </option>
            <option value="previousMonth">Previous calendar month</option>
            <option value="calendarYtd">Calendar year to date</option>
            <option value="last90">Last 90 days</option>
            <option value="custom">Custom range…</option>
          </select>
        </div>
        <div>
          <label
            htmlFor={startId}
            className="block text-[11px] font-medium text-cpbh-navy/55 mb-1"
          >
            Start
          </label>
          <input
            id={startId}
            type="date"
            value={draftStart}
            disabled={refreshBusy}
            onChange={(e) => {
              setDraftStart(e.target.value);
              onPresetChange("custom");
            }}
            className="rounded-lg border border-cpbh-mist px-3 py-2 text-sm text-cpbh-navy disabled:opacity-60"
          />
        </div>
        <div>
          <label
            htmlFor={endId}
            className="block text-[11px] font-medium text-cpbh-navy/55 mb-1"
          >
            End
          </label>
          <input
            id={endId}
            type="date"
            value={draftEnd}
            disabled={refreshBusy}
            onChange={(e) => {
              setDraftEnd(e.target.value);
              onPresetChange("custom");
            }}
            className="rounded-lg border border-cpbh-mist px-3 py-2 text-sm text-cpbh-navy disabled:opacity-60"
          />
        </div>
        <button
          type="button"
          disabled={!customValid || refreshBusy}
          onClick={() => {
            if (onApplyCustom()) onRangeCommitted();
          }}
          className="rounded-lg bg-cpbh-teal px-5 py-2.5 text-sm font-semibold text-white shadow-sm disabled:opacity-50 hover:bg-cpbh-teal/90"
        >
          {refreshBusy ? "Updating…" : "Update dates & refresh"}
        </button>
        {!isFeedDefault ? (
          <button
            type="button"
            disabled={refreshBusy}
            onClick={() => {
              resetToFeedDefault();
              onRangeCommitted();
            }}
            className="rounded-lg border border-cpbh-mist px-3 py-2 text-sm font-medium text-cpbh-purple hover:border-cpbh-purple/40 disabled:opacity-60"
          >
            Reset dates & refresh
          </button>
        ) : null}
      </div>
      <p className="mt-2 text-[11px] text-cpbh-navy/45 leading-snug">
        One step: choosing dates (or a preset) saves your range and immediately
        reloads from NIH—same as Refresh. Publications use PubMed date; grants use
        project start date.
      </p>
    </div>
  );
}