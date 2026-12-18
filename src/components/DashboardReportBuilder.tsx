"use client";

import { useMemo, useState } from "react";
import {
  buildReportBlocks,
  defaultSectionIds,
  meetingTemplateSpotCheck,
  selectAllSectionIds,
} from "@/lib/dashboardReport/buildReportBlocks";
import {
  BLACK_YTD_LABEL,
  PRIOR_RPPR_LABEL,
  REPORT_SECTIONS,
} from "@/lib/dashboardReport/reportCatalog";
import { downloadDashboardReportPdf } from "@/lib/dashboardReport/generateReportPdf";
import type {
  ReportSectionId,
  ReportTimeline,
} from "@/lib/dashboardReport/types";
import type { MonthlySnapshot } from "@/lib/monthlySnapshot/types";

const TIMELINE_OPTIONS: { id: ReportTimeline; label: string; hint: string }[] = [
  {
    id: "blackYtd",
    label: "Black YTD (dashboard lock)",
    hint: BLACK_YTD_LABEL,
  },
  {
    id: "priorRppr",
    label: "Older · last RPPR extract",
    hint: PRIOR_RPPR_LABEL,
  },
  {
    id: "both",
    label: "Both (detail = black; meeting template always compares)",
    hint: "Section tables use black YTD. Meeting template includes RPPR comparison column.",
  },
];

interface DashboardReportBuilderProps {
  monthlySnapshot?: {
    current: MonthlySnapshot;
    prior: MonthlySnapshot | null;
  };
}

export default function DashboardReportBuilder({
  monthlySnapshot,
}: DashboardReportBuilderProps) {
  const [timeline, setTimeline] = useState<ReportTimeline>("blackYtd");
  const [selected, setSelected] = useState<Set<ReportSectionId>>(
    () => new Set(defaultSectionIds()),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const spotCheck = useMemo(() => meetingTemplateSpotCheck(), []);

  const toggle = (id: ReportSectionId) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => setSelected(new Set(selectAllSectionIds()));
  const selectMeetingOnly = () => setSelected(new Set(defaultSectionIds()));

  const handleDownload = async () => {
    if (selected.size === 0) {
      setError("Choose at least one section.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const sectionIds = Array.from(selected);
      if (
        sectionIds.includes("monthly-snapshot") &&
        !monthlySnapshot?.current
      ) {
        setError("Monthly snapshot: set month and fields above, then try again.");
        setBusy(false);
        return;
      }

      const { blocks, meta } = buildReportBlocks({
        timeline,
        sectionIds,
        monthlySnapshot,
      });
      const timelineLabel =
        TIMELINE_OPTIONS.find((t) => t.id === timeline)?.hint ?? timeline;
      const slug = timeline === "priorRppr" ? "prior-rppr" : "black-ytd";
      const sectionSlug =
        sectionIds.length === REPORT_SECTIONS.length
          ? "full"
          : sectionIds.join("-").slice(0, 40);
      await downloadDashboardReportPdf({
        blocks,
        meta,
        timelineLabel,
        filename: `USC_ADRC_Dashboard_Report_${slug}_${sectionSlug}_${meta.generatedAt}.pdf`,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "PDF export failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="dashboard-card border-cpbh-purple/25">
        <h2 className="font-display text-xl font-semibold text-cpbh-navy mb-2">
          Report timeline
        </h2>
        <p className="text-sm text-cpbh-navy/65 mb-4 max-w-3xl">
          Pick which time basis fills the detail sections. The{" "}
          <strong>meeting template</strong> always compares black YTD metrics to
          the last RPPR extract for GeneScreen, active participants, autopsies,
          scans, and new publications.
        </p>
        <div className="space-y-3">
          {TIMELINE_OPTIONS.map((opt) => (
            <label
              key={opt.id}
              className={`flex gap-3 items-start rounded-lg border px-4 py-3 cursor-pointer transition-colors ${
                timeline === opt.id
                  ? "border-cpbh-navy bg-cpbh-mist/50"
                  : "border-cpbh-mist hover:bg-cpbh-mist/30"
              }`}
            >
              <input
                type="radio"
                name="report-timeline"
                className="mt-1"
                checked={timeline === opt.id}
                onChange={() => setTimeline(opt.id)}
              />
              <span>
                <span className="font-medium text-cpbh-navy">{opt.label}</span>
                <span className="block text-xs text-cpbh-navy/55 mt-0.5">
                  {opt.hint}
                </span>
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="dashboard-card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-cpbh-navy">
              Sections to include
            </h2>
            <p className="text-sm text-cpbh-navy/60 mt-1">
              Mix and match — or select all for one combined PDF.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={selectAll}
              className="text-sm px-3 py-1.5 rounded-lg border border-cpbh-mist hover:bg-cpbh-mist/40 text-cpbh-navy"
            >
              Select all
            </button>
            <button
              type="button"
              onClick={selectMeetingOnly}
              className="text-sm px-3 py-1.5 rounded-lg border border-cpbh-mist hover:bg-cpbh-mist/40 text-cpbh-navy"
            >
              Meeting template only
            </button>
          </div>
        </div>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {REPORT_SECTIONS.map((sec) => (
            <li key={sec.id}>
              <label
                className={`flex gap-3 h-full rounded-lg border px-4 py-3 cursor-pointer ${
                  selected.has(sec.id)
                    ? "border-cpbh-teal bg-cpbh-mist/30"
                    : "border-cpbh-mist"
                }`}
              >
                <input
                  type="checkbox"
                  className="mt-1 shrink-0"
                  checked={selected.has(sec.id)}
                  onChange={() => toggle(sec.id)}
                />
                <span>
                  <span className="font-medium text-cpbh-navy text-sm">
                    {sec.label}
                  </span>
                  <span className="block text-xs text-cpbh-navy/55 mt-1 leading-snug">
                    {sec.description}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="dashboard-card bg-cpbh-navy text-white">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold">Download PDF</h2>
            <p className="text-sm text-white/80 mt-1 max-w-xl">
              Values are pulled from dashboard JSON sources (same as Metrics
              page). {selected.size} section{selected.size === 1 ? "" : "s"}{" "}
              selected.
            </p>
            {!spotCheck.ok && (
              <p className="text-amber-200 text-xs mt-2">
                Spot-check warning: {spotCheck.errors.join(" · ")}
              </p>
            )}
            {error && (
              <p className="text-red-200 text-sm mt-2" role="alert">
                {error}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={busy || selected.size === 0}
            onClick={() => void handleDownload()}
            className="shrink-0 rounded-lg bg-white text-cpbh-navy font-semibold px-6 py-3 text-sm hover:bg-cpbh-mist disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {busy ? "Building PDF…" : "Download PDF"}
          </button>
        </div>
      </section>
    </div>
  );
}