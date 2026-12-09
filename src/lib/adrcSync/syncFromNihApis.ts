import type {
  AdrcGrant,
  AdrcPublication,
  AdrcPublicationsGrantsFeed,
} from "@/lib/adrcPublicationsGrantsTypes";
import { normalizeAdrcPublicationsGrantsFeed } from "@/lib/normalizeAdrcPublicationsGrantsFeed";

const PUBMED_ESEARCH =
  "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi";
const PUBMED_ESUMMARY =
  "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi";
const REPORTER_URL = "https://api.reporter.nih.gov/v2/projects/search";
/** NCBI allows ~3 requests/s without an API key (browser cannot use the Actions secret). */
const NCBI_MIN_GAP_MS = 334;
const PUBMED_ROSTER_CONCURRENCY = 6;
const REPORTER_ROSTER_CONCURRENCY = 10;

let ncbiQueueTail: Promise<void> = Promise.resolve();

function scheduleNcbi<T>(work: () => Promise<T>): Promise<T> {
  const job = ncbiQueueTail.then(async () => {
    await sleep(NCBI_MIN_GAP_MS);
    return work();
  });
  ncbiQueueTail = job.then(
    () => undefined,
    () => undefined,
  );
  return job;
}

async function mapPool<T, R>(
  items: readonly T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  async function worker() {
    for (;;) {
      const i = next++;
      if (i >= items.length) break;
      results[i] = await fn(items[i], i);
    }
  }
  const n = Math.max(1, Math.min(concurrency, items.length));
  await Promise.all(Array.from({ length: n }, () => worker()));
  return results;
}

type RosterPerson = {
  id: string;
  displayName: string;
  lastName: string;
  foreName: string;
  initial: string;
  cores?: string[];
  alternateLastNames?: string[];
};

type KeywordsDoc = {
  conciseRppr?: string[];
  core?: string[];
  additional?: string[];
};

export type NihSyncProgress = {
  phase: "roster" | "pubmed" | "reporter" | "merge";
  done: number;
  total: number;
  detail?: string;
};

function basePath(): string {
  return (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");
}

async function sleep(ms: number) {
  await new Promise((r) => setTimeout(r, ms));
}

function keywordList(doc: KeywordsDoc): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const key of ["conciseRppr", "core", "additional"] as const) {
    for (const term of doc[key] ?? []) {
      const norm = term.trim().toLowerCase();
      if (norm && !seen.has(norm)) {
        seen.add(norm);
        out.push(norm);
      }
    }
  }
  return out;
}

function textMatchesKeywords(text: string, keywords: string[]): string[] {
  if (!text) return [];
  const lower = text.toLowerCase();
  return keywords.filter((k) => lower.includes(k));
}

