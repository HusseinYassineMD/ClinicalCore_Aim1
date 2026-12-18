import DashboardNav from "@/components/DashboardNav";
import SitePeriodStrip from "@/components/SitePeriodStrip";
import ExecMeetingSummary from "@/components/ExecMeetingSummary";
import CpbhPageBanner from "@/components/CpbhPageBanner";
import { EXEC_MEETING } from "@/lib/rpprExecSummary";

export default function ExecSummaryPage() {
  return (
    <div className="min-h-screen flex flex-col bg-cpbh-mist/10 print:bg-white">
      <div className="print:hidden">
        <CpbhPageBanner
          eyebrow="Executive readout · USC ADRC"
          title="Jan 5 executive meeting"
          subtitle="One shared RPPR headline view — the same figures as the download preset and Dec 2026 crosscheck, without separate core write-ups."
          documentDate={EXEC_MEETING.dateIso}
        />
      </div>
      <DashboardNav />
      <SitePeriodStrip />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 print:py-4 print:max-w-none">
        <ExecMeetingSummary />
      </main>
    </div>
  );
}