"use client";

import { useState } from "react";
import adrcFeed from "@/data/adrcPublicationsGrants.json";
import SectionScopeBracket from "@/components/SectionScopeBracket";
import { formatScopeDate } from "@/lib/formatScopeDate";

type Publication = (typeof adrcFeed.publications)[number];
type Grant = (typeof adrcFeed.grants)[number];
type PubListMode = "all" | "newMonth";
type GrantListMode = "all" | "newMonth";

function NewBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-2 inline-flex rounded-full bg-cpbh-teal/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cpbh-teal">
      New this month
    </span>
  );
}

function SummaryCard({
  label,
  value,
  active,
  onClick,
  disabled,
  hint,
}: {
  label: string;
  value: number;
  active?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  hint?: string;
}) {
  const interactive = Boolean(onClick) && !disabled;
  const className = [
    "dashboard-card px-4 py-2 text-left transition-colors",
    interactive ? "cursor-pointer hover:border-cpbh-purple/40" : "",
    active
      ? "ring-2 ring-cpbh-purple/35 border-cpbh-purple/30 bg-cpbh-mist/40"
      : "",
    disabled ? "opacity-70" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const body = (
    <>
      <span className="text-cpbh-navy/55">{label}</span>
      <p
        className={`text-xl font-semibold tabular-nums ${
          active ? "text-cpbh-purple" : "metric-value-ytd"
        }`}
      >
        {value}
      </p>
      {hint ? (
        <p className="text-[10px] text-cpbh-navy/45 mt-1 leading-snug">{hint}</p>
      ) : null}
    </>
  );

  if (!interactive) {
    return <div className={className}>{body}</div>;
  }
  return (
    <button type="button" onClick={onClick} className={className}>
      {body}
    </button>
  );
}

export default function AdrcPublicationsGrantsBlock() {
  const { meta, publications, grants } = adrcFeed;
  const pubsThisMonth = publications.filter((p) => p.isNewThisMonth);
  const grantsThisMonth = grants.filter((g) => g.isNewThisMonth);

  const [pubListMode, setPubListMode] = useState<PubListMode>("all");
  const [grantListMode, setGrantListMode] = useState<GrantListMode>("all");

  const pubRows =
    pubListMode === "newMonth" ? pubsThisMonth : publications;
  const grantRows =
    grantListMode === "newMonth" ? grantsThisMonth : grants;

  return (
    <section className="space-y-8">
      <div className="text-center">
        <h2 className="font-display text-3xl md:text-4xl font-semibold text-cpbh-navy">
          <span className="block">ADRC publications &amp; grants</span>
          <SectionScopeBracket
            sectionId="adrc-impact"
            className="block mt-2 max-w-3xl mx-auto"
          />
        </h2>
        <p className="text-cpbh-navy/60 text-sm mt-1 max-w-3xl mx-auto leading-relaxed">
          Monthly pull for all names in the ADRC roster (PubMed + NIH RePORTER), filtered
          with RPPR keyword themes. Reporting month{" "}
          <strong className="font-medium text-cpbh-navy/80">
            {meta.reportingMonthLabel}
          </strong>
          . Last sync {formatScopeDate(meta.lastSync.slice(0, 10))}.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-3 text-sm">
          <SummaryCard
            label="New publications · month"
            value={meta.newPublicationsThisMonth}
            active={pubListMode === "newMonth"}
            onClick={() =>
              setPubListMode((mode) =>
                mode === "newMonth" ? "all" : "newMonth",
              )
            }
            disabled={meta.newPublicationsThisMonth === 0}
            hint={
              pubListMode === "newMonth"
                ? "Showing new only (left) · click again for all"
                : "Click to list new only on the left"
            }
          />
          <SummaryCard
            label="New grants · month"
            value={meta.newGrantsThisMonth}
            active={grantListMode === "newMonth"}
            onClick={() =>
              setGrantListMode((mode) =>
                mode === "newMonth" ? "all" : "newMonth",
              )
            }
            disabled={meta.newGrantsThisMonth === 0}
            hint={
              grantListMode === "newMonth"
                ? "Showing new only (right) · click again for all"
                : meta.newGrantsThisMonth > 0
                  ? "Click to list new only on the right"
                  : undefined
            }
          />
          <SummaryCard
            label="Roster"
            value={meta.rosterCount}
          />
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <ArticlesTable
          title="Publications (keyword-filtered)"
          mode={pubListMode}
          reportingMonthLabel={meta.reportingMonthLabel}
          allCount={publications.length}
          newCount={pubsThisMonth.length}
          onShowAll={() => setPubListMode("all")}
          rows={pubRows}
        />
        <GrantsTable
          title="NIH grants (USC-affiliated PI search)"
          mode={grantListMode}
          reportingMonthLabel={meta.reportingMonthLabel}
          allCount={grants.length}
          newCount={grantsThisMonth.length}
          onShowAll={() => setGrantListMode("all")}
          rows={grantRows}
        />
      </div>
    </section>
  );
}

function ArticlesTable({
  title,
  mode,
  reportingMonthLabel,
  allCount,
  newCount,
  onShowAll,
  rows,
}: {
  title: string;
  mode: PubListMode;
  reportingMonthLabel: string;
  allCount: number;
  newCount: number;
  onShowAll: () => void;
  rows: Publication[];
}) {
  const filtered = mode === "newMonth";
  const subtitle = filtered
    ? `Showing ${rows.length} new for ${reportingMonthLabel} only`
    : `Showing all ${allCount} in feed · ${newCount} new for ${reportingMonthLabel}`;

  return (
    <div className="dashboard-card overflow-hidden !p-0">
      <div className="border-b border-cpbh-mist px-4 py-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <TableTitle title={title} />
          {filtered ? (
            <button
              type="button"
              onClick={onShowAll}
              className="text-xs font-medium text-cpbh-purple hover:text-cpbh-navy"
            >
              Show all publications ({allCount})
            </button>
          ) : null}
        </div>
        <p className="text-xs text-cpbh-navy/55 mt-0.5">{subtitle}</p>
      </div>
      <div className="max-h-[28rem] overflow-y-auto">
        {rows.length === 0 ? (
          <p className="px-4 py-6 text-sm text-cpbh-navy/55 text-center">
            {filtered
              ? `No new publications flagged for ${reportingMonthLabel}.`
              : `No publications in this feed yet. Run npm run sync:adrc-pubs-grants or wait for the monthly job.`}
          </p>
        ) : (
          <ul className="divide-y divide-cpbh-mist">
            {rows.map((row) => (
              <li key={row.pmid} className="px-4 py-3 text-sm">
                <a
                  href={row.pubmedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-cpbh-navy hover:text-cpbh-purple"
                >
                  {row.title}
                </a>
                <NewBadge show={Boolean(row.isNewThisMonth)} />
                <p className="text-xs text-cpbh-navy/55 mt-1">
                  {row.journal} · {row.pubDate} · {row.personName}
                </p>
                {row.matchedKeywords?.length ? (
                  <p className="text-[10px] text-cpbh-navy/45 mt-1 line-clamp-2">
                    Keywords: {row.matchedKeywords.join("; ")}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function GrantsTable({
  title,
  mode,
  reportingMonthLabel,
  allCount,
  newCount,
  onShowAll,
  rows,
}: {
  title: string;
  mode: GrantListMode;
  reportingMonthLabel: string;
  allCount: number;
  newCount: number;
  onShowAll: () => void;
  rows: Grant[];
}) {
  const filtered = mode === "newMonth";
  const subtitle = filtered
    ? `Showing ${rows.length} with start date in ${reportingMonthLabel} only`
    : `Showing all ${allCount} in feed · ${newCount} new for ${reportingMonthLabel}`;

  return (
    <div className="dashboard-card overflow-hidden !p-0">
      <div className="border-b border-cpbh-mist px-4 py-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <TableTitle title={title} />
          {filtered ? (
            <button
              type="button"
              onClick={onShowAll}
              className="text-xs font-medium text-cpbh-purple hover:text-cpbh-navy"
            >
              Show all grants ({allCount})
            </button>
          ) : null}
        </div>
        <p className="text-xs text-cpbh-navy/55 mt-0.5">{subtitle}</p>
      </div>
      <div className="max-h-[28rem] overflow-y-auto">
        {rows.length === 0 ? (
          <p className="px-4 py-6 text-sm text-cpbh-navy/55 text-center">
            {filtered
              ? `No new grants flagged for ${reportingMonthLabel}.`
              : "No grants in this feed yet."}
          </p>
        ) : (
          <ul className="divide-y divide-cpbh-mist">
            {rows.map((row) => (
              <li key={String(row.applId)} className="px-4 py-3 text-sm">
                {row.url ? (
                  <a
                    href={row.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-cpbh-navy hover:text-cpbh-purple"
                  >
                    {row.title}
                  </a>
                ) : (
                  <span className="font-medium text-cpbh-navy">{row.title}</span>
                )}
                <NewBadge show={Boolean(row.isNewThisMonth)} />
                <p className="text-xs text-cpbh-navy/55 mt-1">
                  {row.projectNum} · {row.activityCode} · start {row.projectStartDate} ·
                  matched {row.personName}
                </p>
                <p className="text-[10px] text-cpbh-navy/45 mt-0.5 line-clamp-2">
                  {row.organization}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function TableTitle({ title }: { title: string }) {
  return (
    <h3 className="font-display text-lg font-semibold text-cpbh-navy">{title}</h3>
  );
}