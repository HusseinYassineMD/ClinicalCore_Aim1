import geneScreenYtd from "@/data/geneScreenYtd.json";
import table1HarmonizedActiveSnapshot from "@/data/table1HarmonizedActiveSnapshot.json";
import brsRpprTableDataCore from "@/data/brsRpprTableDataCore2026.json";
import rpprAdminCrosscheck from "@/data/rpprAdminCrosscheckDec2026.json";
import rpprMetrics from "@/data/rpprMetrics.json";
import rpprDataPackage from "@/data/rpprDataPackage.json";
import adrcPublicationsGrants from "@/data/adrcPublicationsGrants.json";
import type { RpprDataPackage } from "@/types/dataPackage";
import {
  BLACK_YTD_LABEL,
  PRIOR_RPPR_LABEL,
} from "@/lib/dashboardReport/reportCatalog";
import type { ReportBlock } from "@/lib/dashboardReport/types";

const pkg = rpprDataPackage as RpprDataPackage;
const ytd = pkg.reportingPeriodSummary;

export const EXEC_MEETING = {
  dateIso: "2026-01-05",
  title: "First executive meeting",
  headline:
    "One summary — RPPR headline metrics everyone reads (not separate core write-ups).",
} as const;

function brsRow(id: string): number | null {
  const row = brsRpprTableDataCore.rows.find((r) => r.id === id);
  return row?.participants ?? null;
}

function formatDelta(current: number, prior: number): string {
  const d = current - prior;
  if (d === 0) return "0";
  return d > 0 ? `+${d}` : String(d);
}

function fmt(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "—";
  return String(n);
}

export interface ExecMetricRow {
  id: string;
  label: string;
  current: string;
  prior: string;
  change: string;
  note?: string;
}

export interface ExecSummaryPillar {
  id: string;
  title: string;
  blurb: string;
  rows: ExecMetricRow[];
}

export interface RpprExecSummary {
  meeting: typeof EXEC_MEETING;
  currentPeriodLabel: string;
  priorPeriodLabel: string;
  preparedNote: string;
  pillars: ExecSummaryPillar[];
  publicationCount: number;
  publications: {
    title: string;
    journal: string;
    pubDate: string;
    authors: string;
  }[];
  footnote: string;
}

function newPublications() {
  return adrcPublicationsGrants.publications.filter((p) => p.isNewThisMonth);
}

