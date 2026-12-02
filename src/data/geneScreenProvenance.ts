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

/** Shared pink GeneScreen provenance line (reporting window vs export pull). */
export function geneScreenProvenanceLine(): string {
  return `Pink · reporting period ${geneScreenReportingPeriodLabel} · REDCap export pulled ${geneScreenExportPullLabel} · ${geneScreenYtd.sourceFile}`;
}

export function geneScreenRegistryHeaderNote(): string {
  const snap = geneScreenYtd.registrySnapshot;
  return `${geneScreenProvenanceLine()}. ${snap.membersComplete} Complete? records (${snap.males} M · ${snap.females} F). New members by Consent Date in the window: ${geneScreenYtd.newMembersByConsentDate} (not the same as the cumulative total). Old RPPR cited 668.`;
}

export function geneScreenNewMembersPeriodNote(): string {
  return `${geneScreenProvenanceLine()}. New members by Consent Date n=${geneScreenYtd.newMembersByConsentDate} · online enrollments n=${geneScreenYtd.onlineEnrollmentsByMembershipTimestamp}.`;
}

export function geneScreenChartCaption(n: number): string {
  return `${geneScreenProvenanceLine()}. Chart n=${n} (Consent Date in reporting window).`;
}

export const geneScreenNewMembersCaption = `${geneScreenProvenanceLine()}. New members by Consent Date n=${geneScreenYtd.newMembersByConsentDate}. Not the ${geneScreenYtd.registrySnapshot.membersComplete} cumulative Complete? total.`;

export const geneScreenAllCompleteCaption = `${geneScreenProvenanceLine()}. Every Complete? record in this export n=${geneScreenYtd.registrySnapshot.membersComplete}. Not the ${geneScreenYtd.newMembersByConsentDate} new members by Consent Date in the reporting window.`;