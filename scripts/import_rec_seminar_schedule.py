#!/usr/bin/env python3
"""Import Zaha REC seminar schedule xlsx → 2026-2027 block in recSpeakerSeries.json."""

from __future__ import annotations

import csv
import json
import re
import subprocess
import tempfile
from datetime import datetime, timezone
from pathlib import Path

from project_paths import ROOT, SRC_DATA

REC_DB_SPEAKERS = (
    ROOT.parent.parent
    / "REC_Database"
    / "REC_SpeakerSeries"
    / "data"
    / "speakers.json"
)
XLSX = ROOT / "data/reference/rec/ADRC_REC_Seminar_Schedule_2026-2027.xlsx"
OUTPUT = SRC_DATA / "recSpeakerSeries.json"
ACADEMIC_YEAR = "2026-2027"
SHEET = "Seminar Schedule"

EMAIL_IN_PARENS = re.compile(r"\(([^)]+@[^)]+)\)")
DATE_FMT = re.compile(
    r"^([A-Za-z]{3}),\s+([A-Za-z]{3})\s+(\d{1,2}),\s+(\d{4})$"
)
MONTHS = {
    "Jan": 1,
    "Feb": 2,
    "Mar": 3,
    "Apr": 4,
    "May": 5,
    "Jun": 6,
    "Jul": 7,
    "Aug": 8,
    "Sep": 9,
    "Oct": 10,
    "Nov": 11,
    "Dec": 12,
}


def xlsx_to_csv(path: Path, sheet: str) -> str:
    if not path.is_file():
        raise FileNotFoundError(path)
    result = subprocess.run(
        ["npx", "--yes", "xlsx-cli", "-s", sheet, str(path)],
        check=True,
        capture_output=True,
        text=True,
        cwd=ROOT,
    )
    return result.stdout


def parse_display_date(raw: str) -> str | None:
    raw = (raw or "").strip().strip('"')
    m = DATE_FMT.match(raw)
    if not m:
        return None
    month = MONTHS.get(m.group(2))
    if not month:
        return None
    day = int(m.group(3))
    year = int(m.group(4))
    return f"{year:04d}-{month:02d}-{day:02d}"


def parse_speaker_cell(raw: str) -> tuple[str, str]:
    text = (raw or "").strip()
    if not text:
        return "Open slot", ""
    email_m = EMAIL_IN_PARENS.search(text)
    email = email_m.group(1).strip() if email_m else ""
    if email_m:
        name = text[: email_m.start()].strip()
        rest = text[email_m.end() :].strip()
        if rest.lower().startswith("plus"):
            name = f"{name} {rest}".strip()
    else:
        name = text
    name = re.sub(r"\s+", " ", name).strip(" ,")
    if name.lower().startswith("holiday"):
        return name, ""
    return name or "Open slot", email


def infer_affiliation(email: str, name: str) -> tuple[str, str]:
    if not email:
        if name.startswith("Holiday"):
            return "", ""
        return "", ""
    domain = email.split("@")[-1].lower()
    if domain.endswith("usc.edu"):
        return "USC", "Internal"
    return domain.split(".")[0].upper(), "External"


def entry_from_row(
    row: dict[str, str], index: int, prior_by_date: dict[str, dict]
) -> dict:
    iso = parse_display_date(row.get("Date", ""))
    if not iso:
        raise ValueError(f"Bad date: {row.get('Date')!r}")
    semester = (row.get("Semester") or "").strip()
    status = (row.get("Status") or "Open").strip() or "Open"
    topic = (row.get("Topic") or "").strip()
    notes = (row.get("Notes") or "").strip()
    name, email = parse_speaker_cell(row.get("Speaker", ""))
    if status.lower() == "open" and name == "Open slot":
        pass
    elif status.lower() == "holiday" or name.startswith("Holiday"):
        status = "Holiday"
    affiliation, speaker_type = infer_affiliation(email, name)

    entry: dict = {
        "id": f"{ACADEMIC_YEAR}-{index}",
        "name": name,
        "email": email,
        "date": iso,
        "title": topic or "Topic TBD",
        "talkType": "",
        "status": status,
        "semester": semester,
        "affiliation": affiliation,
        "speakerType": speaker_type,
    }
    if notes:
        entry["notes"] = notes

    prior = prior_by_date.get(iso)
    if prior:
        for key in (
            "title",
            "talkType",
            "attendance",
            "professionalTitle",
            "meetingLink",
            "zoomPasscode",
            "meetingTime",
            "flyerBio",
        ):
            if key not in prior:
                continue
            if key == "title" and topic:
                entry["title"] = topic
            elif key == "title" and entry["title"] == "Topic TBD" and prior.get("title"):
                entry["title"] = prior["title"]
            elif key != "title":
                entry[key] = prior[key]
    return entry


def read_schedule_rows(csv_text: str) -> list[dict[str, str]]:
    lines = csv_text.splitlines()
    header_idx = None
    for i, line in enumerate(lines):
        if line.startswith("Date,") or ",Date," in line:
            header_idx = i
            break
    if header_idx is None:
        raise ValueError("Could not find Date header in seminar export")
    reader = csv.DictReader(lines[header_idx:])
    rows = []
    for row in reader:
        if not any((v or "").strip() for v in row.values()):
            continue
        if not (row.get("Date") or "").strip():
            continue
        rows.append({k: (v or "").strip() for k, v in row.items()})
    return rows


def years_from_rec_database() -> tuple[dict, dict]:
    if not REC_DB_SPEAKERS.is_file():
        if OUTPUT.is_file():
            data = json.loads(OUTPUT.read_text(encoding="utf-8"))
            return data.get("years") or {}, {}
        return {}, {}
    payload = json.loads(REC_DB_SPEAKERS.read_text(encoding="utf-8"))
    meta = payload.pop("_meta", {})
    years = {
        year: block
        for year, block in payload.items()
        if isinstance(block, dict) and "entries" in block
    }
    return years, meta


def main() -> None:
    csv_text = xlsx_to_csv(XLSX, SHEET)
    rows = read_schedule_rows(csv_text)
    years, db_meta = years_from_rec_database()
    if not years and OUTPUT.is_file():
        years = json.loads(OUTPUT.read_text(encoding="utf-8")).get("years") or {}
    prior_year = years.get(ACADEMIC_YEAR) or {}
    prior_entries = prior_year.get("entries") or []
    prior_by_date = {e["date"]: e for e in prior_entries if e.get("date")}

    entries = [
        entry_from_row(row, i, prior_by_date) for i, row in enumerate(rows, start=1)
    ]

    years[ACADEMIC_YEAR] = {
        "label": "ADRC REC 2026-2027",
        "entries": entries,
    }

    out = {
        "source": str(REC_DB_SPEAKERS.relative_to(ROOT.parent.parent))
        if REC_DB_SPEAKERS.is_file()
        else str(XLSX.relative_to(ROOT)),
        "seminarScheduleXlsx": str(XLSX.relative_to(ROOT)),
        "syncedAt": datetime.now(timezone.utc).isoformat(),
        "lastUpdated": db_meta.get("lastUpdated")
        or datetime.now(timezone.utc).isoformat(),
        "scheduleMaintainer": "Zaha · ADRC REC Seminar Schedule xlsx",
        "years": years,
    }

    OUTPUT.write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    print(
        f"Wrote {OUTPUT.relative_to(ROOT)} · {ACADEMIC_YEAR}: {len(entries)} sessions "
        f"(from {XLSX.name})"
    )


if __name__ == "__main__":
    main()