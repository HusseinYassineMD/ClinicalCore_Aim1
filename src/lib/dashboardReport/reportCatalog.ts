import type { ReportSectionDef } from "./types";

export const REPORT_SECTIONS: ReportSectionDef[] = [
  {
    id: "meeting-template",
    label: "Meeting template · changes since prior RPPR",
    description:
      "GeneScreen, active ADRC, autopsies, SCAN / CLARiTI, and new publications — current black YTD vs last RPPR period.",
    defaultSelected: false,
  },
  {
    id: "monthly-snapshot",
    label: "Monthly meeting snapshot",
    description:
      "Month-over-month metrics, upcoming REC / ORE / funding, and your budget $ lines (save on this page first).",
    defaultSelected: true,
  },
  {
    id: "recruitment-genescreen",
    label: "Recruitment · GeneScreen",
    description: "Registry total, new members, demographics snapshot.",
    defaultSelected: false,
  },
  {
    id: "recruitment-adrc",
    label: "Recruitment · ADRC UDS",
    description: "Participants with visit, initial evals, follow-up modes.",
    defaultSelected: false,
  },
  {
    id: "demographics-active",
    label: "Demographics · Active participants (N=585)",
    description: "Harmonized Table 1 body for active ADRC.",
    defaultSelected: false,
  },
  {
    id: "neuropath",
    label: "Neuropathology · BRS autopsy",
    description: "Enrollment, new consents, deaths, autopsies.",
    defaultSelected: false,
  },
  {
    id: "imaging",
    label: "Imaging · USC SCAN & CLARiTI",
    description: "RPPR admin YTD participants and modality progress.",
    defaultSelected: false,
  },
  {
    id: "biomarkers",
    label: "Biomarkers",
    description: "Biofluid collection (Abhay Jan–Sep), NCRAD assays, buffy inventory YTD.",
    defaultSelected: false,
  },
  {
    id: "publications",
    label: "Publications · new this reporting month",
    description: "PubMed matches flagged new in the current sync window.",
    defaultSelected: false,
  },
  {
    id: "specimen-sharing",
    label: "Specimen sharing · REDCap",
    description: "Biofluid and neurobank requests in the YTD window.",
    defaultSelected: false,
  },
  {
    id: "rec",
    label: "REC · seminar attendance",
    description: "Zoom attendance totals through latest Sahar report.",
    defaultSelected: false,
  },
];

export const BLACK_YTD_LABEL = "1/1/2026 – 10/16/2026 (black · dashboard lock)";
export const PRIOR_RPPR_LABEL =
  "7/1/2025 – 12/31/2025 (last RPPR extract · green reference)";