"use client";

import Link from "next/link";
import { DASHBOARD_LAST_PUBLISHED, DASHBOARD_UI_STAMP } from "@/data/dashboardBuildStamp";
import { getRpprExecSummary } from "@/lib/rpprExecSummary";

function changeTone(change: string): string {
  if (change === "—" || change === "0") return "text-cpbh-navy/70";
  if (change.startsWith("+")) return "text-emerald-700 font-semibold";
  if (change.startsWith("-")) return "text-amber-800 font-semibold";
  return "text-cpbh-navy";
}

export default function ExecMeetingSummary() {
  const summary = getRpprExecSummary();
  const meetingDate = new Date(summary.meeting.dateIso + "T12:00:00").toLocaleDateString(
    "en-US",
    { weekday: "long", month: "long", day: "numeric", year: "numeric" },
  );

  return (
    <div className="space-y-8 print:space-y-6">
      <section className="dashboard-card border-l-4 border-l-cpbh-navy print:border print:shadow-none">
        <p className="text-xs font-semibold uppercase tracking-wide text-cpbh-navy/50 mb-2">
          Shared readout · build {DASHBOARD_UI_STAMP}
        </p>
        <h1 className="font-display text-2xl md:text-3xl font-semibold text-cpbh-navy mb-2">
          Executive summary — {summary.meeting.title}
        </h1>
        <p className="text-lg text-cpbh-teal font-medium">{meetingDate}</p>
        <p className="mt-3 text-sm text-cpbh-navy/75 max-w-3xl leading-relaxed">
          {summary.meeting.headline} Numbers below are the same RPPR headline metrics
          used in the Dec 2026 crosscheck — not separate core narrative sections.
        </p>
        <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg bg-cpbh-mist/50 px-3 py-2">
            <dt className="text-cpbh-navy/55 text-xs uppercase tracking-wide">
              Current (dashboard)
            </dt>
            <dd className="font-medium text-cpbh-navy">{summary.currentPeriodLabel}</dd>
          </div>
          <div className="rounded-lg bg-cpbh-mist/50 px-3 py-2">
            <dt className="text-cpbh-navy/55 text-xs uppercase tracking-wide">
              Prior reference
            </dt>
            <dd className="font-medium text-cpbh-navy">{summary.priorPeriodLabel}</dd>
          </div>
        </dl>
        <p className="text-xs text-cpbh-navy/50 mt-3">
          Data as published {DASHBOARD_LAST_PUBLISHED}. Source bundle:{" "}
          {summary.preparedNote}.
        </p>
        <div className="flex flex-wrap gap-2 mt-4 print:hidden">
          <Link
            href="/reports"
            className="rounded-lg bg-cpbh-navy text-white text-sm font-medium px-4 py-2 hover:bg-cpbh-navy/90"
          >
            Download PDF (RPPR preset)
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg border border-cpbh-mist text-sm font-medium px-4 py-2 text-cpbh-navy hover:bg-cpbh-mist/40"
          >
            Print this page
          </button>
          <Link
            href="/"
            className="rounded-lg border border-cpbh-mist text-sm px-4 py-2 text-cpbh-navy/70 hover:bg-cpbh-mist/40"
          >
            Full metrics dashboard
          </Link>
        </div>
      </section>

      {summary.pillars.map((pillar) => (
        <section
          key={pillar.id}
          className="dashboard-card print:break-inside-avoid print:shadow-none"
        >
          <h2 className="font-display text-lg font-semibold text-cpbh-navy">
            {pillar.title}
          </h2>
          <p className="text-sm text-cpbh-navy/60 mb-4">{pillar.blurb}</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b-2 border-cpbh-navy/15 text-left text-xs uppercase tracking-wide text-cpbh-navy/55">
                  <th className="py-2 pr-4 font-semibold min-w-[12rem]">Metric</th>
                  <th className="py-2 px-3 font-semibold text-right whitespace-nowrap">
                    Now
                  </th>
                  <th className="py-2 px-3 font-semibold text-right whitespace-nowrap">
                    Prior RPPR
                  </th>
                  <th className="py-2 pl-3 font-semibold text-right whitespace-nowrap">
                    Δ
                  </th>
                </tr>
              </thead>
              <tbody>
                {pillar.rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-cpbh-mist/80 align-top"
                  >
                    <td className="py-3 pr-4 text-cpbh-navy">
                      {row.label}
                      {row.note && (
                        <span className="block text-xs text-cpbh-navy/50 mt-1 font-normal leading-snug">
                          {row.note}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold tabular-nums metric-value-ytd">
                      {row.current}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-cpbh-navy/75">
                      {row.prior}
                    </td>
                    <td
                      className={`py-3 pl-3 text-right tabular-nums ${changeTone(row.change)}`}
                    >
                      {row.change}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      {summary.publicationCount > 0 && (
        <section className="dashboard-card print:break-inside-avoid">
          <h2 className="font-display text-lg font-semibold text-cpbh-navy mb-2">
            New publications ({summary.publicationCount})
          </h2>
          <ul className="space-y-3 text-sm">
            {summary.publications.map((p, i) => (
              <li key={i} className="border-l-2 border-cpbh-teal/40 pl-3">
                <p className="font-medium text-cpbh-navy leading-snug">{p.title}</p>
                <p className="text-cpbh-navy/60 text-xs mt-0.5">
                  {p.journal} · {p.pubDate}
                </p>
                <p className="text-cpbh-navy/50 text-xs mt-0.5">{p.authors}</p>
              </li>
            ))}
          </ul>
          {summary.publicationCount > summary.publications.length && (
            <p className="text-xs text-cpbh-navy/55 mt-3">
              Showing {summary.publications.length} of {summary.publicationCount}{" "}
              — full list on the Metrics tab or PDF export.
            </p>
          )}
        </section>
      )}

      <p className="text-xs text-cpbh-navy/50 max-w-3xl leading-relaxed print:text-[10px]">
        {summary.footnote}
      </p>
    </div>
  );
}