#!/usr/bin/env python3
"""Aggregate GeneScreen REDCap registry export for dashboard YTD recruitment."""

from __future__ import annotations

import csv
import json
from collections import Counter
from datetime import date, datetime
from pathlib import Path

from genescreen_redcap_utils import ethnicity_bucket, export_pull_label
from redcap_csv_utils import parse_timestamp

ROOT = Path(__file__).resolve().parent.parent
REDCAP_DIR = ROOT / "data" / "redcap"
OUTPUT = ROOT / "src/data/geneScreenYtd.json"
PKG_PATH = ROOT / "src/data/rpprDataPackage.json"


def load_reporting_window() -> tuple[date, date, str]:
    pkg = json.loads(PKG_PATH.read_text(encoding="utf-8"))
    ytd = pkg["reportingPeriodSummary"]
    start = date.fromisoformat(ytd["startDate"])
    end = date.fromisoformat(ytd["endDate"])
    return start, end, ytd["label"]


def latest_genescreen_csv() -> Path:
    matches = sorted(REDCAP_DIR.glob("USCGeneScreenRegistr*.csv"))
    if not matches:
        raise FileNotFoundError(f"No GeneScreen CSV in {REDCAP_DIR}")
    return max(matches, key=lambda p: p.stat().st_mtime)


def field_date(raw: str | None) -> date | None:
    ts = parse_timestamp(raw)
    if ts is None:
        return None
    return ts.date()


def membership_date(row: dict[str, str]) -> date | None:
    return field_date(row.get("Membership Timestamp"))


def consent_date(row: dict[str, str]) -> date | None:
    return field_date(row.get("Consent Date"))


def in_calendar_window(d: date | None, start: date, end: date) -> bool:
    if d is None:
        return False
    return start <= d <= end


def is_complete(row: dict[str, str]) -> bool:
    return (row.get("Complete?") or "").strip() == "Complete"


def has_genotype(row: dict[str, str]) -> bool:
    return bool((row.get("Genotype") or "").strip())


def apoe4_carrier(genotype: str) -> bool:
    g = (genotype or "").lower()
    return "ε4" in g or "e4" in g or "/4" in g or "4/" in g


def chart_rows(counter: Counter[str], order: list[str]) -> list[dict[str, int | str]]:
    return [{"label": label, "count": counter.get(label, 0)} for label in order if counter.get(label, 0)]


def main() -> None:
    start, end, label = load_reporting_window()
    source = latest_genescreen_csv()
    with source.open(newline="", encoding="utf-8-sig") as handle:
        all_rows = list(csv.DictReader(handle))

    complete_rows = [r for r in all_rows if is_complete(r)]

    members_in_period = [
        r for r in all_rows if in_calendar_window(membership_date(r), start, end)
    ]
    consents_in_period = [
        r for r in all_rows if in_calendar_window(consent_date(r), start, end)
    ]

    # Primary RPPR cohort: fully enrolled members (membership date in window; genotype present).
    members_chart_cohort = [r for r in members_in_period if has_genotype(r)]

    eth = Counter(ethnicity_bucket(r) for r in members_chart_cohort)
    sex = Counter(
        (r.get("Sex ") or r.get("Sex") or "").strip() or "Unknown"
        for r in members_chart_cohort
    )
    carriers = sum(1 for r in members_chart_cohort if apoe4_carrier(r.get("Genotype", "")))
    non_carriers = len(members_chart_cohort) - carriers

    eth_all = Counter(ethnicity_bucket(r) for r in complete_rows)
    sex_all = Counter(
        (r.get("Sex ") or r.get("Sex") or "").strip() or "Unknown" for r in complete_rows
    )
    apoe4_all = sum(1 for r in complete_rows if apoe4_carrier(r.get("Genotype", "")))
    eth_order = ["Hispanic", "White", "Black", "Asian", "Other", "Unknown"]

    new_members = len(members_in_period)
    consents = len(consents_in_period)

    payload = {
        "lastUpdated": datetime.now().strftime("%Y-%m-%d"),
        "reportingPeriodLabel": label,
        "startDate": start.isoformat(),
        "endDate": end.isoformat(),
        "sourceFile": source.name,
        "exportPullDate": export_pull_label(source.name),
        "definitions": {
            "newMembersInReportingPeriod": (
                "Calendar Membership Timestamp in reporting window. "
                "Member = on registry once APOE genotype is recorded (may still be Incomplete? in REDCap)."
            ),
            "consentsInReportingPeriod": (
                "Calendar Consent Date in reporting window (all export rows, including not Complete?)."
            ),
            "registrySnapshotMembersComplete": (
                "All Complete? records in the export (cumulative registry snapshot)."
            ),
        },
        "newMembersInReportingPeriod": new_members,
        "consentsInReportingPeriod": consents,
        "membershipDateField": "Membership Timestamp",
        "consentDateField": "Consent Date",
        # Deprecated aliases (do not use for reporting):
        "newMembersByConsentDate": consents,
        "onlineEnrollmentsByMembershipTimestamp": new_members,
        "ethnicity": chart_rows(eth, eth_order),
        "gender": chart_rows(sex, ["Male", "Female"]),
        "apoe4": [
            {"label": "APOE4 carrier", "count": carriers},
            {"label": "Non-carrier", "count": non_carriers},
        ],
        "registrySnapshot": {
            "membersComplete": len(complete_rows),
            "males": sex_all.get("Male", 0),
            "females": sex_all.get("Female", 0),
            "apoe4Carriers": apoe4_all,
            "ethnicity": chart_rows(eth_all, eth_order),
            "gender": chart_rows(sex_all, ["Male", "Female"]),
            "apoe4": [
                {"label": "APOE4 carrier", "count": apoe4_all},
                {"label": "Non-carrier", "count": len(complete_rows) - apoe4_all},
            ],
            "note": "All Complete? records in source CSV (cumulative REDCap export, not RPPR 668).",
        },
    }

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUTPUT.relative_to(ROOT)}")
    print(
        f"  Registry complete n={len(complete_rows)} · "
        f"new members (membership date) n={new_members} · "
        f"consents n={consents} · {source.name}",
    )


if __name__ == "__main__":
    main()