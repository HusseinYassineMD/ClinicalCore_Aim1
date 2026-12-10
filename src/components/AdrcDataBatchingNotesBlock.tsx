"use client";

const BATCHING_NOTES = [
  "Refresh USC SCAN and CLARITi monthly.",
  "Route images into IDA so UDS packets are not delayed.",
  "Refresh other participant data quarterly.",
  {
    text: "Maintain an open tally of key metrics — metric list to come from James.",
    emphasis: true,
  },
  "Plan to share this dashboard broadly in January.",
] as const;

export default function AdrcDataBatchingNotesBlock() {
  return (
    <div
      className="dashboard-card border-l-4 border-l-cpbh-purple p-6 md:p-8 space-y-4"
      data-deck-slide="adrc-data-batching-notes"
      data-deck-caption="ADRC data ops · batching cadence (data meeting)"
    >
      <div className="text-center max-w-3xl mx-auto">
        <h3 className="font-display text-xl md:text-2xl font-semibold text-cpbh-navy">
          Batching data — meeting notes
        </h3>
        <p className="text-xs text-cpbh-navy/50 mt-1">
          (based on adrc tracking db meeting 10 dec)
        </p>
      </div>
      <ul className="list-disc list-inside space-y-2 text-sm text-cpbh-navy/80 max-w-2xl mx-auto leading-relaxed marker:text-cpbh-purple/70">
        {BATCHING_NOTES.map((item) => {
          const text = typeof item === "string" ? item : item.text;
          const emphasis = typeof item === "object" && item.emphasis;
          return (
            <li key={text} className={emphasis ? "text-cpbh-navy font-medium" : undefined}>
              {text}
            </li>
          );
        })}
      </ul>
    </div>
  );
}