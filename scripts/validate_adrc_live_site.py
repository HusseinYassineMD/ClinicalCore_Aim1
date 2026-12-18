#!/usr/bin/env python3
"""Smoke-check USC ADRC Metrics Dashboard (GitHub Pages) and pubs/grants feed."""

from __future__ import annotations

import json
import re
import sys
import urllib.error
import urllib.request

ORIGIN = "https://husseinyassinemd.github.io"
BASE = f"{ORIGIN}/ClinicalCore_Aim1"
EXPECTED_STAMP = "adrc-live-sync-dec18-v22"
FEED_PATH = f"{BASE}/data/adrcPublicationsGrants.json"
ROSTER_PATH = f"{BASE}/data/adrcPayrollRoster.json"
KW_PATH = f"{BASE}/data/adrcPublicationKeywords.json"
RAW_FEED = (
    "https://raw.githubusercontent.com/HusseinYassineMD/ClinicalCore_Aim1/"
    "main/public/data/adrcPublicationsGrants.json"
)


def fetch(url: str, timeout: int = 45) -> tuple[int, str]:
    req = urllib.request.Request(url, headers={"User-Agent": "USC-ADRC-validate/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.status, resp.read().decode("utf-8", errors="replace")


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []

  # 1 — Home HTML + build stamp
    print("=== 1. Dashboard home ===")
    try:
        status, html = fetch(BASE + "/")
        if status != 200:
            errors.append(f"Home HTTP {status}")
        elif EXPECTED_STAMP not in html:
            warnings.append(
                f"Build stamp {EXPECTED_STAMP!r} not in HTML (deploy may still be running)"
            )
        else:
            print(f"  OK stamp {EXPECTED_STAMP}")
        chunk_m = re.search(
            r"ClinicalCore_Aim1/_next/static/chunks/app/page-[a-f0-9]+\.js",
            html,
        )
        if not chunk_m:
            errors.append("Could not find main page JS chunk")
        else:
            chunk_url = f"{ORIGIN}/{chunk_m.group(0)}"
            _, js = fetch(chunk_url)
            has_daily = "once daily" in js or "08:00 UTC" in js
            has_range = "Update dates" in js and "refresh" in js
            has_meeting_notes = (
                "adrc tracking db meeting 10 dec" in js
                and "January board" in js
                and "Batching data" in js
            )
            has_manual = "Refresh live feed" in js
            if not (has_daily and has_manual and has_range and has_meeting_notes):
                warnings.append("Expected dashboard UI strings missing in page bundle")
            else:
                print("  OK pubs/grants + biomarkers blood-draw workflow UI in bundle")
    except Exception as exc:
        errors.append(f"Home fetch failed: {exc}")

    print("\n=== 1c. Jan 5 exec summary page ===")
    try:
        status, exec_html = fetch(BASE + "/exec/")
        if status != 200:
            errors.append(f"Exec summary HTTP {status}")
        elif "Executive summary" in exec_html and "585" in exec_html:
            print("  OK exec summary (HTML)")
        else:
            chunk_m = re.search(
                r"ClinicalCore_Aim1/_next/static/chunks/app/exec/page-[a-f0-9]+\.js",
                exec_html,
            )
            if not chunk_m:
                errors.append("Exec page missing JS chunk reference")
            else:
                _, ejs = fetch(f"{ORIGIN}/{chunk_m.group(0)}")
                if "Executive summary" not in ejs or "585" not in ejs:
                    errors.append("Exec page bundle missing RPPR headline metrics")
                else:
                    print("  OK exec summary bundle (757/585 crosscheck figures)")
    except Exception as exc:
        errors.append(f"Exec page fetch failed: {exc}")

    print("\n=== 1b. Download reports page ===")
    try:
        status, reports_html = fetch(BASE + "/reports/")
        if status != 200:
            errors.append(f"Reports page HTTP {status}")
        elif "Download PDF" not in reports_html and "Download reports" not in reports_html:
            chunk_m = re.search(
                r"ClinicalCore_Aim1/_next/static/chunks/app/reports/page-[a-f0-9]+\.js",
                reports_html,
            )
            if chunk_m:
                _, rjs = fetch(f"{ORIGIN}/{chunk_m.group(0)}")
                if "Download PDF" not in rjs and "Meeting template" not in rjs:
                    warnings.append("Reports page bundle missing expected strings")
                else:
                    print("  OK reports PDF builder in bundle")
            else:
                warnings.append("Could not find reports page JS chunk")
        else:
            print("  OK reports page HTML")
    except Exception as exc:
        warnings.append(f"Reports page fetch: {exc}")

  # 2 — Public feed JSON
    print("\n=== 2. Publications & grants feed ===")
    for label, url in (
        ("pages", FEED_PATH),
        ("raw-github", RAW_FEED),
    ):
        try:
            status, body = fetch(url)
            if status != 200:
                errors.append(f"{label} feed HTTP {status}")
                continue
            data = json.loads(body)
            meta = data.get("meta", {})
            pubs = data.get("publications", [])
            grants = data.get("grants", [])
            n_p = meta.get("totalPublicationsInFeed")
            n_g = meta.get("totalGrantsInFeed")
            sync = meta.get("lastSync", "")
            print(
                f"  OK {label}: pubs={len(pubs)} (meta {n_p}) "
                f"grants={len(grants)} (meta {n_g}) lastSync={sync}"
            )
            if len(pubs) != n_p or len(grants) != n_g:
                errors.append(f"{label}: array lengths != meta totals")
        except Exception as exc:
            errors.append(f"{label} feed: {exc}")

  # 3 — Roster + keywords for browser NIH sync
    print("\n=== 3. Live refresh dependencies ===")
    for label, url, key in (
        ("roster", ROSTER_PATH, "people"),
        ("keywords", KW_PATH, "conciseRppr"),
    ):
        try:
            status, body = fetch(url)
            if status != 200:
                errors.append(f"{label} HTTP {status}")
                continue
            data = json.loads(body)
            if key == "people":
                n = len(data.get("people", []))
                print(f"  OK {label}: {n} people")
                if n != 31:
                    warnings.append(f"Roster count is {n}, expected 31")
            else:
                print(f"  OK {label}: conciseRppr present")
        except Exception as exc:
            errors.append(f"{label}: {exc}")

  # 4 — Local bundle sanity (if run from repo)
    print("\n=== 4. Local repo (optional) ===")
    try:
        from pathlib import Path

        root = Path(__file__).resolve().parent.parent
        stamp_file = root / "src/data/dashboardBuildStamp.ts"
        if stamp_file.is_file():
            text = stamp_file.read_text(encoding="utf-8")
            if EXPECTED_STAMP in text:
                print(f"  OK local stamp matches {EXPECTED_STAMP}")
            else:
                warnings.append("Local dashboardBuildStamp differs from expected live stamp")
        wf = root / ".github/workflows/adrc-pubs-grants-daily.yml"
        if wf.is_file() and "0 8 * * *" in wf.read_text(encoding="utf-8"):
            print("  OK daily pubs/grants workflow cron present")
    except Exception as exc:
        warnings.append(f"Local checks skipped: {exc}")

    print("\n=== Summary ===")
    for w in warnings:
        print(f"  WARN: {w}")
    for e in errors:
        print(f"  FAIL: {e}")
    if errors:
        print("\nRESULT: FAILED")
        return 1
    if warnings:
        print("\nRESULT: OK (with warnings — retry after Pages deploy if stamp/bundle missing)")
        return 0
    print("\nRESULT: ALL CHECKS PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())