function previousCalendarMonth(today: Date) {
  const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const end = new Date(today.getFullYear(), today.getMonth(), 0);
  const label = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}`;
  const monthLabel = start.toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });
  return { start, end, label, monthLabel };
}

function parsePubmedDate(pubdate: string): Date | null {
  if (!pubdate) return null;
  const yearM = pubdate.match(/(\d{4})/);
  if (!yearM) return null;
  const year = Number(yearM[1]);
  const months = [
    "jan",
    "feb",
    "mar",
    "apr",
    "may",
    "jun",
    "jul",
    "aug",
    "sep",
    "oct",
    "nov",
    "dec",
  ];
  let month = 0;
  const rest = pubdate.toLowerCase();
  for (let i = 0; i < months.length; i++) {
    if (rest.includes(months[i])) {
      month = i;
      break;
    }
  }
  return new Date(year, month, 1);
}

function inWindow(d: Date | null, start: Date, end: Date): boolean {
  if (!d) return false;
  const t = d.getTime();
  return t >= start.getTime() && t <= end.getTime();
}

function isoOrEmpty(value: string): Date | null {
  if (!value || value.length < 10) return null;
  const d = new Date(value.slice(0, 10));
  return Number.isNaN(d.getTime()) ? null : d;
}

function ncbiParams(extra: Record<string, string>) {
  return new URLSearchParams({
    ...extra,
    email: "usc-adrc-dashboard@usc.edu",
    tool: "usc_adrc_metrics_dashboard",
  });
}

async function loadRosterAndKeywords(): Promise<{
  people: RosterPerson[];
  keywords: string[];
}> {
  const bp = basePath();
  const rosterUrl = `${bp}/data/adrcPayrollRoster.json`;
  const kwUrl = `${bp}/data/adrcPublicationKeywords.json`;
  const [rosterRes, kwRes] = await Promise.all([
    fetch(rosterUrl, { cache: "no-store" }),
    fetch(kwUrl, { cache: "no-store" }),
  ]);
  if (!rosterRes.ok || !kwRes.ok) {
    throw new Error("Could not load ADRC roster or keyword lists for live NIH sync.");
  }
  const roster = (await rosterRes.json()) as { people: RosterPerson[] };
  const kwDoc = (await kwRes.json()) as KeywordsDoc;
  return { people: roster.people, keywords: keywordList(kwDoc) };
}

async function pubmedIdsForAuthor(
  last: string,
  initial: string,
  daysBack = 400,
): Promise<string[]> {
  const term = `${last} ${initial}[Author] AND ("University of Southern California"[Affiliation] OR "Southern California"[Affiliation])`;
  const params = ncbiParams({
    db: "pubmed",
    term,
    retmax: "80",
    retmode: "json",
    sort: "pub_date",
    reldate: String(daysBack),
  });
  const res = await scheduleNcbi(() =>
    fetch(`${PUBMED_ESEARCH}?${params}`, { cache: "no-store" }),
  );
  if (!res.ok) return [];
  const data = (await res.json()) as { esearchresult?: { idlist?: string[] } };
  return data.esearchresult?.idlist ?? [];
}

async function pubmedSummaries(pmids: string[]) {
  if (!pmids.length) return [];
  const params = ncbiParams({
    db: "pubmed",
    id: pmids.join(","),
    retmode: "json",
  });
  const res = await scheduleNcbi(() =>
    fetch(`${PUBMED_ESUMMARY}?${params}`, { cache: "no-store" }),
  );
  if (!res.ok) return [];
  const data = (await res.json()) as {
    result?: Record<string, unknown>;
  };
  const result = data.result ?? {};
  const rows: {
    pmid: string;
    title: string;
    journal: string;
    pubDate: string;
    authors: string[];
  }[] = [];
  for (const pmid of pmids) {
    if (pmid === "uids") continue;
    const row = result[pmid] as {
      title?: string;
      fulljournalname?: string;
      source?: string;
      pubdate?: string;
      epubdate?: string;
      authors?: { name?: string }[];
      error?: string;
    };
    if (!row || row.error) continue;
    rows.push({
      pmid,
      title: (row.title ?? "").replace(/\.$/, ""),
      journal: row.fulljournalname ?? row.source ?? "",
      pubDate: row.pubdate ?? row.epubdate ?? "",
      authors: (row.authors ?? []).slice(0, 12).map((a) => a.name ?? ""),
    });
  }
  return rows;
}

async function reporterGrantsForPi(last: string, fore: string) {
  try {
    const res = await fetch(REPORTER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({
        criteria: {
          pi_names: [{ last_name: last, first_name: fore }],
          org_states: ["CA"],
        },
        offset: 0,
        limit: 25,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { results?: Record<string, unknown>[] };
    return (data.results ?? []).map((proj) => {
      const pi = (proj.principal_investigators as { full_name?: string }[] | undefined)?.[0];
      return {
        applId: proj.appl_id as number | string,
        projectNum: proj.project_num as string,
        title: (proj.project_title as string) ?? "",
        piName: pi?.full_name ?? `${last}, ${fore}`,
        activityCode: (proj.activity_code as string) ?? "",
        organization:
          (proj.organization as { org_name?: string } | undefined)?.org_name ?? "",
        projectStartDate: (proj.project_start_date as string) ?? "",
        projectEndDate: (proj.project_end_date as string) ?? "",
        awardAmount: proj.award_amount as number | null,
        agencyCode: (proj.agency_code as string) ?? "NIH",
        url: proj.appl_id
          ? `https://reporter.nih.gov/project-details/${proj.appl_id}`
          : "",
      };
    });
  } catch {
    return null;
  }
}

