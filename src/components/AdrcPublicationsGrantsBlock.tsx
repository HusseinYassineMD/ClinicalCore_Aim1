import adrcFeed from "@/data/adrcPublicationsGrants.json";
import SectionScopeBracket from "@/components/SectionScopeBracket";
import { formatScopeDate } from "@/lib/formatScopeDate";

type Publication = (typeof adrcFeed.publications)[number];
type Grant = (typeof adrcFeed.grants)[number];

function NewBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-2 inline-flex rounded-full bg-cpbh-teal/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cpbh-teal">
      New this month
    </span>
  );
}

export default function AdrcPublicationsGrantsBlock() {
  const { meta, publications, grants } = adrcFeed;
  const pubsThisMonth = publications.filter((p) => p.isNewThisMonth);
  const grantsThisMonth = grants.filter((g) => g.isNewThisMonth);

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
          <div className="dashboard-card px-4 py-2">
            <span className="text-cpbh-navy/55">New publications · month</span>
            <p className="text-xl font-semibold metric-value-ytd tabular-nums">
              {meta.newPublicationsThisMonth}
            </p>
          </div>
          <div className="dashboard-card px-4 py-2">
            <span className="text-cpbh-navy/55">New grants · month</span>
            <p className="text-xl font-semibold metric-value-ytd tabular-nums">
              {meta.newGrantsThisMonth}
            </p>
          </div>
          <div className="dashboard-card px-4 py-2">
            <span className="text-cpbh-navy/55">Roster</span>
            <p className="text-xl font-semibold text-cpbh-navy tabular-nums">
              {meta.rosterCount}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <ArticlesTable
          title="Publications (keyword-filtered)"
          subtitle={`Showing ${publications.length} in feed · ${pubsThisMonth.length} flagged new for ${meta.reportingMonthLabel}`}
          rows={publications}
        />
        <GrantsTable
          title="NIH grants (USC-affiliated PI search)"
          subtitle={`Showing ${grants.length} in feed · ${grantsThisMonth.length} with project start in ${meta.reportingMonthLabel}`}
          rows={grants}
        />
      </div>
    </section>
  );
}

function ArticlesTable({
  title,
  subtitle,
  rows,
}: {
  title: string;
  subtitle: string;
  rows: Publication[];
}) {
  return (
    <div className="dashboard-card overflow-hidden !p-0">
      <div className="border-b border-cpbh-mist px-4 py-3">
        <h3 className="font-display text-lg font-semibold text-cpbh-navy">{title}</h3>
        <p className="text-xs text-cpbh-navy/55 mt-0.5">{subtitle}</p>
      </div>
      <div className="max-h-[28rem] overflow-y-auto">
        {rows.length === 0 ? (
          <p className="px-4 py-6 text-sm text-cpbh-navy/55 text-center">
            No publications in this feed yet. Run{" "}
            <code className="text-xs">npm run sync:adrc-pubs-grants</code> or wait
            for the monthly job.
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
  subtitle,
  rows,
}: {
  title: string;
  subtitle: string;
  rows: Grant[];
}) {
  return (
    <div className="dashboard-card overflow-hidden !p-0">
      <div className="border-b border-cpbh-mist px-4 py-3">
        <h3 className="font-display text-lg font-semibold text-cpbh-navy">{title}</h3>
        <p className="text-xs text-cpbh-navy/55 mt-0.5">{subtitle}</p>
      </div>
      <div className="max-h-[28rem] overflow-y-auto">
        {rows.length === 0 ? (
          <p className="px-4 py-6 text-sm text-cpbh-navy/55 text-center">
            No grants in this feed yet.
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