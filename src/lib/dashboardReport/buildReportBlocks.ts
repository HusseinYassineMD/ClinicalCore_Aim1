import geneScreenYtd from "@/data/geneScreenYtd.json";
import table1HarmonizedActiveSnapshot from "@/data/table1HarmonizedActiveSnapshot.json";
import table1Demographics from "@/data/table1Demographics.json";
import brsRpprTableDataCore from "@/data/brsRpprTableDataCore2026.json";
import rpprAdminCrosscheck from "@/data/rpprAdminCrosscheckDec2026.json";
import rpprMetrics from "@/data/rpprMetrics.json";
import rpprDataPackage from "@/data/rpprDataPackage.json";
import uscScanProgress from "@/data/uscScanProgress.json";
import biomarkerCoreSampleProcessing2026 from "@/data/biomarkerCoreSampleProcessing2026.json";
import redcapSpecimenSharing from "@/data/redcapSpecimenSharing.json";
import adrcPublicationsGrants from "@/data/adrcPublicationsGrants.json";
import { DASHBOARD_UI_STAMP, DASHBOARD_LAST_PUBLISHED } from "@/data/dashboardBuildStamp";
import type { RpprDataPackage } from "@/types/dataPackage";
import { getRecAttendanceTotals } from "@/lib/recAttendanceMetrics";
import {
  BLACK_YTD_LABEL,
  PRIOR_RPPR_LABEL,
  REPORT_SECTIONS,
} from "./reportCatalog";
import { buildMonthlySnapshotReportBlock } from "./buildMonthlySnapshotBlock";
import type {
  ReportBlock,
  ReportBuildOptions,
  ReportRow,
  ReportSectionId,
} from "./types";

const pkg = rpprDataPackage as RpprDataPackage;
const ytd = pkg.reportingPeriodSummary;

function brsRow(id: string): number | null {
  const row = brsRpprTableDataCore.rows.find((r) => r.id === id);
  return row?.participants ?? null;
}

function formatDelta(current: number, prior: number): string {
  const d = current - prior;
  if (d === 0) return "0";
  return d > 0 ? `+${d}` : String(d);
}

function abhayJanSep() {
  return biomarkerCoreSampleProcessing2026.months
    .filter((m) => m.month !== "October 2026")
    .reduce(
      (acc, m) => ({
        plasmaSamples: acc.plasmaSamples + m.samples.plasma,
        buffySamples: acc.buffySamples + m.samples.buffyCoat,
        serumSamples: acc.serumSamples + m.samples.serum,
        plasmaTubes: acc.plasmaTubes + m.tubes.plasma,
        buffyTubes: acc.buffyTubes + m.tubes.buffyCoat,
      }),
      {
        plasmaSamples: 0,
        buffySamples: 0,
        serumSamples: 0,
        plasmaTubes: 0,
        buffyTubes: 0,
      },
    );
}

function claritiModalities() {
  const clariti = ytd?.imaging?.claritiStudy;
  return {
    mri: clariti?.participantsWithMri ?? 0,
    amyloid: clariti?.participantsWithAmyloidPet ?? 0,
    tau: clariti?.participantsWithTauPet ?? 0,
  };
}

function newPublications() {
  return adrcPublicationsGrants.publications.filter((p) => p.isNewThisMonth);
}