function buildKeywordScholarIndex(publications: AdrcPublication[], limit = 10) {
  const scholarIds = new Map<string, Set<string>>();
  const pubHits = new Map<string, Set<string>>();
  for (const pub of publications) {
    const people =
      pub.rosterMatches?.map((m) => m.personId) ??
      (pub.personId ? [pub.personId] : []);
    for (const kw of pub.matchedKeywords ?? []) {
      const key = kw.trim().toLowerCase();
      if (!key) continue;
      if (!scholarIds.has(key)) scholarIds.set(key, new Set());
      if (!pubHits.has(key)) pubHits.set(key, new Set());
      if (pub.pmid) pubHits.get(key)!.add(pub.pmid);
      for (const pid of people) scholarIds.get(key)!.add(pid);
    }
  }
  return Array.from(scholarIds.entries())
    .sort(
      (a, b) =>
        b[1].size - a[1].size ||
        (pubHits.get(b[0])?.size ?? 0) - (pubHits.get(a[0])?.size ?? 0) ||
        a[0].localeCompare(b[0]),
    )
    .slice(0, limit)
    .map(([keyword, scholars]) => ({
      keyword,
      uniqueScholars: scholars.size,
      publicationCount: pubHits.get(keyword)?.size ?? 0,
      scholarPersonIds: Array.from(scholars).sort(),
    }));
}

/**
 * Live PubMed + NIH RePORTER pull (browser). Mirrors scripts/fetch_adrc_publications_grants.py.
 * RePORTER may be blocked by CORS in some browsers — pass persistedGrants as fallback.
 */
