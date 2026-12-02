"""Parse USC GeneScreen REDCap exports (DATA_LABELS with choice columns or legacy Ethnicity/Race)."""

from __future__ import annotations

import re
from datetime import date

CHOICE_SPECS = (
    ("Ethnicity/Race (choice=Hispanic or Latino)", "Hispanic or Latino"),
    ("Ethnicity/Race (choice=White)", "White"),
    ("Ethnicity/Race (choice=Black or African American)", "Black or African American"),
    ("Ethnicity/Race (choice=Asian)", "Asian"),
    ("Ethnicity/Race (choice=American Indian or Alaska Native)", "American Indian or Alaska Native"),
    ("Ethnicity/Race (choice=Native Hawaiian or Other Pacific Islander)", "Native Hawaiian or Other Pacific Islander"),
    ("Ethnicity/Race (choice=Other)", "Other"),
)


def _is_checked(value: str | None) -> bool:
    return (value or "").strip() in ("Checked", "1", "Yes")


def ethnicity_race_tokens(row: dict[str, str]) -> list[str]:
    legacy = (row.get("Ethnicity/Race") or "").strip()
    if legacy:
        return [part.strip() for part in legacy.split(",") if part.strip()]
    tokens: list[str] = []
    for field, label in CHOICE_SPECS:
        if _is_checked(row.get(field)):
            tokens.append(label)
    other_text = (row.get("Ethnicity/Race (Other)") or "").strip()
    if other_text and "Other" not in tokens:
        tokens.append("Other")
    return tokens


def ethnicity_race_text(row: dict[str, str]) -> str:
    return ", ".join(ethnicity_race_tokens(row))


def ethnicity_bucket(row: dict[str, str]) -> str:
    """Dashboard chart bucket (Hispanic-first display categories)."""
    text = ethnicity_race_text(row).lower()
    if not text:
        return "Unknown"
    if "hispanic" in text or "latino" in text:
        return "Hispanic"
    if "black" in text or "african american" in text:
        return "Black"
    if "asian" in text and "white" not in text and "hispanic" not in text:
        return "Asian"
    if text == "white" or (text.startswith("white") and "," not in text):
        return "White"
    if "white" in text and "hispanic" not in text and "black" not in text and "asian" not in text:
        return "White"
    return "Other"


def export_pull_date_from_filename(filename: str) -> str | None:
    match = re.search(r"_(\d{4}-\d{2}-\d{2})_", filename)
    if not match:
        return None
    return match.group(1)


def export_pull_label(filename: str, fallback_iso: str | None = None) -> str:
    pulled = export_pull_date_from_filename(filename)
    if pulled:
        return pulled
    return fallback_iso or date.today().isoformat()