"use client";

import { useEffect, useRef } from "react";
import MetricCard from "@/components/MetricCard";

const JAMES_METRIC_PLACEHOLDERS = [
  "Metric 1 (from James — TBD)",
  "Metric 2 (from James — TBD)",
  "Metric 3 (from James — TBD)",
  "Metric 4 (from James — TBD)",
  "Metric 5 (from James — TBD)",
] as const;

const MILESTONE_ROWS = [
  { step: "Draw blood", count: "TBD" },
  { step: "Drop off", count: "TBD" },
  { step: "Analyze", count: "TBD" },
  { step: "Communicate results", count: "TBD" },
] as const;

const REFRESH_CADENCE_ROWS = [
  { item: "USC SCAN refresh", cadence: "Monthly", lastRun: "TBD" },
  { item: "CLARITi refresh", cadence: "Monthly", lastRun: "TBD" },
  { item: "Images into IDA (UDS packet timing)", cadence: "Ongoing", lastRun: "TBD" },
  { item: "Other participant data", cadence: "Quarterly", lastRun: "TBD" },
] as const;

const ANCHOR_ID = "january-board-adrc-tracking";

export default function AdrcJanuaryBoardTrackingBlock() {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const openFromHash = () => {
      const el = detailsRef.current;
      if (!el) return;
      if (window.location.hash === `#${ANCHOR_ID}`) {
        el.open = true;
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, []);

  return (
    <details
      ref={detailsRef}
      id={ANCHOR_ID}
      className="dashboard-card group border border-cpbh-purple/20 bg-gradient-to-b from-cpbh-mist/20 to-white p-6 md:p-8 scroll-mt-32 open:pb-8"
      data-deck-slide="january-board-adrc-tracking"
      data-deck-caption="January board · ADRC tracking placeholders"
    >
      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <div className="flex items-start justify-between gap-4 text-left">
          <div className="text-center max-w-3xl mx-auto flex-1 space-y-1">
            <h3 className="font-display text-2xl md:text-3xl font-semibold text-cpbh-navy">
              January board · ADRC tracking
            </h3>
            <p className="text-xs text-cpbh-navy/50">
              (based on adrc tracking db meeting 10 dec)
            </p>
            <p className="text-sm text-cpbh-navy/65 leading-relaxed hidden group-open:block">
              Placeholder tiles and tables for the January presentation — values
              marked <span className="font-medium">TBD</span> or interim EAC notes
              will be replaced when James&apos;s next packet and workflow data are
              loaded.
            </p>
            <p className="text-sm text-cpbh-navy/55 group-open:hidden">
              Tap to expand NCRAD coverage, milestones, batching cadence, and James
              metric placeholders.
            </p>
          </div>
          <span
            className="shrink-0 mt-1 flex flex-col items-end gap-1 text-cpbh-navy/45 text-xs font-medium"
            aria-hidden
          >
            <span className="text-lg leading-none transition-transform duration-200 group-open:rotate-180">
              ▾
            </span>
            <span className="group-open:hidden">Expand</span>
            <span className="hidden group-open:inline">Collapse</span>
          </span>
        </div>
      </summary>

      <div className="mt-8 pt-8 border-t border-cpbh-purple/15 space-y-8">
        <p className="text-sm text-cpbh-navy/65 leading-relaxed text-center max-w-3xl mx-auto md:hidden">
          Placeholder tiles and tables for the January presentation — values marked{" "}
          <span className="font-medium">TBD</span> or interim EAC notes will be replaced
          when James&apos;s next packet and workflow data are loaded.
        </p>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wide text-cpbh-navy/55 mb-3 text-center">
            NCRAD cumulative coverage
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <MetricCard
              label="Participants with returned NCRAD results"
              value="601"
              sublabel="Interim EAC snapshot · through Dec 1 · was 583"
              accent="teal"
              provenance="unknown"
            />
            <MetricCard
              label="% active cohort with results"
              value="53.4%"
              sublabel="Excludes minimal-contact participants · Dec 1"
              accent="purple"
              provenance="unknown"
            />
            <MetricCard
              label="Median days · collection → result"
              value="TBD"
              sublabel="Turnaround timeframe · fill from integrated biomarkers"
              accent="navy"
              provenance="unknown"
            />
            <MetricCard
              label="% results returned (goal metric)"
              value="TBD"
              sublabel="Track increase per clinical workflow goal"
              accent="teal"
              provenance="unknown"
            />
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wide text-cpbh-navy/55 mb-3 text-center">
            Blood draw milestones (counts)
          </h4>
          <div className="overflow-x-auto rounded-lg border border-cpbh-mist">
            <table className="min-w-full text-sm">
              <thead className="bg-cpbh-mist/40 text-cpbh-navy/70">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold">Milestone</th>
                  <th className="px-4 py-2 text-left font-semibold">Count / status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cpbh-mist">
                {MILESTONE_ROWS.map((row) => (
                  <tr key={row.step}>
                    <td className="px-4 py-2 text-cpbh-navy">{row.step}</td>
                    <td className="px-4 py-2 font-medium text-cpbh-purple">{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wide text-cpbh-navy/55 mb-3 text-center">
            Data batching cadence
          </h4>
          <div className="overflow-x-auto rounded-lg border border-cpbh-mist">
            <table className="min-w-full text-sm">
              <thead className="bg-cpbh-mist/40 text-cpbh-navy/70">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold">Feed</th>
                  <th className="px-4 py-2 text-left font-semibold">Cadence</th>
                  <th className="px-4 py-2 text-left font-semibold">Last refresh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cpbh-mist">
                {REFRESH_CADENCE_ROWS.map((row) => (
                  <tr key={row.item}>
                    <td className="px-4 py-2 text-cpbh-navy">{row.item}</td>
                    <td className="px-4 py-2 text-cpbh-navy/75">{row.cadence}</td>
                    <td className="px-4 py-2 font-medium text-cpbh-purple">{row.lastRun}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wide text-cpbh-navy/55 mb-3 text-center">
            Open tally · key metrics (James)
          </h4>
          <div className="overflow-x-auto rounded-lg border border-cpbh-mist">
            <table className="min-w-full text-sm">
              <thead className="bg-cpbh-mist/40 text-cpbh-navy/70">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold">Metric</th>
                  <th className="px-4 py-2 text-left font-semibold">Value</th>
                  <th className="px-4 py-2 text-left font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cpbh-mist">
                {JAMES_METRIC_PLACEHOLDERS.map((name) => (
                  <tr key={name}>
                    <td className="px-4 py-2 text-cpbh-navy">{name}</td>
                    <td className="px-4 py-2 font-medium text-cpbh-purple">TBD</td>
                    <td className="px-4 py-2 text-cpbh-navy/55">Awaiting list from James</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <p className="text-center text-xs text-cpbh-navy/45 max-w-2xl mx-auto">
          Dashboard share planned for January · login unchanged · pubs/grants date range
          and refresh already live for Tiffany&apos;s team.
        </p>
      </div>
    </details>
  );
}