/** Single source for Jan 5 exec view and meeting-template PDF block. */
export function getRpprExecSummary(): RpprExecSummary {
  const gsTotal = geneScreenYtd.registrySnapshot.membersComplete;
  const gsPrior = rpprMetrics.geneScreen.membersEnrolled;
  const gsNew = geneScreenYtd.newMembersInReportingPeriod;
  const gsNewPrior = rpprMetrics.geneScreen.membersAdded;

  const active = table1HarmonizedActiveSnapshot.meta.participantCount;
  const activePrior = rpprMetrics.recruitment.adrcTotalParticipants;

  const uds = ytd?.udsClinical;
  const newEvals = uds?.newInitialEvaluations ?? null;
  const newEvalsPrior = rpprMetrics.clinicalAssessments.initialAssessments;

  const brsEnrolled = brsRow("currentEnrollment") ?? 0;
  const brsPrior = rpprMetrics.recruitment.brsTotalEnrolled;
  const brsNew = brsRow("newEnrolled");
  const brsNewPrior = rpprMetrics.neuropath.brsNewlyConsented;

  const diedAutopsy = brsRow("diedWithAutopsy") ?? 0;
  const diedNo = brsRow("diedWithoutAutopsy") ?? 0;
  const autopsyPrior = rpprMetrics.neuropath.autopsiesPerformed;

  const scanAdmin =
    rpprAdminCrosscheck.imagingAdminTablePg219.uscScanParticipantsYtd;
  const claritiAdmin =
    rpprAdminCrosscheck.imagingAdminTablePg219.claritiParticipantsYtd;
  const scanPriorTarget = 24;
  const claritiPriorTarget = 36;

  const buffyCurrent =
    rpprAdminCrosscheck.biospecimenAdminTablePg221.buffyCoatYtdCollectionRows;
  const buffyPrior = rpprMetrics.samples.buffyCoat;

  const pubs = newPublications();
  const pubMeta = adrcPublicationsGrants.meta;

  const pillars: ExecSummaryPillar[] = [
    {
      id: "registry",
      title: "GeneScreen & ADRC recruitment",
      blurb: "Registry and active cohort — same figures wired into the RPPR admin crosscheck.",
      rows: [
        {
          id: "gs-total",
          label: "GeneScreen · registry total (Complete?)",
          current: fmt(gsTotal),
          prior: fmt(gsPrior),
          change: formatDelta(gsTotal, gsPrior),
        },
        {
          id: "gs-new",
          label: "GeneScreen · new members (YTD window)",
          current: fmt(gsNew),
          prior: fmt(gsNewPrior),
          change: formatDelta(gsNew, gsNewPrior),
          note: "Prior column = last RPPR period (Jul–Dec 2025), not calendar YTD.",
        },
        {
          id: "adrc-active",
          label: "Active ADRC participants (Table 1 harmonized)",
          current: fmt(active),
          prior: fmt(activePrior),
          change: formatDelta(active, activePrior),
        },
        {
          id: "uds-new",
          label: "New initial evaluations (UDS, YTD window)",
          current: fmt(newEvals),
          prior: fmt(newEvalsPrior),
          change:
            newEvals != null
              ? formatDelta(newEvals, newEvalsPrior)
              : "—",
        },
      ],
    },
    {
      id: "neuropath",
      title: "Brain donation & neuropath",
      blurb: "BRS enrollment and deaths in the black reporting window.",
      rows: [
        {
          id: "brs-enrolled",
          label: "BRS current enrollment",
          current: fmt(brsEnrolled),
          prior: fmt(brsPrior),
          change: formatDelta(brsEnrolled, brsPrior),
        },
        {
          id: "brs-new",
          label: "BRS newly consented (YTD window)",
          current: fmt(brsNew),
          prior: fmt(brsNewPrior),
          change:
            brsNew != null
              ? formatDelta(brsNew, brsNewPrior)
              : "—",
        },
        {
          id: "died-autopsy",
          label: "Deaths with autopsy (YTD window)",
          current: fmt(diedAutopsy),
          prior: fmt(autopsyPrior),
          change: formatDelta(diedAutopsy, autopsyPrior),
          note: "Prior RPPR = autopsies performed Jul–Dec 2025.",
        },
        {
          id: "died-no-autopsy",
          label: "Deaths without autopsy (YTD window)",
          current: fmt(diedNo),
          prior: fmt(rpprMetrics.neuropath.cohortDeaths - autopsyPrior),
          change: "—",
          note: "Prior column approximate from RPPR narrative.",
        },
      ],
    },
    {
      id: "imaging",
      title: "Imaging (RPPR admin table)",
      blurb: "Participant counts for USC SCAN and CLARiTI — Dec 2026 RPPR crosscheck.",
      rows: [
        {
          id: "scan",
          label: "USC SCAN · YTD participants",
          current: fmt(scanAdmin),
          prior: fmt(scanPriorTarget),
          change: formatDelta(scanAdmin, scanPriorTarget),
          note: "Prior = pre-crosscheck grant target (24); not RPPR PDF extract.",
        },
        {
          id: "clariti",
          label: "CLARiTI · YTD participants",
          current: fmt(claritiAdmin),
          prior: fmt(claritiPriorTarget),
          change: formatDelta(claritiAdmin, claritiPriorTarget),
          note: "Prior = pre-crosscheck grant target (36).",
        },
      ],
    },
    {
      id: "biospecimen",
      title: "Biospecimens",
      blurb: "Buffy coat collections counted for RPPR Table A7 / admin pg 221.",
      rows: [
        {
          id: "buffy",
          label: "Buffy coat · YTD collection rows",
          current: fmt(buffyCurrent),
          prior: fmt(buffyPrior),
          change: formatDelta(buffyCurrent, buffyPrior),
          note: "Prior = cumulative buffy count from last RPPR narrative; windows differ.",
        },
      ],
    },
    {
      id: "output",
      title: "Publications",
      blurb: `New this month (${pubMeta.reportingMonthLabel} sync).`,
      rows: [
        {
          id: "pub-count",
          label: `New publications (${pubMeta.windowStart} – ${pubMeta.windowEnd})`,
          current: String(pubs.length),
          prior: "—",
          change: "—",
        },
      ],
    },
  ];

  return {
    meeting: EXEC_MEETING,
    currentPeriodLabel: BLACK_YTD_LABEL,
    priorPeriodLabel: PRIOR_RPPR_LABEL,
    preparedNote: rpprAdminCrosscheck.meta.title,
    pillars,
    publicationCount: pubs.length,
    publications: pubs.slice(0, 12).map((p) => ({
      title: p.title,
      journal: p.journal,
      pubDate: p.pubDate,
      authors:
        p.authors.slice(0, 4).join(", ") +
        (p.authors.length > 4 ? ", et al." : ""),
    })),
    footnote:
      "Current column = dashboard JSON (black YTD lock). Prior column = last RPPR extract (rpprMetrics.json) unless noted. Full methods live on the Metrics tab — this page is the shared exec readout only.",
  };
}

export function execSummaryToMeetingReportBlock(
  summary: RpprExecSummary = getRpprExecSummary(),
): ReportBlock {
  const deltas = summary.pillars.flatMap((p) =>
    p.rows.map((r) => ({
      metric: r.label,
      current: r.current,
      prior: r.prior,
      change: r.change,
      note: r.note,
    })),
  );

  return {
    id: "meeting-template",
    title: `Executive summary · ${summary.meeting.title}`,
    periodLabel: `${summary.currentPeriodLabel} vs ${summary.priorPeriodLabel}`,
    rows: [],
    deltas,
    publications: summary.publications.map((p) => ({
      title: p.title,
      journal: p.journal,
      pubDate: p.pubDate,
      authors: p.authors,
    })),
    footnote: summary.footnote,
  };
}