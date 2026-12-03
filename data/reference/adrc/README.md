# ADRC publications & grants (monthly sync)

Roster and keywords from **ADRC Publications Authors Key words 1.docx** (Y6 RPPR themes + executive leadership / other personnel).

| File | Purpose |
|------|---------|
| `adrcPayrollRoster.json` | 31 ADRC personnel for PubMed + NIH RePORTER lookups |
| `adrcPublicationKeywords.json` | Topic filters aligned to RPPR keyword lists |

Refresh dashboard JSON:

```bash
npm run sync:adrc-pubs-grants
```

Optional env (recommended for NCBI rate limits):

- `NCBI_EMAIL` — contact email for E-utilities
- `NCBI_API_KEY` — optional [NCBI API key](https://www.ncbi.nlm.nih.gov/account/settings/)

Monthly automation: `.github/workflows/adrc-pubs-grants-monthly.yml` (1st of each month UTC).

Dashboard JSON includes `keywordScholarIndex` (top topics × unique roster scholars vs unique papers) and `rosterMatches` per publication when multiple roster members match the same PMID.