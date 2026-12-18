import geneScreenYtd from "@/data/geneScreenYtd.json";
import brsRpprTableDataCore from "@/data/brsRpprTableDataCore2026.json";
import rpprAdminCrosscheck from "@/data/rpprAdminCrosscheckDec2026.json";
import rpprDataPackage from "@/data/rpprDataPackage.json";
import type { RpprDataPackage } from "@/types/dataPackage";
import type { MonthlySnapshotMetrics } from "./types";

const pkg = rpprDataPackage as RpprDataPackage;
const ytd = pkg.reportingPeriodSummary;

function brsParticipants(id: string): number | null {
  const row = brsRpprTableDataCore.rows.find((r) => r.id === id);
  return row?.participants ?? null;
}

/** Same figures as the Metrics page / PDF report builder (dashboard JSON). */
export function captureCurrentMetrics(): MonthlySnapshotMetrics {
  const uds = ytd?.udsClinical;
  return {
    newInitialEvaluations: uds?.newInitialEvaluations ?? null,
    participantsWithUdsVisit: uds?.uniqueParticipantsWithVisit ?? null,
    geneScreenRegistryTotal: geneScreenYtd.registrySnapshot.membersComplete,
    geneScreenNewMembersYtd: geneScreenYtd.newMembersInReportingPeriod,
    uscScanAdminYtd:
      rpprAdminCrosscheck.imagingAdminTablePg219.uscScanParticipantsYtd,
    claritiAdminYtd:
      rpprAdminCrosscheck.imagingAdminTablePg219.claritiParticipantsYtd,
    autopsiesDiedWith: brsParticipants("diedWithAutopsy"),
    autopsiesDiedWithout: brsParticipants("diedWithoutAutopsy"),
    brsNewConsents: brsParticipants("newEnrolled"),
    brsCurrentEnrollment: brsParticipants("currentEnrollment"),
  };
}