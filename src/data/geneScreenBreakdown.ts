import geneScreenYtd from "@/data/geneScreenYtd.json";
import type { DataProvenance } from "@/types/aim1";
import {
  geneScreenAllCompleteCaption as allCompleteCaption,
  geneScreenNewMembersCaption as newMembersCaption,
} from "@/data/geneScreenProvenance";

type ChartItem = { label: string; count: number; provenance: DataProvenance };

const snap = geneScreenYtd.registrySnapshot;

export const geneScreenNewMembersN = geneScreenYtd.newMembersInReportingPeriod;
export const geneScreenAllCompleteN = snap.membersComplete;

export const geneScreenNewMembersCaption = newMembersCaption;
export const geneScreenAllCompleteCaption = allCompleteCaption;

function withSpan(rows: { label: string; count: number }[]): ChartItem[] {
  return rows.map((row) => ({ ...row, provenance: "span" as const }));
}

export function geneScreenNewMembersEthnicityItems(): ChartItem[] {
  return withSpan(geneScreenYtd.ethnicity);
}

export function geneScreenNewMembersGenderItems(): ChartItem[] {
  return withSpan(geneScreenYtd.gender);
}

export function geneScreenNewMembersApoeItems(): ChartItem[] {
  return withSpan(geneScreenYtd.apoe4);
}

export function geneScreenAllCompleteEthnicityItems(): ChartItem[] {
  return withSpan(snap.ethnicity ?? []);
}

export function geneScreenAllCompleteGenderItems(): ChartItem[] {
  return withSpan(
    snap.gender ?? [
      { label: "Male", count: snap.males },
      { label: "Female", count: snap.females },
    ],
  );
}

export function geneScreenAllCompleteApoeItems(): ChartItem[] {
  return withSpan(
    snap.apoe4 ?? [
      { label: "APOE4 carrier", count: snap.apoe4Carriers },
      {
        label: "Non-carrier",
        count: snap.membersComplete - snap.apoe4Carriers,
      },
    ],
  );
}