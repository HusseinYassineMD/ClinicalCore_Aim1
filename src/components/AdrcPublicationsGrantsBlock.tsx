"use client";

import AdrcReportingWindowControls, {
  useAdrcReportingWindow,
} from "@/components/AdrcReportingWindowControls";
import { useCallback, useMemo, useState } from "react";
import SectionScopeBracket from "@/components/SectionScopeBracket";
import { useAdrcPublicationsGrantsFeed } from "@/hooks/useAdrcPublicationsGrantsFeed";
import {
  grantInReportingWindow,
  publicationInReportingWindow,
} from "@/lib/adrcReportingWindow";
import type {
  AdrcGrant,
  AdrcPublication,
} from "@/lib/adrcPublicationsGrantsTypes";
import { formatScopeDate } from "@/lib/formatScopeDate";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Publication = AdrcPublication;
type Grant = AdrcGrant;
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
      In date range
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
  const {
    feed,
    feedKey,
    refreshGeneration,
    refreshFromButton,
    refreshStatus,
    refreshMessage,
    refreshProgress,
  } = useAdrcPublicationsGrantsFeed();
  const { meta, publications, grants } = feed;
  const reporting = useAdrcReportingWindow(meta);
  const { reportingWindow, rangeLabel } = reporting;

  const pubsInRange = useMemo(
    () =>
      publications.filter((p) =>
        publicationInReportingWindow(p, reportingWindow),
      ),
    [publications, reportingWindow],
  );
  const grantsInRange = useMemo(
    () =>
      grants.filter((g) => grantInReportingWindow(g, reportingWindow)),
    [grants, reportingWindow],
  );

  const [pubListMode, setPubListMode] = useState<PubListMode>("all");
  const [grantListMode, setGrantListMode] = useState<GrantListMode>("all");

  const pubRows =
    pubListMode === "newMonth" ? pubsInRange : publications;
  const grantRows =
    grantListMode === "newMonth" ? grantsInRange : grants;

  /** Keyword bar charts always follow the date range control (PubMed month in window). */
  const keywordIndex = useMemo(
    () => topPublicationKeywordsIndexed(pubsInRange, TOP_KEYWORD_N),
    [pubsInRange],
  );

  const chartRemountKey = `${feedKey}-gen${refreshGeneration}-${reportingWindow.start}-${reportingWindow.end}`;
  const onRangeCommitted = useCallback(() => {
    void refreshFromButton();
  }, [refreshFromButton]);

  return (
    <section className="space-y-8" aria-busy={refreshStatus === "loading"}>
      <div className="text-center">
        <h2 className="font-display text-3xl md:text-4xl font-semibold text-cpbh-navy">
          <span className="block">ADRC publications &amp; grants</span>
          <SectionScopeBracket
            sectionId="adrc-impact"
            className="block mt-2 max-w-3xl mx-auto"
          />
        </h2>
        <p className="text-cpbh-navy/60 text-sm mt-1 max-w-3xl mx-auto leading-relaxed">
          Daily NIH check (PubMed + NIH RePORTER v2) for all{" "}
          <strong>{meta.rosterCount}</strong> ADRC payroll names. Lists below are
          RPPR keyword–filtered. Last NIH sync {formatScopeDate(meta.lastSync.slice(0, 10))}
          {meta.lastSync.length > 10
            ? ` · ${meta.lastSync.slice(11, 16)} UTC`
            : null}
          .
        </p>
        <AdrcReportingWindowControls
          rangeLabel={reporting.rangeLabel}
          preset={reporting.preset}
          draftStart={reporting.draftStart}
          draftEnd={reporting.draftEnd}
          setDraftStart={reporting.setDraftStart}
          setDraftEnd={reporting.setDraftEnd}
          onPresetChange={reporting.onPresetChange}
          onApplyCustom={reporting.onApplyCustom}
          resetToFeedDefault={reporting.resetToFeedDefault}
          isFeedDefault={reporting.isFeedDefault}
          feedDefault={reporting.feedDefault}
          onRangeCommitted={onRangeCommitted}
          refreshBusy={refreshStatus === "loading"}
        />
        <div className="mt-4 flex flex-col items-center gap-3">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => void refreshFromButton()}
              disabled={refreshStatus === "loading"}
              className="inline-flex items-center gap-2 rounded-lg border-2 border-cpbh-teal/50 bg-white px-5 py-2.5 text-sm font-semibold text-cpbh-navy shadow-sm transition hover:border-cpbh-teal hover:bg-cpbh-teal/5 disabled:cursor-wait disabled:opacity-60"
              aria-live="polite"
            >
              <span
                className={
                  refreshStatus === "loading"
                    ? "inline-block h-4 w-4 animate-spin rounded-full border-2 border-cpbh-teal border-t-transparent"
                    : "inline-block h-4 w-4 text-cpbh-teal"
                }
                aria-hidden
              >
                {refreshStatus === "loading" ? null : "↻"}
              </span>
              {refreshStatus === "loading"
                ? "Refreshing from NIH…"
                : "Refresh live feed"}
            </button>
            <span className="text-[11px] text-cpbh-navy/50 max-w-md text-center leading-snug">
              Daily auto-sync at 08:00 UTC. Use{" "}
              <strong className="font-medium text-cpbh-navy/65">Update dates &amp; refresh</strong>{" "}
              above for dates + NIH reload in one step—or this button to refresh
              again with the same dates (~30–45 sec).
            </span>
          </div>
          {refreshStatus === "loading" ? (
            <div
              className="w-full max-w-xl rounded-lg border border-cpbh-teal/25 bg-cpbh-teal/5 px-4 py-3 text-left"
              role="status"
              aria-live="polite"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-cpbh-teal">
                Refresh in progress
              </p>
              {refreshProgress ? (
                <p className="mt-1 text-sm text-cpbh-navy/80">
                  {refreshProgress.detail
                    ? refreshProgress.detail
                    : `${refreshProgress.phase === "reporter" ? "NIH RePORTER" : "PubMed"}: ${refreshProgress.done + 1} / ${refreshProgress.total}`}
                </p>
              ) : (
                <p className="mt-1 text-sm text-cpbh-navy/70">
                  Starting live queries…
                </p>
              )}
            </div>
          ) : null}
        </div>
        {refreshMessage ? (
          <p
            className={`mt-2 text-xs max-w-2xl mx-auto ${
              refreshStatus === "error"
                ? "text-red-700"
                : "text-cpbh-teal font-medium"
            }`}
            role="status"
          >
            {refreshMessage}
          </p>
        ) : null}
        <div
          className={`mt-5 flex flex-wrap justify-center gap-3 transition-opacity ${
            refreshStatus === "loading" ? "opacity-70" : "opacity-100"
          }`}
          key={`metrics-${chartRemountKey}`}
        >
          <FeedCountCard
            label="Publications"
            total={meta.totalPublicationsInFeed}
            newThisMonth={pubsInRange.length}
            totalCaption="In keyword-filtered feed"
            newCaption={`In range · ${rangeLabel}`}
            newFilterActive={pubListMode === "newMonth"}
            newFilterDisabled={pubsInRange.length === 0}
            onToggleNewFilter={() =>
              setPubListMode((mode) =>
                mode === "newMonth" ? "all" : "newMonth",
              )
            }
          />
          <FeedCountCard
            label="NIH grants"
            total={meta.totalGrantsInFeed}
            newThisMonth={grantsInRange.length}
            totalCaption="USC-affiliated PI matches"
            newCaption={`In range · ${rangeLabel}`}
            newFilterActive={grantListMode === "newMonth"}
            newFilterDisabled={grantsInRange.length === 0}
            onToggleNewFilter={() =>
              setGrantListMode((mode) =>
                mode === "newMonth" ? "all" : "newMonth",
              )
            }
          />
          <div className="dashboard-card px-4 py-3 text-left min-w-[8rem]">
            <p className="text-xs font-medium uppercase tracking-wide text-cpbh-navy/55">
              ADRC roster
            </p>
            <p className="mt-1 text-3xl font-semibold tabular-nums text-cpbh-navy leading-none">
              {meta.rosterCount}
            </p>
            <p className="text-[11px] text-cpbh-navy/50 mt-1 leading-snug">
              Payroll names searched each sync (not only those with keyword hits)
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <ArticlesTable
          title="Publications (keyword-filtered)"
          mode={pubListMode}
          rangeLabel={rangeLabel}
          allCount={publications.length}
          newCount={pubsInRange.length}
          inRangePubs={pubsInRange}
          onShowAll={() => setPubListMode("all")}
          rows={pubRows}
        />
        <GrantsTable
          title="NIH grants (USC-affiliated PI search)"
          mode={grantListMode}
          rangeLabel={rangeLabel}
          allCount={grants.length}
          newCount={grantsInRange.length}
          inRangeGrants={grantsInRange}
          onShowAll={() => setGrantListMode("all")}
          rows={grantRows}
        />
      </div>

      <KeywordScholarsAndPapersHistogram
        key={`kw-dual-${chartRemountKey}`}
        chartKey={chartRemountKey}
        data={keywordIndex}
        rosterCount={meta.rosterCount}
        publicationCount={pubsInRange.length}
        filtered
        rangeLabel={rangeLabel}
      />

      <ScholarsPerTopicByKeyword
        key={`kw-scholars-${chartRemountKey}`}
        chartKey={chartRemountKey}
        data={keywordIndex}
        rosterCount={meta.rosterCount}
        publicationCount={pubsInRange.length}
        filtered
        rangeLabel={rangeLabel}
      />
    </section>
  );
}

