"use client";

import { useMemo, useState } from "react";
import {
  buildReportBlocks,
  meetingTemplateSpotCheck,
  selectAllSectionIds,
} from "@/lib/dashboardReport/buildReportBlocks";
import {
  BLACK_YTD_LABEL,
  PRIOR_RPPR_LABEL,
  REPORT_SECTIONS,
} from "@/lib/dashboardReport/reportCatalog";
import {
  countSelectedParts,
  defaultMonthlySnapshotParts,
  MONTHLY_SNAPSHOT_PARTS,
  type MonthlySnapshotPartId,
  type MonthlySnapshotPartsSelection,
} from "@/lib/dashboardReport/monthlySnapshotParts";
import { REPORT_PRESETS } from "@/lib/dashboardReport/reportPresets";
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

const CORE_SECTION_IDS: ReportSectionId[] = [
  "meeting-template",
  "monthly-snapshot",
];

const DETAIL_SECTION_IDS: ReportSectionId[] = REPORT_SECTIONS.filter(
  (s) => !CORE_SECTION_IDS.includes(s.id),
).map((s) => s.id);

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
    () => new Set(REPORT_PRESETS[0].sectionIds),
  );
  const [monthlyParts, setMonthlyParts] = useState<MonthlySnapshotPartsSelection>(
    () => REPORT_PRESETS[0].monthlyParts,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const spotCheck = useMemo(() => meetingTemplateSpotCheck(), []);

  const toggleSection = (id: ReportSectionId) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleMonthlyPart = (id: MonthlySnapshotPartId) => {
    setMonthlyParts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const applyPreset = (presetId: string) => {
    const preset = REPORT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelected(new Set(preset.sectionIds));
    setMonthlyParts({ ...preset.monthlyParts });
  };

  const renderSectionCard = (sec: (typeof REPORT_SECTIONS)[number]) => (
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
          onChange={() => toggleSection(sec.id)}
        />
        <span>
          <span className="font-medium text-cpbh-navy text-sm">{sec.label}</span>
          <span className="block text-xs text-cpbh-navy/55 mt-1 leading-snug">
            {sec.description}
          </span>
        </span>
      </label>
    </li>
  );

  const handleDownload = async () => {
    if (selected.size === 0) {
      setError("Choose at least one section for the PDF.");
      return;
    }
    if (
      selected.has("monthly-snapshot") &&
      countSelectedParts(monthlyParts) === 0
    ) {
      setError("Monthly doc is checked — pick at least one item under it.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const sectionIds = Array.from(selected);
      if (sectionIds.includes("monthly-snapshot") && !monthlySnapshot?.current) {
        setError("Fill in the monthly snapshot section above, then try again.");
        setBusy(false);
        return;
      }

      const { blocks, meta } = buildReportBlocks({
        timeline,
        sectionIds,
        monthlySnapshot,
        monthlySnapshotParts: monthlyParts,
      });
      if (blocks.length === 0) {
        setError("Nothing to export — check your section choices.");
        setBusy(false);
        return;
      }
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

  const monthlyPartCount = countSelectedParts(monthlyParts);

  return (
    <div className="space-y-8">
      <section className="dashboard-card border-cpbh-purple/25">
        <h2 className="font-display text-xl font-semibold text-cpbh-navy mb-2">
          Quick presets
        </h2>
        <p className="text-sm text-cpbh-navy/65 mb-4 max-w-3xl">
          One-click bundles for the PDF. You can still change individual checkboxes
          below.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {REPORT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className="text-left rounded-lg border border-cpbh-mist px-4 py-3 hover:bg-cpbh-mist/40 transition-colors"
            >
              <span className="font-medium text-cpbh-navy text-sm block">
                {preset.label}
              </span>
              <span className="text-xs text-cpbh-navy/55 mt-1 block leading-snug">
                {preset.description}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="dashboard-card border-cpbh-purple/25">
        <h2 className="font-display text-xl font-semibold text-cpbh-navy mb-2">
          Report timeline
        </h2>
        <p className="text-sm text-cpbh-navy/65 mb-4 max-w-3xl">
          Used for the optional dashboard detail sections (GeneScreen table,
          biomarkers, etc.). The <strong>monthly doc</strong> and{" "}
          <strong>meeting template</strong> use their own comparison rules.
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

      <section className="dashboard-card border-l-4 border-l-cpbh-teal">
        <h2 className="font-display text-xl font-semibold text-cpbh-navy mb-1">
          What goes in the PDF — monthly meeting doc
        </h2>
        <p className="text-sm text-cpbh-navy/60 mb-4">
          Check the master switch, then choose which parts to include. Save your
          month in the form above before downloading.
        </p>

        <label
          className={`flex gap-3 rounded-lg border px-4 py-3 cursor-pointer mb-4 ${
            selected.has("monthly-snapshot")
              ? "border-cpbh-teal bg-cpbh-mist/30"
              : "border-cpbh-mist"
          }`}
        >
          <input
            type="checkbox"
            className="mt-1"
            checked={selected.has("monthly-snapshot")}
            onChange={() => toggleSection("monthly-snapshot")}
          />
          <span>
            <span className="font-medium text-cpbh-navy">
              Include monthly meeting snapshot section
            </span>
            <span className="block text-xs text-cpbh-navy/55 mt-1">
              Adds a titled block to the PDF (sub-items below).
            </span>
          </span>
        </label>

        {selected.has("monthly-snapshot") && (
          <ul className="grid grid-cols-1 gap-2 ml-2 sm:ml-6 border-l-2 border-cpbh-mist pl-4">
            {MONTHLY_SNAPSHOT_PARTS.map((part) => (
              <li key={part.id}>
                <label
                  className={`flex gap-3 rounded-lg border px-3 py-2.5 cursor-pointer ${
                    monthlyParts[part.id]
                      ? "border-cpbh-teal/60 bg-white"
                      : "border-cpbh-mist/80"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={monthlyParts[part.id]}
                    onChange={() => toggleMonthlyPart(part.id)}
                  />
                  <span>
                    <span className="font-medium text-cpbh-navy text-sm">
                      {part.label}
                    </span>
                    <span className="block text-xs text-cpbh-navy/55 mt-0.5 leading-snug">
                      {part.description}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
        {selected.has("monthly-snapshot") && (
          <p className="text-xs text-cpbh-navy/50 mt-3 ml-2 sm:ml-6">
            {monthlyPartCount} of {MONTHLY_SNAPSHOT_PARTS.length} monthly items
            selected for the doc.
          </p>
        )}
      </section>

      <section className="dashboard-card">
        <h2 className="font-display text-xl font-semibold text-cpbh-navy mb-2">
          RPPR &amp; optional dashboard sections
        </h2>
        <p className="text-sm text-cpbh-navy/60 mb-4">
          Add these to the same PDF if needed (mix and match).
        </p>

        <h3 className="text-xs font-semibold uppercase tracking-wide text-cpbh-navy/50 mb-2">
          Board / RPPR
        </h3>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
          {REPORT_SECTIONS.filter((s) => s.id === "meeting-template" || s.id === "publications").map(
            renderSectionCard,
          )}
        </ul>

        <h3 className="text-xs font-semibold uppercase tracking-wide text-cpbh-navy/50 mb-2">
          Extra metrics (black or RPPR timeline)
        </h3>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {REPORT_SECTIONS.filter((s) => DETAIL_SECTION_IDS.includes(s.id)).map(
            renderSectionCard,
          )}
        </ul>

        <div className="flex flex-wrap gap-2 mt-4">
          <button
            type="button"
            onClick={() => {
              setSelected(new Set(selectAllSectionIds()));
              setMonthlyParts(
                Object.fromEntries(
                  MONTHLY_SNAPSHOT_PARTS.map((p) => [p.id, true]),
                ) as MonthlySnapshotPartsSelection,
              );
            }}
            className="text-sm px-3 py-1.5 rounded-lg border border-cpbh-mist hover:bg-cpbh-mist/40 text-cpbh-navy"
          >
            Select every section
          </button>
          <button
            type="button"
            onClick={() => {
              setSelected(new Set<ReportSectionId>(["monthly-snapshot"]));
              setMonthlyParts(defaultMonthlySnapshotParts());
            }}
            className="text-sm px-3 py-1.5 rounded-lg border border-cpbh-mist hover:bg-cpbh-mist/40 text-cpbh-navy"
          >
            Clear to monthly only
          </button>
        </div>
      </section>

      <section className="dashboard-card bg-cpbh-navy text-white">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold">Download PDF</h2>
            <p className="text-sm text-white/80 mt-1 max-w-xl">
              {selected.size} PDF section{selected.size === 1 ? "" : "s"}
              {selected.has("monthly-snapshot")
                ? ` · ${monthlyPartCount} monthly doc item${monthlyPartCount === 1 ? "" : "s"}`
                : ""}
              . Numbers come from dashboard JSON, not screen capture.
            </p>
            {!spotCheck.ok && (
              <p className="text-amber-200 text-xs mt-2">
                Spot-check: {spotCheck.errors.join(" · ")}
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