export async function syncAdrcPublicationsGrantsFromNihApis(options?: {
  onProgress?: (p: NihSyncProgress) => void;
  persistedFeed?: AdrcPublicationsGrantsFeed | null;
}): Promise<AdrcPublicationsGrantsFeed> {
  const onProgress = options?.onProgress;
  const persisted = options?.persistedFeed;
  const seenPmids = new Set(
    (persisted?.publications ?? []).map((p) => p.pmid).filter(Boolean),
  );
  const seenAppl = new Set(
    (persisted?.grants ?? [])
      .map((g) => String(g.applId ?? ""))
      .filter(Boolean),
  );

  const { people, keywords } = await loadRosterAndKeywords();
  const today = new Date();
  const { start: monthStart, end: monthEnd, label, monthLabel } =
    previousCalendarMonth(today);
  const windowStart = monthStart;
  const windowEnd = new Date(
    Math.max(monthEnd.getTime(), today.getTime()),
  );

  const publicationsByPmid = new Map<string, AdrcPublication>();
  const grantsByKey = new Map<string, AdrcGrant>();
  let reporterOk = true;
  let pubmedDone = 0;
  let reporterDone = 0;

  const reportParallel = (personName?: string) => {
    onProgress?.({
      phase: pubmedDone >= people.length ? "reporter" : "pubmed",
      done: Math.max(pubmedDone, reporterDone),
      total: people.length,
      detail: personName
        ? `${personName} · PubMed ${pubmedDone}/${people.length} · RePORTER ${reporterDone}/${people.length}`
        : `PubMed ${pubmedDone}/${people.length} · RePORTER ${reporterDone}/${people.length}`,
    });
  };

  const fetchPubmedForPerson = async (person: RosterPerson) => {
    const lastNames = [person.lastName];
    for (const alt of person.alternateLastNames ?? []) {
      if (alt && !lastNames.includes(alt)) lastNames.push(alt);
    }
    const idLists = await Promise.all(
      lastNames.map((searchLast) =>
        pubmedIdsForAuthor(searchLast, person.initial),
      ),
    );
    const pmidSet = new Set<string>();
    for (const ids of idLists) ids.forEach((id) => pmidSet.add(id));
    return { person, summaries: await pubmedSummaries(Array.from(pmidSet)) };
  };

  const mergePubmedSets = (pubmedSets: Awaited<ReturnType<typeof fetchPubmedForPerson>>[]) => {
      for (const { person, summaries } of pubmedSets) {
        for (const row of summaries) {
          const matched_kw = textMatchesKeywords(
            `${row.title} ${row.journal}`,
            keywords,
          );
          if (!matched_kw.length) continue;
          const pub_d = parsePubmedDate(row.pubDate);
          const is_new_month = inWindow(pub_d, windowStart, windowEnd);
          const match = {
            personId: person.id,
            personName: person.displayName,
            adrcCores: person.cores,
          };
          const existing = publicationsByPmid.get(row.pmid);
          if (!existing) {
            publicationsByPmid.set(row.pmid, {
              ...row,
              matchedKeywords: matched_kw.slice(0, 8),
              pubmedUrl: `https://pubmed.ncbi.nlm.nih.gov/${row.pmid}/`,
              isNewThisMonth: is_new_month,
              firstSeenOnDashboard: !seenPmids.has(row.pmid),
              rosterMatches: [match],
              personId: person.id,
              personName: person.displayName,
              adrcCores: person.cores,
            });
          } else {
            if (!existing.rosterMatches?.some((m) => m.personId === person.id)) {
              existing.rosterMatches = [...(existing.rosterMatches ?? []), match];
            }
            existing.matchedKeywords = Array.from(
              new Set([
                ...existing.matchedKeywords.map((k) => k.toLowerCase()),
                ...matched_kw.map((k) => k.toLowerCase()),
              ]),
            ).slice(0, 12);
            existing.isNewThisMonth = existing.isNewThisMonth || is_new_month;
          }
        }
      }
  };

  const pubmedTask = mapPool(people, PUBMED_ROSTER_CONCURRENCY, async (person) => {
    const result = await fetchPubmedForPerson(person);
    pubmedDone += 1;
    reportParallel(person.displayName);
    return result;
  }).then((pubmedSets) => {
    mergePubmedSets(pubmedSets);
  });

  const reporterTask = mapPool(people, REPORTER_ROSTER_CONCURRENCY, async (person) => {
    const grantRows = await reporterGrantsForPi(person.lastName, person.foreName);
    reporterDone += 1;
    reportParallel(person.displayName);
    return { person, grantRows };
  });

  const [, reporterSets] = await Promise.all([pubmedTask, reporterTask]);

  for (const { person, grantRows } of reporterSets) {
    if (grantRows === null) {
      reporterOk = false;
      continue;
    }
    for (const grant of grantRows) {
      const title_blob = grant.title ?? "";
      const kwHit = textMatchesKeywords(title_blob, keywords).length > 0;
      const broad =
        /alzheimer|dementia|aging|cognitive|neurodegener/i.test(title_blob);
      if (!kwHit && !broad) continue;
      const start_d = isoOrEmpty(grant.projectStartDate ?? "");
      const is_new_month = inWindow(start_d, monthStart, monthEnd);
      const appl_id = String(grant.applId ?? "");
      const key = appl_id || `${grant.projectNum}-${person.id}`;
      const match = {
        personId: person.id,
        personName: person.displayName,
        adrcCores: person.cores,
      };
      const existing = grantsByKey.get(key);
      if (!existing) {
        grantsByKey.set(key, {
          ...grant,
          personId: person.id,
          personName: person.displayName,
          adrcCores: person.cores,
          rosterMatches: [match],
          isNewThisMonth: is_new_month,
          firstSeenOnDashboard: Boolean(appl_id && !seenAppl.has(appl_id)),
        });
      } else {
        if (!existing.rosterMatches?.some((m) => m.personId === person.id)) {
          existing.rosterMatches = [...(existing.rosterMatches ?? []), match];
        }
        existing.isNewThisMonth = existing.isNewThisMonth || is_new_month;
      }
    }
  }

  onProgress?.({ phase: "merge", done: 1, total: 1 });

  let publications = Array.from(publicationsByPmid.values()).sort((a, b) =>
    (b.pubDate ?? "").localeCompare(a.pubDate ?? ""),
  );
  let grants = Array.from(grantsByKey.values()).sort((a, b) =>
    (b.projectStartDate ?? "").localeCompare(a.projectStartDate ?? ""),
  );

  if (!reporterOk || grants.length === 0) {
    grants = persisted?.grants?.length ? [...persisted.grants] : grants;
  }

  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const feed = normalizeAdrcPublicationsGrantsFeed({
    meta: {
      lastSync: now,
      reportingMonth: label,
      reportingMonthLabel: monthLabel,
      windowStart: windowStart.toISOString().slice(0, 10),
      windowEnd: windowEnd.toISOString().slice(0, 10),
      rosterSource: "public/data/adrcPayrollRoster.json",
      keywordsSource: "public/data/adrcPublicationKeywords.json",
      rosterCount: people.length,
      apis: reporterOk
        ? "Live refresh · PubMed E-utilities · NIH RePORTER v2"
        : "Live refresh · PubMed E-utilities · grants from last server sync (RePORTER blocked in browser)",
      newPublicationsThisMonth: 0,
      newGrantsThisMonth: 0,
      totalPublicationsInFeed: publications.length,
      totalGrantsInFeed: grants.length,
      uniqueScholarsInPublicationFeed: 0,
      syncSchedule:
        "Daily GitHub Actions (08:00 UTC) · live NIH query on Refresh",
    },
    publications,
    grants,
    keywordScholarIndex: buildKeywordScholarIndex(publications),
  });

  return feed;
}