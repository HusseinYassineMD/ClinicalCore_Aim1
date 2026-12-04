"use client";

import { useMemo, useState } from "react";
import adrcFeed from "@/data/adrcPublicationsGrants.json";
import SectionScopeBracket from "@/components/SectionScopeBracket";
import { formatScopeDate } from "@/lib/formatScopeDate";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Publication = (typeof adrcFeed.publications)[number];
type Grant = (typeof adrcFeed.grants)[number];
type PubListMode = "all" | "newMonth";
type GrantListMode = "all" | "newMonth";

const TOP_KEYWORD_N = 10;

function formatKeywordLabel(keyword: string): string {
  return keyword
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

type RosterMatch = {
  personId: string;
  personName: string;
  adrcCores?: string[];
};

export type KeywordIndexRow = {
  keyword: string;
  label: string;
  publicationCount: number;
  uniqueScholars: number;
};

function rosterPersonIds(row: Publication): string[] {
  const matches = (row as Publication & { rosterMatches?: RosterMatch[] })
    .rosterMatches;
  if (matches?.length) {
    return matches.map((m) => m.personId).filter(Boolean);
  }
  return row.personId ? [row.personId] : [];
}

function rosterPersonLabel(row: Publication): string {
  const matches = (row as Publication & { rosterMatches?: RosterMatch[] })
    .rosterMatches;
  if (matches && matches.length > 1) {
    return `${matches.length} ADRC roster matches · ${matches
      .map((m) => m.personName.split(",")[0])
      .join("; ")}`;
  }
  if (matches?.length === 1) {
    return matches[0].personName;
  }
  return row.personName;
}

/** Keyword index: unique roster scholars vs unique PMIDs per topic (top N by scholars). */
export function topPublicationKeywordsIndexed(
  rows: Publication[],
  limit = TOP_KEYWORD_N,
): KeywordIndexRow[] {
  const pmidsByKw = new Map<string, Set<string>>();
  const scholarsByKw = new Map<string, Set<string>>();
  for (const row of rows) {
    const pmid = row.pmid;
    const people = rosterPersonIds(row);
    for (const kw of row.matchedKeywords ?? []) {
      const key = kw.trim().toLowerCase();
      if (!key) continue;
      if (!pmidsByKw.has(key)) pmidsByKw.set(key, new Set());
      if (!scholarsByKw.has(key)) scholarsByKw.set(key, new Set());
      if (pmid) pmidsByKw.get(key)!.add(pmid);
      for (const pid of people) {
        scholarsByKw.get(key)!.add(pid);
      }
    }
  }
  return Array.from(scholarsByKw.entries())
    .map(([keyword, scholars]) => ({
      keyword,
      label: formatKeywordLabel(keyword),
      publicationCount: pmidsByKw.get(keyword)?.size ?? 0,
      uniqueScholars: scholars.size,
    }))
    .sort(
      (a, b) =>
        b.uniqueScholars - a.uniqueScholars ||
        b.publicationCount - a.publicationCount ||
        a.keyword.localeCompare(b.keyword),
    )
    .slice(0, limit);
}

function NewBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-2 inline-flex rounded-full bg-cpbh-teal/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cpbh-teal">
      New this month
    </span>
  );
}

