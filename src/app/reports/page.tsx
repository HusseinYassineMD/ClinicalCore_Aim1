import DashboardNav from "@/components/DashboardNav";
import SitePeriodStrip from "@/components/SitePeriodStrip";
import ReportsPageClient from "@/components/ReportsPageClient";
import CpbhPageBanner from "@/components/CpbhPageBanner";

export default function ReportsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-cpbh-mist/15">
      <CpbhPageBanner
        title="Download reports"
        subtitle="Build a meeting-ready PDF from dashboard data — black YTD or last RPPR period. Choose presets, monthly doc parts, or mix sections in one file."
      />
      <DashboardNav />
      <SitePeriodStrip />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <ReportsPageClient />
      </main>
    </div>
  );
}