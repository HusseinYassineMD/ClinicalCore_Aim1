# USC ADRC · REDCap referral fields (reference)

**Saved:** 2026-10-20 · For when participant-tracking / recruitment REDCap exports arrive.

**Not the same as the dashboard today:** Metrics → Recruitment → **ADRC column** → **“Referral source (NACC A1)”** uses James harmonized **`refersc`** on `UDS_longitudinal_harmonized.csv` (NACC Form A1 codes 1–6, 8, 9). The REDCap fields below are **operational / permission-to-contact** and **USC referral category** — wire separately when exports are available.

---

## 1. ADRC core that obtained permission to contact

Single choice (radio).

| Option |
|--------|
| ORE (Aranda) |
| ORE (Yassine) |
| Clinical Core - Team A (Schneider) |
| Clinical Core - Team B (Chui/Joe) |
| Clinical Core - Team C (Ringman) |
| Other - Specify |

---

## 2. NACC principal referral source (`refersc` — same code set as harmonized UDS)

Use when REDCap stores NACC-aligned codes (matches dashboard `REFERSC_LABELS` in `scripts/aggregate_rppr_data_package.py`):

| Code | Label |
|------|--------|
| 1 | Self-referral |
| 2 | Non-professional contact (spouse/partner, relative, friend, coworker, etc.) |
| 3 | ADC participant referral |
| 4 | ADC clinician, staff, or investigator referral |
| 5 | Nurse, doctor, or other health care provider |
| 6 | Other research study clinician/staff/investigator (non-ADC; e.g., ADNI, WHI) |
| 8 | Other |
| 9 | Unknown |

*(No code 7 in NACC.)*

---

## 3. Referral Source Category

Multi-select checkboxes (pick primary / reporting rule TBD with Clinical Core). Options on form:

- Genescreen
- Batey participant appreciation day
- Verdugo Hills Brain Health Forum
- Website
- Social Media
- Brochure/Flyer
- Magazine
- Newspaper
- Radio
- TV
- Mail
- Email
- Health Fair/Event
- Presentations
- USC clinic patient (Memory and Aging Center)
- ADRC clinical staff
- Non-USC MD
- Community/Partner Organizations
- USC Organizations or staff
- ADRC Referral (Rancho de Los Amigos, Huntington Medical Research Institutes)
- Clinical trial/referral center
- Registry (specify)
- Research Participant
- Family member
- Friend
- Self
- Unknown (Cannot remember)

Form note: use **primary** source when multiple are listed (for NIH reports).

---

## When REDCap CSV lands

1. Drop export under `data/redcap/` (see `data/README.md`).
2. Identify column names for the three fields above in the export dictionary.
3. Decide mapping: replace vs supplement **NACC A1 `refersc`** chart on the dashboard (requires product decision with Tiffany / Data Core).
4. Re-read this file before changing `aggregate_rppr_data_package.py` or ADRC `chartSlots`.
