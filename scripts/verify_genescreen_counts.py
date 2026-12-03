#!/usr/bin/env python3
"""Cross-check GeneScreen JSON against latest REDCap CSV (fail on mismatch)."""

from __future__ import annotations

import csv
import json
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REDCAP_DIR = ROOT / "data" / "redcap"
JSON_PATH = ROOT / "src/data/geneScreenYtd.json"
INCL_PATH = ROOT / "src/data/registryInclusionEnrollment.json"

sys.path.insert(0, str(ROOT / "scripts"))
from aggregate_genescreen_ytd import (  # noqa: E402
    has_genotype,
    in_calendar_window,
    is_complete,
    latest_genescreen_csv,
    load_reporting_window,
    membership_date,
)


def main() -> None:
    start, end, _ = load_reporting_window()
    source = latest_genescreen_csv()
    with source.open(newline="", encoding="utf-8-sig") as handle:
        rows = list(csv.DictReader(handle))

    members = [
        r
        for r in rows
        if in_calendar_window(membership_date(r), start, end) and has_genotype(r)
    ]
    complete = [r for r in rows if is_complete(r)]
    ysd = json.loads(JSON_PATH.read_text(encoding="utf-8"))
    incl = json.loads(INCL_PATH.read_text(encoding="utf-8"))

    checks = [
        ("newMembersInReportingPeriod", ysd["newMembersInReportingPeriod"], len(members)),
        ("registrySnapshot.membersComplete", ysd["registrySnapshot"]["membersComplete"], len(complete)),
        ("inclusion geneScreenYtd.total", incl["geneScreenYtd"]["total"], len(members)),
        ("ethnicity chart sum", sum(x["count"] for x in ysd["ethnicity"]), len(members)),
        ("gender chart sum", sum(x["count"] for x in ysd["gender"]), len(members)),
        ("apoe chart sum", sum(x["count"] for x in ysd["apoe4"]), len(members)),
        ("no consentsInReportingPeriod in JSON", "consentsInReportingPeriod" not in ysd, True),
    ]
    failed = []
    for name, got, want in checks:
        if got != want:
            failed.append((name, got, want))
    if failed:
        for name, got, want in failed:
            print(f"FAIL {name}: got {got!r} want {want!r}")
        raise SystemExit(1)
    print(f"PASS GeneScreen verify · {source.name} · members={len(members)} · registry={len(complete)}")


if __name__ == "__main__":
    main()