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
    (id: ReportingWindowPresetId) => {
      if (id === "custom") {
        setPreset("custom");
        return;
      }
      applyWindow(presetReportingWindow(id, meta), id);
    },
    [applyWindow, meta],
  );

  const onApplyCustom = useCallback(() => {
    const next = { start: draftStart.slice(0, 10), end: draftEnd.slice(0, 10) };
    if (!isValidReportingWindow(next)) return;
    applyWindow(next, "custom");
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
}: {
  rangeLabel: string;
  preset: ReportingWindowPresetId;
  draftStart: string;
  draftEnd: string;
  setDraftStart: (v: string) => void;
  setDraftEnd: (v: string) => void;
  onPresetChange: (id: ReportingWindowPresetId) => void;
  onApplyCustom: () => void;
  resetToFeedDefault: () => void;
  isFeedDefault: boolean;
  feedDefault: AdrcReportingWindow;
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
            onChange={(e) =>
              onPresetChange(e.target.value as ReportingWindowPresetId)
            }
            className="w-full rounded-lg border border-cpbh-mist bg-white px-3 py-2 text-sm text-cpbh-navy"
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
            onChange={(e) => {
              setDraftStart(e.target.value);
              onPresetChange("custom");
            }}
            className="rounded-lg border border-cpbh-mist px-3 py-2 text-sm text-cpbh-navy"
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
            onChange={(e) => {
              setDraftEnd(e.target.value);
              onPresetChange("custom");
            }}
            className="rounded-lg border border-cpbh-mist px-3 py-2 text-sm text-cpbh-navy"
          />
        </div>
        <button
          type="button"
          disabled={!customValid}
          onClick={onApplyCustom}
          className="rounded-lg bg-cpbh-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 hover:bg-cpbh-navy/90"
        >
          Apply range
        </button>
        {!isFeedDefault ? (
          <button
            type="button"
            onClick={resetToFeedDefault}
            className="rounded-lg border border-cpbh-mist px-3 py-2 text-sm font-medium text-cpbh-purple hover:border-cpbh-purple/40"
          >
            Reset to sync default
          </button>
        ) : null}
      </div>
      <p className="mt-2 text-[11px] text-cpbh-navy/45 leading-snug">
        Publications: PubMed date in range. Grants: project start date in range.
        Your choice is saved in this browser.
      </p>
    </div>
  );
}