function FeedCountCard({
  label,
  total,
  newThisMonth,
  totalCaption,
  newCaption,
  onToggleNewFilter,
  newFilterActive,
  newFilterDisabled,
}: {
  label: string;
  total: number;
  newThisMonth: number;
  totalCaption: string;
  newCaption: string;
  onToggleNewFilter?: () => void;
  newFilterActive?: boolean;
  newFilterDisabled?: boolean;
}) {
  return (
    <div className="dashboard-card px-4 py-3 text-left min-w-[10.5rem]">
      <p className="text-xs font-medium uppercase tracking-wide text-cpbh-navy/55">
        {label}
      </p>
      <p className="mt-1 text-3xl font-semibold tabular-nums text-cpbh-navy leading-none">
        {total}
      </p>
      <p className="text-[11px] text-cpbh-navy/50 mt-1">{totalCaption}</p>
      {onToggleNewFilter ? (
        <button
          type="button"
          disabled={newFilterDisabled}
          onClick={onToggleNewFilter}
          className={`mt-3 w-full rounded-lg border px-2.5 py-2 text-left transition-colors ${
            newFilterDisabled ? "opacity-60 cursor-not-allowed border-cpbh-mist" : ""
          } ${
            newFilterActive
              ? "border-cpbh-purple bg-cpbh-mist/50 ring-1 ring-cpbh-purple/30"
              : "border-cpbh-mist hover:border-cpbh-purple/35 bg-white"
          }`}
        >
          <span className="text-[10px] uppercase tracking-wide text-cpbh-navy/55">
            {newCaption}
          </span>
          <span className="mt-0.5 block text-xl font-semibold tabular-nums text-cpbh-purple">
            {newThisMonth}
          </span>
          <span className="text-[10px] text-cpbh-navy/45 mt-0.5 block">
            {newFilterActive
              ? "List filtered · tap to show all"
              : "Tap to filter side-by-side lists"}
          </span>
        </button>
      ) : null}
    </div>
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

  const keywordIndex = useMemo(
    () => topPublicationKeywordsIndexed(pubRows, TOP_KEYWORD_N),
    [pubRows],
  );

  const scholarsInFeed = useMemo(() => {
    const ids = new Set<string>();
    for (const row of pubRows) {
      for (const pid of rosterPersonIds(row)) {
        ids.add(pid);
      }
    }
    return ids.size;
  }, [pubRows]);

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
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <FeedCountCard
            label="Publications"
            total={meta.totalPublicationsInFeed}
            newThisMonth={meta.newPublicationsThisMonth}
            totalCaption="In keyword-filtered feed"
            newCaption={`New · ${meta.reportingMonthLabel}`}
            newFilterActive={pubListMode === "newMonth"}
            newFilterDisabled={meta.newPublicationsThisMonth === 0}
            onToggleNewFilter={() =>
              setPubListMode((mode) =>
                mode === "newMonth" ? "all" : "newMonth",
              )
            }
          />
          <FeedCountCard
            label="NIH grants"
            total={meta.totalGrantsInFeed}
            newThisMonth={meta.newGrantsThisMonth}
            totalCaption="USC-affiliated PI matches"
            newCaption={`New · ${meta.reportingMonthLabel}`}
            newFilterActive={grantListMode === "newMonth"}
            newFilterDisabled={meta.newGrantsThisMonth === 0}
            onToggleNewFilter={() =>
              setGrantListMode((mode) =>
                mode === "newMonth" ? "all" : "newMonth",
              )
            }
          />
          <div className="dashboard-card px-4 py-3 text-left min-w-[8rem]">
            <p className="text-xs font-medium uppercase tracking-wide text-cpbh-navy/55">
              Roster in feed
            </p>
            <p className="mt-1 text-3xl font-semibold tabular-nums text-cpbh-navy leading-none">
              {scholarsInFeed}
              <span className="text-lg font-normal text-cpbh-navy/40">
                /{meta.rosterCount}
              </span>
            </p>
            <p className="text-[11px] text-cpbh-navy/50 mt-1">
              ADRC scholars with ≥1 publication
            </p>
          </div>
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

      <PublicationKeywordHistogram
        data={keywordIndex}
        rosterCount={meta.rosterCount}
        publicationCount={pubRows.length}
        filtered={pubListMode === "newMonth"}
        reportingMonthLabel={meta.reportingMonthLabel}
      />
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
          <div>
            <TableTitle title={title} />
            <p className="mt-1 text-2xl font-semibold tabular-nums text-cpbh-navy leading-none">
              {rows.length}
              <span className="text-sm font-normal text-cpbh-navy/45 ml-1">
                {filtered ? "new listed" : `of ${allCount}`}
              </span>
            </p>
          </div>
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
                  {row.journal} · {row.pubDate} · {rosterPersonLabel(row)}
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
          <div>
            <TableTitle title={title} />
            <p className="mt-1 text-2xl font-semibold tabular-nums text-cpbh-navy leading-none">
              {rows.length}
              <span className="text-sm font-normal text-cpbh-navy/45 ml-1">
                {filtered ? "new listed" : `of ${allCount}`}
              </span>
            </p>
          </div>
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

function PublicationKeywordHistogram({
  data,
  rosterCount,
  publicationCount,
  filtered,
  reportingMonthLabel,
}: {
  data: KeywordIndexRow[];
  rosterCount: number;
  publicationCount: number;
  filtered: boolean;
  reportingMonthLabel: string;
}) {
  const chartHeight = Math.max(280, data.length * 34 + 72);
  const yAxisWidth = Math.min(
    168,
    Math.max(88, ...data.map((d) => d.label.length * 5.2)),
  );
  const top = data[0];
  const topPct =
    top && rosterCount > 0
      ? Math.round((top.uniqueScholars / rosterCount) * 100)
      : 0;

  return (
    <div className="dashboard-card overflow-hidden !p-0">
      <div className="border-b border-cpbh-mist px-4 py-3">
        <h3 className="font-display text-lg font-semibold text-cpbh-navy">
          Research topics across the ADRC team — person count by keyword
        </h3>
        <p className="text-xs text-cpbh-navy/55 mt-0.5 leading-relaxed">
          Alternate view to paper-only histograms: for each RPPR theme, how many{" "}
          <strong>different ADRC roster scholars</strong> (of {rosterCount}) have
          keyword-matched publications. Sorted by <strong>highest scholar count</strong>{" "}
          first. Based on{" "}
          {filtered
            ? `new publications (${reportingMonthLabel})`
            : `the current publication feed (n=${publicationCount} unique papers)`}
          .
        </p>
        {top ? (
          <p className="mt-2 text-sm text-cpbh-navy/75">
            Strongest concentration:{" "}
            <span className="font-semibold text-cpbh-teal">{top.label}</span> —{" "}
            <span className="font-semibold tabular-nums">{top.uniqueScholars}</span>{" "}
            scholars ({topPct}% of roster)
          </p>
        ) : null}
      </div>
      {data.length === 0 ? (
        <p className="px-4 py-8 text-sm text-cpbh-navy/55 text-center">
          No keyword matches in the current publication list.
        </p>
      ) : (
        <div className="px-2 py-3" style={{ height: chartHeight }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 8, right: 36, left: 4, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e8e4f3"
                horizontal={false}
              />
              <XAxis
                type="number"
                allowDecimals={false}
                domain={[0, rosterCount]}
                tick={{ fontSize: 10, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
                label={{
                  value: "ADRC scholars",
                  position: "insideBottom",
                  offset: -2,
                  fontSize: 10,
                  fill: "#64748b",
                }}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={yAxisWidth}
                tick={{ fontSize: 10, fill: "#1a2744" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value: number) => [
                  `${value} of ${rosterCount} ADRC scholars`,
                  "Person count",
                ]}
                labelFormatter={(label) => String(label)}
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid #e8e4f3",
                  fontSize: "11px",
                }}
              />
              <Bar
                dataKey="uniqueScholars"
                name="uniqueScholars"
                fill="#2a9d8f"
                radius={[0, 4, 4, 0]}
                maxBarSize={20}
              >
                <LabelList
                  dataKey="uniqueScholars"
                  position="right"
                  className="fill-cpbh-navy text-[11px] font-semibold"
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      {data.length > 0 ? (
        <div className="border-t border-cpbh-mist px-4 py-3 overflow-x-auto">
          <p className="text-[11px] font-medium uppercase tracking-wide text-cpbh-navy/55 mb-2">
            Ranked list — highest # of people per topic (descending)
          </p>
          <table className="w-full text-sm min-w-[20rem]">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wide text-cpbh-navy/50 border-b border-cpbh-mist">
                <th className="pb-2 pr-2 w-10">Rank</th>
                <th className="pb-2 pr-2">Topic (keyword)</th>
                <th className="pb-2 pr-2 text-right">Scholars</th>
                <th className="pb-2 text-right">% of team</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row, index) => (
                <tr
                  key={row.keyword}
                  className="border-b border-cpbh-mist/60 last:border-0"
                >
                  <td className="py-2 pr-2 tabular-nums text-cpbh-navy/55">
                    {index + 1}
                  </td>
                  <td className="py-2 pr-2 font-medium text-cpbh-navy">
                    {row.label}
                  </td>
                  <td className="py-2 pr-2 text-right text-lg font-semibold tabular-nums text-cpbh-teal">
                    {row.uniqueScholars}
                    <span className="text-xs font-normal text-cpbh-navy/45">
                      /{rosterCount}
                    </span>
                  </td>
                  <td className="py-2 text-right tabular-nums text-cpbh-navy/70">
                    {rosterCount > 0
                      ? Math.round((row.uniqueScholars / rosterCount) * 100)
                      : 0}
                    %
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-[10px] text-cpbh-navy/45 leading-snug">
            Reference only (not the person-count view): unique papers per topic are
            in the sync file{" "}
            <code className="text-[9px]">keywordScholarIndex</code>
            {data[0] ? ` (e.g. ${data[0].label}: ${data[0].publicationCount} papers).` : "."}
          </p>
        </div>
      ) : null}
    </div>
  );
}