function buildMeetingTemplate(): ReportBlock {
  const gsTotal = geneScreenYtd.registrySnapshot.membersComplete;
  const gsPrior = rpprMetrics.geneScreen.membersEnrolled;
  const gsNew = geneScreenYtd.newMembersInReportingPeriod;
  const gsNewPrior = rpprMetrics.geneScreen.membersAdded;

  const active = table1HarmonizedActiveSnapshot.meta.participantCount;
  const activePrior = rpprMetrics.recruitment.adrcTotalParticipants;

  const brsEnrolled = brsRow("currentEnrollment") ?? 0;
  const brsPrior = rpprMetrics.recruitment.brsTotalEnrolled;

  const diedAutopsy = brsRow("diedWithAutopsy") ?? 0;
  const diedNo = brsRow("diedWithoutAutopsy") ?? 0;
  const autopsyPrior = rpprMetrics.neuropath.autopsiesPerformed;

  const scanAdmin = rpprAdminCrosscheck.imagingAdminTablePg219.uscScanParticipantsYtd;
  const claritiAdmin =
    rpprAdminCrosscheck.imagingAdminTablePg219.claritiParticipantsYtd;
  const scanPriorTarget = 24;
  const claritiPriorTarget = 36;

  const pubs = newPublications();
  const pubMeta = adrcPublicationsGrants.meta;

  return {
    id: "meeting-template",
    title: "Meeting template · changes since prior RPPR",
    periodLabel: `${BLACK_YTD_LABEL} vs ${PRIOR_RPPR_LABEL}`,
    rows: [],
    deltas: [
      {
        metric: "GeneScreen · registry total (Complete?)",
        current: String(gsTotal),
        prior: String(gsPrior),
        change: formatDelta(gsTotal, gsPrior),
      },
      {
        metric: "GeneScreen · new members (membership date in YTD window)",
        current: String(gsNew),
        prior: String(gsNewPrior),
        change: formatDelta(gsNew, gsNewPrior),
        note: "Windows differ: black calendar YTD vs RPPR Jul–Dec 2025.",
      },
      {
        metric: "Active ADRC participants (Table 1 harmonized)",
        current: String(active),
        prior: String(activePrior),
        change: formatDelta(active, activePrior),
      },
      {
        metric: "BRS current enrollment",
        current: String(brsEnrolled),
        prior: String(brsPrior),
        change: formatDelta(brsEnrolled, brsPrior),
      },
      {
        metric: "Deaths with autopsy (YTD window)",
        current: String(diedAutopsy),
        prior: String(autopsyPrior),
        change: formatDelta(diedAutopsy, autopsyPrior),
        note: "Prior RPPR is autopsies performed in Jul–Dec 2025 extract.",
      },
      {
        metric: "Deaths without autopsy (YTD window)",
        current: String(diedNo),
        prior: String(rpprMetrics.neuropath.cohortDeaths - autopsyPrior),
        change: "—",
        note: "Prior column approximate from RPPR narrative.",
      },
      {
        metric: "USC SCAN · RPPR admin YTD participants",
        current: String(scanAdmin),
        prior: String(scanPriorTarget),
        change: formatDelta(scanAdmin, scanPriorTarget),
        note: "Prior uses former grant target (24) before Dec 2026 crosscheck.",
      },
      {
        metric: "CLARiTI · RPPR admin YTD participants",
        current: String(claritiAdmin),
        prior: String(claritiPriorTarget),
        change: formatDelta(claritiAdmin, claritiPriorTarget),
        note: "Prior uses former grant target (36) before Dec 2026 crosscheck.",
      },
      {
        metric: `New publications (${pubMeta.reportingMonthLabel} sync window)`,
        current: String(pubs.length),
        prior: "—",
        change: "—",
        note: `window ${pubMeta.windowStart} – ${pubMeta.windowEnd}`,
      },
    ],
    publications: pubs.slice(0, 40).map((p) => ({
      title: p.title,
      journal: p.journal,
      pubDate: p.pubDate,
      authors: p.authors.slice(0, 6).join(", ") + (p.authors.length > 6 ? ", et al." : ""),
    })),
    footnote:
      "Current column = same JSON as live dashboard (black YTD lock). Prior column = rpprMetrics.json unless noted. Publication list uses isNewThisMonth from the daily sync feed.",
  };
}

function genescreenRows(timeline: ReportBuildOptions["timeline"]): ReportRow[] {
  if (timeline === "priorRppr") {
    const g = rpprMetrics.geneScreen;
    return [
      { label: "Total members (RPPR narrative)", value: String(g.membersEnrolled) },
      { label: "Members added in RPPR period", value: String(g.membersAdded) },
      { label: "Male / Female", value: `${g.males} / ${g.females}` },
      { label: "APOE4 carriers", value: String(g.apoe4Carriers) },
    ];
  }
  const snap = geneScreenYtd.registrySnapshot;
  return [
    { label: "Registry total (Complete?)", value: String(snap.membersComplete) },
    {
      label: "New members (membership timestamp · YTD)",
      value: String(geneScreenYtd.newMembersInReportingPeriod),
    },
    { label: "Male / Female", value: `${snap.males} / ${snap.females}` },
    { label: "APOE4 carriers", value: String(snap.apoe4Carriers) },
    { label: "Source export", value: geneScreenYtd.sourceFile },
  ];
}