function ArticlesTable({
  title,
  mode,
  rangeLabel,
  allCount,
  newCount,
  inRangePubs,
  onShowAll,
  rows,
}: {
  title: string;
  mode: PubListMode;
  rangeLabel: string;
  allCount: number;
  newCount: number;
  inRangePubs: Publication[];
  onShowAll: () => void;
  rows: Publication[];
}) {
  const inRangePmids = useMemo(
    () => new Set(inRangePubs.map((p) => p.pmid)),
    [inRangePubs],
  );
  const filtered = mode === "newMonth";
  const subtitle = filtered
    ? `Showing ${rows.length} in range for ${rangeLabel} only`
    : `Showing all ${allCount} in feed · ${newCount} in range for ${rangeLabel}`;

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
              ? `No publications with PubMed date in ${rangeLabel}.`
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
                <NewBadge show={inRangePmids.has(row.pmid)} />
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
  rangeLabel,
  allCount,
  newCount,
  inRangeGrants,
  onShowAll,
  rows,
}: {
  title: string;
  mode: GrantListMode;
  rangeLabel: string;
  allCount: number;
  newCount: number;
  inRangeGrants: Grant[];
  onShowAll: () => void;
  rows: Grant[];
}) {
  const inRangeApplIds = useMemo(
    () =>
      new Set(
        inRangeGrants.map((g) => String(g.applId ?? `${g.projectNum}-${g.personId}`)),
      ),
    [inRangeGrants],
  );
  const filtered = mode === "newMonth";
  const subtitle = filtered
    ? `Showing ${rows.length} with start date in ${rangeLabel} only`
    : `Showing all ${allCount} in feed · ${newCount} in range for ${rangeLabel}`;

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
              ? `No grants with start date in ${rangeLabel}.`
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
                <NewBadge
                  show={inRangeApplIds.has(
                    String(row.applId ?? `${row.projectNum}-${row.personId}`),
                  )}
                />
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

type KeywordChartProps = {
  data: KeywordIndexRow[];
  rosterCount: number;
  publicationCount: number;
  filtered: boolean;
  rangeLabel: string;
  chartKey?: string;
};

function keywordChartLayout(data: KeywordIndexRow[]) {
  const chartHeight = Math.max(280, data.length * 36 + 80);
  const yAxisWidth = Math.min(
    168,
    Math.max(88, ...data.map((d) => d.label.length * 5.2)),
  );
  return { chartHeight, yAxisWidth };
}

function feedScopeLabel(
  filtered: boolean,
  rangeLabel: string,
  publicationCount: number,
) {
  return filtered
    ? `publications in ${rangeLabel}`
    : `the current publication feed (n=${publicationCount} unique papers)`;
}

function KeywordScholarsAndPapersHistogram({
  data,
  rosterCount,
  publicationCount,
  filtered,
  rangeLabel,
  chartKey = "default",
}: KeywordChartProps) {
  const { chartHeight, yAxisWidth } = keywordChartLayout(data);

  return (
    <div className="dashboard-card overflow-hidden !p-0">
      <div className="border-b border-cpbh-mist px-4 py-3">
        <h3 className="font-display text-lg font-semibold text-cpbh-navy">
          Keywords indexed to ADRC roster ({rosterCount} scholars)
        </h3>
        <p className="text-xs text-cpbh-navy/55 mt-0.5 leading-relaxed">
          For each RPPR theme: <strong>teal</strong> = different roster scholars,{" "}
          <strong>purple</strong> = unique keyword-matched papers — from{" "}
          {feedScopeLabel(filtered, rangeLabel, publicationCount)}.
        </p>
      </div>
      {data.length === 0 ? (
        <p className="px-4 py-8 text-sm text-cpbh-navy/55 text-center">
          No keyword matches in the current publication list.
        </p>
      ) : (
        <div className="px-2 py-3" style={{ height: chartHeight }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              key={chartKey}
              data={data}
              layout="vertical"
              margin={{ top: 8, right: 32, left: 4, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e8e4f3"
                horizontal={false}
              />
              <XAxis
                type="number"
                allowDecimals={false}
                tick={{ fontSize: 10, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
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
                formatter={(value: number, name: string) => {
                  if (name === "uniqueScholars") {
                    return [`${value} of ${rosterCount} scholars`, "ADRC scholars"];
                  }
                  return [`${value} publications`, "Unique papers"];
                }}
                labelFormatter={(label) => String(label)}
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid #e8e4f3",
                  fontSize: "11px",
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: "11px" }}
                formatter={(value) =>
                  value === "uniqueScholars" ? "ADRC scholars" : "Publications"
                }
              />
              <Bar
                dataKey="uniqueScholars"
                name="uniqueScholars"
                fill="#2a9d8f"
                radius={[0, 4, 4, 0]}
                maxBarSize={14}
              >
                <LabelList
                  dataKey="uniqueScholars"
                  position="right"
                  className="fill-cpbh-navy text-[10px] font-semibold"
                />
              </Bar>
              <Bar
                dataKey="publicationCount"
                name="publicationCount"
                fill="#6b5b95"
                radius={[0, 4, 4, 0]}
                maxBarSize={14}
              >
                <LabelList
                  dataKey="publicationCount"
                  position="right"
                  className="fill-cpbh-navy text-[10px] font-semibold"
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      {data.length > 0 ? (
        <div className="border-t border-cpbh-mist px-4 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-cpbh-navy/55 mb-2">
            Top {TOP_KEYWORD_N} topics · scholars &amp; papers
          </p>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5 text-sm">
            {data.map((row, index) => (
              <li
                key={row.keyword}
                className="rounded-md bg-cpbh-mist/25 px-2.5 py-2"
              >
                <span
                  className="text-cpbh-navy/80 text-xs font-medium line-clamp-2"
                  title={row.label}
                >
                  {index + 1}. {row.label}
                </span>
                <p className="mt-1.5 text-lg font-semibold tabular-nums text-cpbh-teal leading-none">
                  {row.uniqueScholars}
                  <span className="text-xs font-normal text-cpbh-navy/45">
                    /{rosterCount} scholars
                  </span>
                </p>
                <p className="text-sm font-semibold tabular-nums text-cpbh-purple mt-0.5">
                  {row.publicationCount}{" "}
                  <span className="text-xs font-normal text-cpbh-navy/45">
                    papers
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function ScholarsPerTopicByKeyword({
  data,
  rosterCount,
  publicationCount,
  filtered,
  rangeLabel,
  chartKey = "default",
}: KeywordChartProps) {
  const { chartHeight, yAxisWidth } = keywordChartLayout(data);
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
          Alternate view: how many <strong>different ADRC roster scholars</strong>{" "}
          (of {rosterCount}) have keyword-matched publications per theme. Sorted by{" "}
          <strong>highest scholar count</strong> first — from{" "}
          {feedScopeLabel(filtered, rangeLabel, publicationCount)}.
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
              key={chartKey}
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
        </div>
      ) : null}
    </div>
  );
}