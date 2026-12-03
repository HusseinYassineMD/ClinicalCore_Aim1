# GeneScreen metrics — data dictionary (dashboard)

**Source instrument:** REDCap project `USCGeneScreenRegistr` (labeled export).  
**Maintenance:** drop CSV in `data/redcap/USCGeneScreenRegistr*.csv` → `npm run sync:redcap` (genescreen part runs in `aggregate_genescreen_ytd.py`).

## Reporting window

Fixed in `src/data/rpprDataPackage.json` → `reportingPeriodSummary` (currently **1/1/2026 – 10/16/2026**).  
Calendar **inclusive** dates (not time-of-day).

## Terms

| Dashboard label | REDCap field | Definition | Typical filter |
|-----------------|--------------|------------|----------------|
| **Total members** (registry headline) | `Complete?` = Complete | Everyone fully marked Complete in the export (cumulative snapshot). | No date filter |
| **New members** (reporting period) | **`Membership Timestamp`** | **Membership date** — person is on the member registry once APOE genotype is recorded (per GeneScreen ops). Matches Adrienne Mackay hand-check: calendar date in reporting window, **n=92** on Dec 2026 export. | Calendar date in reporting window; non-empty `Genotype` for charts |
| **Consents** (not on dashboard) | **`Consent Date`** | Internal QA only — more people consent than become members. | Not shown on the public dashboard |
| Charts (new members toggle) | Same as new members | Ethnicity / sex / APOE4 among **new members** cohort above. | Membership date in window + non-empty `Genotype` |

## Fields used from export

| Column | Use |
|--------|-----|
| `Consent Date` | Reference consent count only |
| `Membership Timestamp` | **Primary** period member count |
| `Genotype` | APOE4 charts; membership implies genotype recorded |
| `Complete?` | Cumulative registry total only |
| `Sex ` / `Sex` | Demographics |
| Ethnicity/Race (choice columns or legacy `Ethnicity/Race`) | Ethnicity charts |

## Hand-check example (export `…2026-12-02_1712.csv`, window through 10/16/2026)

- **New members** (membership date in window): **92**
- Complete? in export (**total registry** headline): **757**
- Consent Date in window (QA / not displayed): 74

## REDCap API (future)

Labeled CSV exports are a snapshot. Adrienne has requested **REDCap API** for nearer–real-time pulls. Requires project URL, API token, and field list sign-off. Not wired in this repo yet.

## Changelog

- **2026-12-02:** Switched primary reporting from Consent Date to Membership Timestamp per GeneScreen ops (Adrienne Mackay).