function adrcRows(timeline: ReportBuildOptions["timeline"]): ReportRow[] {
  if (timeline === "priorRppr") {
    const c = rpprMetrics.clinicalAssessments;
    return [
      {
        label: "ADRC total participants (RPPR Table 1 N)",
        value: String(rpprMetrics.recruitment.adrcTotalParticipants),
      },
      { label: "New initial assessments", value: String(c.initialAssessments) },
      { label: "Follow-up in person", value: String(c.followUpInPerson) },
      { label: "Follow-up remote", value: String(c.followUpRemote) },
    ];
  }
  const uds = ytd?.udsClinical;
  return [
    {
      label: "Participants with ≥1 UDS visit (YTD)",
      value: String(uds?.uniqueParticipantsWithVisit ?? "—"),
    },
    { label: "New initial evaluations", value: String(uds?.newInitialEvaluations ?? "—") },
    { label: "Follow-up in person (rows)", value: String(uds?.followUpInPerson ?? "—") },
    { label: "Follow-up remote (rows)", value: String(uds?.followUpRemote ?? "—") },
  ];
}

function demographicsRows(timeline: ReportBuildOptions["timeline"]): ReportRow[] {
  if (timeline === "priorRppr") {
    const o = table1Demographics.overall;
    return [
      { label: "Cohort N (RPPR Table 1)", value: String(o.n) },
      { label: "Age mean (SD)", value: o.ageMeanSD },
      { label: "Male", value: o.male },
      { label: "MoCA mean (SD)", value: o.mocaMeanSD },
    ];
  }
  const o = table1HarmonizedActiveSnapshot.overall;
  const m = table1HarmonizedActiveSnapshot.meta;
  return [
    { label: "Active participants N", value: o.n },
    { label: "As of date", value: m.asOfDate },
    { label: "Age mean (SD)", value: o.ageMeanSD },
    { label: "Male", value: o.male },
    { label: "MoCA mean (SD)", value: o.mocaMeanSD },
    { label: "MoCA N / APOE N", value: `${m.mocaN} / ${m.apoeN}` },
  ];
}

function neuropathRows(timeline: ReportBuildOptions["timeline"]): ReportRow[] {
  if (timeline === "priorRppr") {
    const n = rpprMetrics.neuropath;
    return [
      { label: "Enrolled in autopsy program", value: String(n.enrolledInAutopsyProgram) },
      { label: "Newly consented", value: String(n.brsNewlyConsented) },
      { label: "Autopsies performed", value: String(n.autopsiesPerformed) },
      { label: "Cohort deaths", value: String(n.cohortDeaths) },
    ];
  }
  return [
    { label: "Current BRS enrollment", value: String(brsRow("currentEnrollment") ?? "—") },
    { label: "New participants enrolled (YTD)", value: String(brsRow("newEnrolled") ?? "—") },
    { label: "Died with autopsy", value: String(brsRow("diedWithAutopsy") ?? "—") },
    { label: "Died without autopsy", value: String(brsRow("diedWithoutAutopsy") ?? "—") },
    { label: "Withdrawals", value: String(brsRow("withdrawal") ?? "—") },
  ];
}

