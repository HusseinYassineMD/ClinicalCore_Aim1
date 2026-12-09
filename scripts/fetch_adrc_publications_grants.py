#!/usr/bin/env python3
"""Sync ADRC roster publications (PubMed) and grants (NIH RePORTER) into dashboard JSON."""

from __future__ import annotations

import json
import os
import re
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from calendar import monthrange
from datetime import date, datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ROSTER = ROOT / "data/reference/adrc/adrcPayrollRoster.json"
KEYWORDS = ROOT / "data/reference/adrc/adrcPublicationKeywords.json"
OUTPUT = ROOT / "src/data/adrcPublicationsGrants.json"
PUBLIC_OUTPUT = ROOT / "public/data/adrcPublicationsGrants.json"
STATE = ROOT / "data/reference/adrc/.sync-state.json"

PUBMED_ESEARCH = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi"
PUBMED_ESUMMARY = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi"
REPORTER_URL = "https://api.reporter.nih.gov/v2/projects/search"

REQUEST_DELAY_S = 0.4


def load_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def http_get(url: str, *, headers: dict | None = None) -> str:
    req = urllib.request.Request(url, headers=headers or {"User-Agent": "USC-ADRC-Dashboard/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read().decode("utf-8")


def http_post_json(url: str, payload: dict) -> dict:
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={
            "Content-Type": "application/json",
            "User-Agent": "USC-ADRC-Dashboard/1.0",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=90) as resp:
        return json.loads(resp.read().decode("utf-8"))


def ncbi_params(extra: dict) -> dict:
    params = dict(extra)
    email = os.environ.get("NCBI_EMAIL", "usc-adrc-dashboard@example.com")
    params["email"] = email
    api_key = os.environ.get("NCBI_API_KEY")
    if api_key:
        params["api_key"] = api_key
    params["tool"] = "usc_adrc_metrics_dashboard"
    return params


def keyword_set(keywords_doc: dict) -> list[str]:
    seen: set[str] = set()
    out: list[str] = []
    for key in ("conciseRppr", "core", "additional"):
        for term in keywords_doc.get(key, []):
            norm = term.strip().lower()
            if norm and norm not in seen:
                seen.add(norm)
                out.append(norm)
    return out


def text_matches_keywords(text: str, keywords: list[str]) -> list[str]:
    if not text:
        return []
    lower = text.lower()
    return [k for k in keywords if k in lower]


def previous_calendar_month(today: date) -> tuple[date, date, str]:
    if today.month == 1:
        y, m = today.year - 1, 12
    else:
        y, m = today.year, today.month - 1
    start = date(y, m, 1)
    end = date(y, m, monthrange(y, m)[1])
    label = f"{start:%Y-%m}"
    return start, end, label


def parse_pubmed_date(pubdate: str) -> date | None:
    if not pubdate:
        return None
    m = re.search(r"(\d{4})", pubdate)
    if not m:
        return None
    year = int(m.group(1))
    month_m = re.search(r"([A-Za-z]{3,})|(\d{1,2})", pubdate.replace(str(year), "", 1))
    month = 1
    if month_m:
        token = month_m.group(0).strip()
        parsed = False
        for i, name in enumerate(
            ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
            start=1,
        ):
            if token.lower().startswith(name.lower()):
                month = i
                parsed = True
                break
        if not parsed and token.isdigit():
            month = max(1, min(12, int(token)))
    return date(year, month, 1)


def pubmed_last_names_for_person(person: dict) -> list[str]:
    names = [person["lastName"]]
    for alt in person.get("alternateLastNames") or []:
        token = str(alt).strip()
        if token and token not in names:
            names.append(token)
    return names


def pubmed_ids_for_author(last: str, initial: str, *, days_back: int = 400) -> list[str]:
    term = f'{last} {initial}[Author] AND ("University of Southern California"[Affiliation] OR "Southern California"[Affiliation])'
    params = ncbi_params(
        {
            "db": "pubmed",
            "term": term,
            "retmax": "80",
            "retmode": "json",
            "sort": "pub_date",
            "reldate": str(days_back),
        }
    )
    url = f"{PUBMED_ESEARCH}?{urllib.parse.urlencode(params)}"
    time.sleep(REQUEST_DELAY_S)
    data = json.loads(http_get(url))
    return data.get("esearchresult", {}).get("idlist", [])


def pubmed_summaries(pmids: list[str]) -> list[dict]:
    if not pmids:
        return []
    params = ncbi_params(
        {
            "db": "pubmed",
            "id": ",".join(pmids),
            "retmode": "json",
        }
    )
    url = f"{PUBMED_ESUMMARY}?{urllib.parse.urlencode(params)}"
    time.sleep(REQUEST_DELAY_S)
    data = json.loads(http_get(url))
    result = data.get("result", {})
    rows: list[dict] = []
    for pmid in pmids:
        if pmid == "uids":
            continue
        row = result.get(pmid)
        if not row or row.get("error"):
            continue
        rows.append(
            {
                "pmid": pmid,
                "title": row.get("title", "").rstrip("."),
                "journal": row.get("fulljournalname") or row.get("source") or "",
                "pubDate": row.get("pubdate") or row.get("epubdate") or "",
                "authors": [a.get("name", "") for a in row.get("authors", [])[:12]],
            }
        )
    return rows


def reporter_grants_for_pi(last: str, fore: str) -> list[dict]:
    payload = {
        "criteria": {
            "pi_names": [{"last_name": last, "first_name": fore}],
            "org_states": ["CA"],
        },
        "offset": 0,
        "limit": 25,
    }
    time.sleep(REQUEST_DELAY_S)
    try:
        data = http_post_json(REPORTER_URL, payload)
    except Exception as exc:
        print(f"RePORTER skip {last}, {fore}: {exc}")
        return []
    rows: list[dict] = []
    for proj in data.get("results", []):
        pi = (proj.get("principal_investigators") or [{}])[0]
        rows.append(
            {
                "applId": proj.get("appl_id"),
                "projectNum": proj.get("project_num"),
                "title": proj.get("project_title") or "",
                "piName": pi.get("full_name") or f"{last}, {fore}",
                "activityCode": proj.get("activity_code") or "",
                "organization": (proj.get("organization") or {}).get("org_name") or "",
                "projectStartDate": proj.get("project_start_date") or "",
                "projectEndDate": proj.get("project_end_date") or "",
                "awardAmount": proj.get("award_amount"),
                "agencyCode": proj.get("agency_code") or "NIH",
                "url": f"https://reporter.nih.gov/project-details/{proj.get('appl_id')}"
                if proj.get("appl_id")
                else "",
            }
        )
    return rows


def iso_or_empty(value: str) -> date | None:
    if not value:
        return None
    try:
        return datetime.strptime(value[:10], "%Y-%m-%d").date()
    except ValueError:
        return None


def roster_match_ids(publication: dict) -> list[str]:
    matches = publication.get("rosterMatches") or []
    if matches:
        return [m["personId"] for m in matches if m.get("personId")]
    pid = publication.get("personId")
    return [pid] if pid else []


def count_unique_scholars_in_publications(publications: list[dict]) -> int:
    ids: set[str] = set()
    for pub in publications:
        ids.update(roster_match_ids(pub))
    return len(ids)


def build_keyword_scholar_index(publications: list[dict], *, limit: int = 10) -> list[dict]:
    pub_hits: dict[str, set[str]] = {}
    scholar_ids: dict[str, set[str]] = {}
    for pub in publications:
        pmid = pub.get("pmid") or ""
        people = roster_match_ids(pub)
        for kw in pub.get("matchedKeywords") or []:
            key = kw.strip().lower()
            if not key:
                continue
            pub_hits.setdefault(key, set()).add(pmid)
            scholar_ids.setdefault(key, set()).update(people)
    ranked = sorted(
        scholar_ids.keys(),
        key=lambda k: (-len(scholar_ids[k]), -len(pub_hits.get(k, set())), k),
    )
    rows: list[dict] = []
    for key in ranked[:limit]:
        rows.append(
            {
                "keyword": key,
                "uniqueScholars": len(scholar_ids[key]),
                "publicationCount": len(pub_hits.get(key, set())),
                "scholarPersonIds": sorted(scholar_ids[key]),
            }
        )
    return rows


def in_window(d: date | None, start: date, end: date) -> bool:
    if d is None:
        return False
    return start <= d <= end


def main() -> None:
    roster = load_json(ROSTER)
    keywords_doc = load_json(KEYWORDS)
    keywords = keyword_set(keywords_doc)

    today = date.today()
    month_start, month_end, month_label = previous_calendar_month(today)
    # On manual runs, also surface very recent items in current month for dashboard freshness.
    window_start = month_start
    window_end = max(month_end, today)

    existing_state = load_json(STATE) if STATE.exists() else {"seenPmids": [], "seenApplIds": []}
    seen_pmids = set(existing_state.get("seenPmids", []))
    seen_appl = set(existing_state.get("seenApplIds", []))

    publications_by_pmid: dict[str, dict] = {}
    grants_by_appl: dict[str, dict] = {}

    def merge_publication_match(
        pmid: str,
        row: dict,
        person: dict,
        matched_kw: list[str],
        *,
        is_new_month: bool,
        is_new_to_dashboard: bool,
    ) -> None:
        pid = person["id"]
        match = {
            "personId": pid,
            "personName": person["displayName"],
            "adrcCores": person.get("cores", []),
        }
        if pmid not in publications_by_pmid:
            publications_by_pmid[pmid] = {
                **row,
                "matchedKeywords": matched_kw[:8],
                "pubmedUrl": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/",
                "isNewThisMonth": is_new_month,
                "firstSeenOnDashboard": is_new_to_dashboard,
                "rosterMatches": [match],
                "personId": pid,
                "personName": person["displayName"],
                "adrcCores": person.get("cores", []),
            }
            return
        existing = publications_by_pmid[pmid]
        if not any(m["personId"] == pid for m in existing["rosterMatches"]):
            existing["rosterMatches"].append(match)
        merged_kw = sorted(
            {k.lower() for k in existing["matchedKeywords"]}
            | {k.lower() for k in matched_kw}
        )
        existing["matchedKeywords"] = merged_kw[:12]
        existing["isNewThisMonth"] = existing["isNewThisMonth"] or is_new_month

    for person in roster["people"]:
        pid = person["id"]
        last = person["lastName"]
        initial = person["initial"]
        fore = person["foreName"]

        pmid_set: set[str] = set()
        for search_last in pubmed_last_names_for_person(person):
            pmid_set.update(pubmed_ids_for_author(search_last, initial))
        pmids = list(pmid_set)
        for row in pubmed_summaries(pmids):
            pmid = row["pmid"]
            blob = f"{row['title']} {row['journal']}"
            matched_kw = text_matches_keywords(blob, keywords)
            if not matched_kw:
                continue
            pub_d = parse_pubmed_date(row["pubDate"])
            is_new_month = in_window(pub_d, window_start, window_end)
            merge_publication_match(
                pmid,
                row,
                person,
                matched_kw,
                is_new_month=is_new_month,
                is_new_to_dashboard=pmid not in seen_pmids,
            )

        for grant in reporter_grants_for_pi(last, fore):
            appl_id = str(grant.get("applId") or "")
            title_blob = grant.get("title") or ""
            if not text_matches_keywords(title_blob, keywords) and not any(
                token in title_blob.lower()
                for token in ("alzheimer", "dementia", "aging", "cognitive", "neurodegener")
            ):
                continue
            start_d = iso_or_empty(grant.get("projectStartDate") or "")
            is_new_month = in_window(start_d, month_start, month_end)
            key = appl_id or f"{grant.get('projectNum')}-{pid}"
            match = {
                "personId": pid,
                "personName": person["displayName"],
                "adrcCores": person.get("cores", []),
            }
            if key not in grants_by_appl:
                grants_by_appl[key] = {
                    **grant,
                    "personId": pid,
                    "personName": person["displayName"],
                    "adrcCores": person.get("cores", []),
                    "rosterMatches": [match],
                    "isNewThisMonth": is_new_month,
                    "firstSeenOnDashboard": bool(appl_id and appl_id not in seen_appl),
                }
            else:
                existing_g = grants_by_appl[key]
                if not any(m["personId"] == pid for m in existing_g.get("rosterMatches", [])):
                    existing_g.setdefault("rosterMatches", []).append(match)
                existing_g["isNewThisMonth"] = existing_g["isNewThisMonth"] or is_new_month

    publications = list(publications_by_pmid.values())
    for pub in publications:
        pmid = pub.get("pmid")
        if pmid:
            seen_pmids.add(pmid)
    publications.sort(key=lambda r: (r.get("pubDate") or "", r["title"]), reverse=True)
    grants = list(grants_by_appl.values())
    for grant in grants:
        appl_id = str(grant.get("applId") or "")
        if appl_id:
            seen_appl.add(appl_id)
    grants.sort(key=lambda r: r.get("projectStartDate") or "", reverse=True)

    keyword_scholar_index = build_keyword_scholar_index(publications, limit=10)

    payload = {
        "meta": {
            "lastSync": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "reportingMonth": month_label,
            "reportingMonthLabel": f"{month_start:%B %Y}",
            "windowStart": window_start.isoformat(),
            "windowEnd": window_end.isoformat(),
            "rosterSource": "data/reference/adrc/adrcPayrollRoster.json",
            "keywordsSource": "data/reference/adrc/adrcPublicationKeywords.json",
            "rosterCount": len(roster["people"]),
            "apis": "PubMed E-utilities · NIH RePORTER v2",
            "syncSchedule": "Daily GitHub Actions (08:00 UTC) · manual workflow_dispatch",
            "liveFeedPath": "public/data/adrcPublicationsGrants.json",
            "newPublicationsThisMonth": sum(1 for p in publications if p.get("isNewThisMonth")),
            "newGrantsThisMonth": sum(1 for g in grants if g.get("isNewThisMonth")),
            "totalPublicationsInFeed": len(publications),
            "totalGrantsInFeed": len(grants),
            "uniqueScholarsInPublicationFeed": count_unique_scholars_in_publications(
                publications
            ),
        },
        "publications": publications,
        "grants": grants,
        "keywordScholarIndex": keyword_scholar_index,
    }

    body = json.dumps(payload, indent=2) + "\n"
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(body, encoding="utf-8")
    PUBLIC_OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    PUBLIC_OUTPUT.write_text(body, encoding="utf-8")

    STATE.parent.mkdir(parents=True, exist_ok=True)
    STATE.write_text(
        json.dumps(
            {
                "seenPmids": sorted(seen_pmids),
                "seenApplIds": sorted(seen_appl),
                "updated": payload["meta"]["lastSync"],
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )

    print(
        f"Wrote {OUTPUT.name}: "
        f"{len(publications)} publications, {len(grants)} grants "
        f"(month {month_label})"
    )


if __name__ == "__main__":
    main()