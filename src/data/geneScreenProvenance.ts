import geneScreenYtd from "@/data/geneScreenYtd.json";
import { formatScopeDate } from "@/lib/formatScopeDate";

function exportPullIsoFromFilename(filename: string): string | null {
  const match = filename.match(/_(\d{4}-\d{2}-\d{2})_/);
  return match?.[1] ?? null;
}

export const geneScreenExportPullIso =
  exportPullIsoFromFilename(geneScreenYtd.sourceFile) ?? geneScreenYtd.lastUpdated;

export const geneScreenExportPullLabel = formatScopeDate(geneScreenExportPullIso);

export const geneScreenReportingPeriodLabel = geneScreenYtd.reportingPeriodLabel;

const newMembers = geneScreenYtd.newMembersInReportingPeriod;
const consents = geneScreenYtd.consentsInReportingPeriod;

/** Shared pink GeneScreen provenance line (reporting window vs export pull). */
export function geneScreenProvenanceLine(): string {
  return `Pink · reporting period ${geneScreenReportingPeriodLabel} · REDCap export pulled ${geneScreenExportPullLabel} · ${geneScreenYtd.sourceFile}`;
}

export function geneScreenRegistryHeaderNote(): string {
  const snap = geneScreenYtd.registrySnapshot;
  return `${geneScreenProvenanceLine()}. ${snap.membersComplete} Complete? records (${snap.males} M · ${snap.females} F). New members by Membership Timestamp in the window: ${newMembers} · consents in period (reference): ${consents}. Old RPPR cited 668.`;
}

export function geneScreenNewMembersPeriodNote(): string {
  return `${geneScreenProvenanceLine()}. New members (Membership Timestamp) n=${newMembers} · consents (Consent Date, reference) n=${consents}. Data dictionary: data/reference/genescreen/USC_ADRC_GeneScreen_Metrics_Data_Dictionary.md`;
}

export function geneScreenChartCaption(n: number): string {
  return `${geneScreenProvenanceLine()}. Chart n=${n} (Membership Timestamp in reporting window).`;
}

export const geneScreenNewMembersCaption = `${geneScreenProvenanceLine()}. New members by Membership Timestamp n=${newMembers}. Not the ${geneScreenYtd.registrySnapshot.membersComplete} cumulative Complete? total. Consents in period: ${consents}.`;

export const geneScreenAllCompleteCaption = `${geneScreenProvenanceLine()}. Every Complete? record in this export n=${geneScreenYtd.registrySnapshot.membersComplete}. Not the ${newMembers} new members by membership date in the reporting window.`;