function imagingRows(timeline: ReportBuildOptions["timeline"]): ReportRow[] {
  const clariti = claritiModalities();
  if (timeline === "priorRppr") {
    const q = rpprMetrics.imagingQc;
    return [
      { label: "Amyloid PET QC (cumulative RPPR)", value: String(q.amyloidPetQc) },
      { label: "Tau PET QC", value: String(q.tauPetQc) },
      { label: "Structural MRI QC", value: String(q.structuralMriQc) },
      { label: "New raw PET datasets", value: String(q.newRawPetDatasets) },
    ];
  }
  return [
    {
      label: "USC SCAN · RPPR admin YTD participants",
      value: String(rpprAdminCrosscheck.imagingAdminTablePg219.uscScanParticipantsYtd),
    },
    {
      label: "USC SCAN · baseline MRI / Amyloid / Tau complete",
      value: `${uscScanProgress.mri} / ${uscScanProgress.amyloidPet} / ${uscScanProgress.tauPet}`,
    },
    { label: "USC SCAN · enrolled (REDCap)", value: String(uscScanProgress.enrolledParticipants) },
    {
      label: "CLARiTI · RPPR admin YTD participants",
      value: String(rpprAdminCrosscheck.imagingAdminTablePg219.claritiParticipantsYtd),
    },
    {
      label: "CLARiTI · MRI / Amyloid / Tau (James v1.5.4 YTD)",
      value: `${clariti.mri} / ${clariti.amyloid} / ${clariti.tau}`,
    },
  ];
}

function biomarkerRows(timeline: ReportBuildOptions["timeline"]): ReportRow[] {
  if (timeline === "priorRppr") {
    const b = rpprMetrics.biofluidCollection;
    const n = rpprMetrics.ncradBiomarkers;
    return [
      {
        label: "Plasma participants / aliquots",
        value: `${b.plasmaParticipants} / ${b.plasmaAliquots}`,
      },
      {
        label: "Buffy (WBC) participants",
        value: String(b.wbcParticipants),
      },
      {
        label: "NCRAD AB40 / AB42 / GFAP / NfL / ptau217",
        value: `${n.ab40} / ${n.ab42} / ${n.gfap} / ${n.nfl} / ${n.ptau217}`,
      },
    ];
  }
  const abhay = abhayJanSep();
  const buffy = ytd?.biospecimenInventory?.byComponentYtd?.buffy_coat;
  const plasma = ytd?.biomarkers?.ncradPlasmaMeasurements;
  return [
    {
      label: "Biofluid · plasma samples / tubes (Jan–Sep Abhay)",
      value: `${abhay.plasmaSamples} / ${abhay.plasmaTubes}`,
    },
    {
      label: "Biofluid · buffy coat samples / tubes (Jan–Sep)",
      value: `${abhay.buffySamples} / ${abhay.buffyTubes}`,
    },
    {
      label: "James inventory · buffy collection rows YTD",
      value: String(buffy?.collectionRows ?? "—"),
    },
    {
      label: "NCRAD plasma rows · AB40 / AB42 / GFAP / NfL / ptau217",
      value: plasma
        ? `${plasma.ab40} / ${plasma.ab42} / ${plasma.gfap} / ${plasma.nfl} / ${plasma.ptau217}`
        : "—",
    },
  ];
}

function specimenRows(): ReportRow[] {
  const b = redcapSpecimenSharing.biofluids.reportingPeriod;
  const p = redcapSpecimenSharing.biofluids.reportingPeriod.plasma;
  const n = redcapSpecimenSharing.neurobank.reportingPeriod;
  return [
    { label: "Biofluid requests", value: String(b.requestsReceived) },
    {
      label: "Plasma requests / aliquots",
      value: `${p.requestsWithPlasma} / ${p.aliquotsRequested}`,
    },
    { label: "Neurobank tissue requests", value: String(n.requestsReceived) },
    { label: "Neurobank requests fulfilled", value: String(n.requestsFulfilled) },
  ];
}

function recRows(): ReportRow[] {
  const totals = getRecAttendanceTotals(new Date("2026-11-06"), "2026-01-01");
  return [
    { label: "Sessions with attendance", value: String(totals.sessionCount) },
    { label: "Total attendees", value: String(totals.totalAttendees) },
    { label: "Average per session", value: String(totals.avgAttendees) },
    { label: "Source", value: totals.sourceLabel },
  ];
}

