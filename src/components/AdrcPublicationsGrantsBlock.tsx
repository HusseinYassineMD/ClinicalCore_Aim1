"use client";

import { useMemo, useState } from "react";
import adrcFeed from "@/data/adrcPublicationsGrants.json";
import SectionScopeBracket from "@/components/SectionScopeBracket";
import { formatScopeDate } from "@/lib/formatScopeDate";
import {
  Bar,
  BarChart,
  CartesianGrid,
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

export function topPublicationKeywords(
  rows: Publication[],
  limit = TOP_KEYWORD_N,
): { keyword: string; label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    for (const kw of row.matchedKeywords ?? []) {
      const key = kw.trim().toLowerCase();
      if (!key) continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([keyword, count]) => ({
      keyword,
      label: formatKeywordLabel(keyword),
      count,
    }));
}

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

  const keywordHistogram = useMemo(
    () => topPublicationKeywords(pubRows, TOP_KEYWORD_N),
    [pubRows],
  );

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
        <div className="space-y-6">
          <PublicationKeywordHistogram
            data={keywordHistogram}
            publicationCount={pubRows.length}
            filtered={pubListMode === "newMonth"}
            reportingMonthLabel={meta.reportingMonthLabel}
          />
          <ArticlesTable
            title="Publications (keyword-filtered)"
            mode={pubListMode}
            reportingMonthLabel={meta.reportingMonthLabel}
            allCount={publications.length}
            newCount={pubsThisMonth.length}
            onShowAll={() => setPubListMode("all")}
            rows={pubRows}
          />
        </div>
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

function PublicationKeywordHistogram({
  data,
  publicationCount,
  filtered,
  reportingMonthLabel,
}: {
  data: { keyword: string; label: string; count: number }[];
  publicationCount: number;
  filtered: boolean;
  reportingMonthLabel: string;
}) {
  const chartHeight = Math.max(220, data.length * 26 + 48);
  const yAxisWidth = Math.min(
    168,
    Math.max(88, ...data.map((d) => d.label.length * 5.2)),
  );

  return (
    <div className="dashboard-card overflow-hidden !p-0">
      <div className="border-b border-cpbh-mist px-4 py-3">
        <h3 className="font-display text-lg font-semibold text-cpbh-navy">
          Top {TOP_KEYWORD_N} publication keywords
        </h3>
        <p className="text-xs text-cpbh-navy/55 mt-0.5 leading-relaxed">
          Counts from matched RPPR themes in{" "}
          {filtered
            ? `new publications (${reportingMonthLabel})`
            : `the publication feed (n=${publicationCount})`}
          . One paper can match multiple keywords.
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
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 12, left: 4, bottom: 4 }}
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
                formatter={(value: number) => [`${value} publications`, "Count"]}
                labelFormatter={(label) => String(label)}
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid #e8e4f3",
                  fontSize: "11px",
                }}
              />
              <Bar
                dataKey="count"
                fill="#6b5b95"
                radius={[0, 4, 4, 0]}
                maxBarSize={18}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}