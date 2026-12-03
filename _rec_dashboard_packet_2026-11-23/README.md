# REC dashboard packet (2026-11-23)

Everything related to the REC section of the Clinical Core dashboard, plus upstream sources.

## Live sites / tools
- Speaker series site: https://husseinyassinemd.github.io/adrc-rec-speaker-series/
- Local source repo: `~/Desktop/CPBH/REC_Database/REC_SpeakerSeries/`
- Faculty/roster workflow: `~/Desktop/CPBH/REC_Faculty_Workflow/` (README in dashboard points here)

## What the dashboard uses today
| Piece | Source → dashboard JSON | Coverage now |
|---|---|---|
| Speaker series schedule | `speakers.json` → `recSpeakerSeries.json` | Auto-picks **current** academic year (**2026–2027**, Sept→). Spring 2026 is in **2025–2026** year block. |
| Zoom attendance | `meeting-attendance.csv` → `recMeetingAttendance.json` | **2026-09-18 → 2026-11-06 only** (no spring) |
| Scholars / faculty / programs | CSVs in `data/reference/rec/` → `recRoster.json` | Manual roster tables |

## Folder contents
- `01_dashboard_data/` — JSON the app reads + Rec UI components + sync scripts
- `02_source_csvs_zoom/` — editable CSVs + Zoom export
- `03_screenshots/` — REC dashboard screenshot
- `04_upstream_speaker_series/` — canonical `speakers.json` + schedule pptx
- `05_roster_workflow_notes/` — faculty workflow extras
- `06_metrics_docs/` — REC Core metrics / RPPR docs

## How to refresh after Sahar sends spring Zoom headcounts
1. Add spring attendance rows to `data/reference/rec/meeting-attendance.csv` (ISO dates + Participants counts).
2. Run:
   - `python3 scripts/aggregate_rec_speaker_series.py`
   - `python3 scripts/aggregate_rec_roster.py`  (or `npm run sync:rec`)
3. Dashboard schedule window is already **calendar YTD from Jan 1, 2026** (spring 2025–2026 + fall 2026–2027). Sessions without Zoom headcount show — in the table.