function periodLabel(timeline: ReportBuildOptions["timeline"]): string {
  if (timeline === "priorRppr") return PRIOR_RPPR_LABEL;
  if (timeline === "both") return `${BLACK_YTD_LABEL} (detail sections) + RPPR comparison in meeting template`;
  return BLACK_YTD_LABEL;
}

const builders: Record<
  Exclude<
    ReportSectionId,
    "meeting-template" | "publications" | "monthly-snapshot"
  >,
  (timeline: ReportBuildOptions["timeline"]) => ReportRow[]
> = {
  "recruitment-genescreen": genescreenRows,
  "recruitment-adrc": adrcRows,
  "demographics-active": demographicsRows,
  neuropath: neuropathRows,
  imaging: imagingRows,
  biomarkers: biomarkerRows,
  "specimen-sharing": specimenRows,
  rec: recRows,
};

export function buildReportBlocks(options: ReportBuildOptions): {
  blocks: ReportBlock[];
  meta: { stamp: string; published: string; generatedAt: string };
} {
  const { timeline, sectionIds, monthlySnapshot } = options;
  const blocks: ReportBlock[] = [];

  for (const id of sectionIds) {
    if (id === "monthly-snapshot") {
      if (monthlySnapshot?.current) {
        blocks.push(
          buildMonthlySnapshotReportBlock(
            monthlySnapshot.current,
            monthlySnapshot.prior,
          ),
        );
      }
      continue;
    }
    if (id === "meeting-template") {
      blocks.push(buildMeetingTemplate());
      continue;
    }
    if (id === "publications") {
      const pubs = newPublications();
      blocks.push({
        id: "publications",
        title: "Publications · new this reporting month",
        periodLabel: `${adrcPublicationsGrants.meta.reportingMonthLabel} · ${adrcPublicationsGrants.meta.windowStart} – ${adrcPublicationsGrants.meta.windowEnd}`,
        rows: [
          {
            label: "Count (isNewThisMonth)",
            value: String(pubs.length),
          },
          {
            label: "Total publications in feed",
            value: String(adrcPublicationsGrants.meta.totalPublicationsInFeed),
          },
        ],
        publications: pubs.map((p) => ({
          title: p.title,
          journal: p.journal,
          pubDate: p.pubDate,
          authors: p.authors.slice(0, 6).join(", ") + (p.authors.length > 6 ? ", et al." : ""),
        })),
      });
      continue;
    }
    const build = builders[id];
    blocks.push({
      id,
      title: REPORT_SECTIONS.find((s) => s.id === id)?.label ?? id,
      periodLabel: periodLabel(timeline),
      rows: build(timeline),
    });
  }

  return {
    blocks,
    meta: {
      stamp: DASHBOARD_UI_STAMP,
      published: DASHBOARD_LAST_PUBLISHED,
      generatedAt: new Date().toISOString().slice(0, 10),
    },
  };
}

export function selectAllSectionIds(): ReportSectionId[] {
  return REPORT_SECTIONS.map((s) => s.id);
}

export function defaultSectionIds(): ReportSectionId[] {
  return REPORT_SECTIONS.filter((s) => s.defaultSelected).map((s) => s.id);
}

/** Quick self-check: meeting template numbers match dashboard JSON (dev / validate). */
export function meetingTemplateSpotCheck(): { ok: boolean; errors: string[] } {
  const block = buildMeetingTemplate();
  const errors: string[] = [];
  const find = (substr: string) =>
    block.deltas?.find((d) => d.metric.includes(substr));

  const gs = find("registry total");
  if (gs?.current !== "757") errors.push(`GeneScreen total expected 757 got ${gs?.current}`);

  const adrc = find("Active ADRC");
  if (adrc?.current !== "585") errors.push(`Active ADRC expected 585 got ${adrc?.current}`);

  const scan = find("USC SCAN");
  if (scan?.current !== "26") errors.push(`SCAN admin expected 26 got ${scan?.current}`);

  const clariti = find("CLARiTI");
  if (clariti?.current !== "14") errors.push(`CLARiTI admin expected 14 got ${clariti?.current}`);

  return { ok: errors.length === 0, errors };
}