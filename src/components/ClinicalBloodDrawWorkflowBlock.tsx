"use client";

const MILESTONES = [
  "Draw blood",
  "Drop off",
  "Analyze",
  "Communicate results",
] as const;

export default function ClinicalBloodDrawWorkflowBlock() {
  return (
    <div
      className="dashboard-card border-l-4 border-l-cpbh-teal p-6 md:p-8 space-y-4"
      data-deck-slide="biomarkers-clinical-blood-draw-workflow"
      data-deck-caption="Biomarkers · clinical blood draw workflow (ADRC tracking db)"
    >
      <div className="text-center max-w-3xl mx-auto">
        <h3 className="font-display text-xl md:text-2xl font-semibold text-cpbh-navy">
          Clinical workflow — blood draws
        </h3>
        <p className="text-xs text-cpbh-navy/50 mt-1">
          (based on adrc tracking db meeting 10 dec)
        </p>
      </div>
      <ol className="list-decimal list-inside space-y-2 text-sm text-cpbh-navy/80 max-w-2xl mx-auto leading-relaxed">
        <li className="pl-1">
          <span className="font-medium text-cpbh-navy">Process blood at biomarkers</span>
        </li>
        <li className="pl-1">
          <span className="font-medium text-cpbh-navy">Track milestones:</span>{" "}
          {MILESTONES.join(" → ")}
        </li>
        <li className="pl-1">
          <span className="font-medium text-cpbh-navy">Goal:</span> Increase the % of
          results returned.
        </li>
        <li className="pl-1">
          <span className="font-medium text-cpbh-navy">Storage:</span> Stored at the
          biomarker fridge and in Maya&apos;s fridge —{" "}
          <span className="text-cpbh-purple font-medium">need one storage place</span>
          .
        </li>
      </ol>
    </div>
  );
}