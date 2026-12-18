import DashboardNav from "@/components/DashboardNav";
import SitePeriodStrip from "@/components/SitePeriodStrip";
import ExecMeetingSummary from "@/components/ExecMeetingSummary";

export default function ExecSummaryPage() {
  return (
    <div className="min-h-screen flex flex-col bg-cpbh-mist/10 print:bg-white">
      <header className="bg-hero-pattern text-white print:hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-cpbh-soft text-xs font-medium tracking-wide uppercase mb-1">
            USC ADRC · Clinical Core Aim 1
          </p>
          <p className="text-white/90 text-sm">
            Jan 5 executive meeting · single RPPR metrics view
          </p>
        </div>
      </header>
      <DashboardNav />
      <SitePeriodStrip />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 print:py-4 print:max-w-none">
        <ExecMeetingSummary />
      </main>
    </div>
  );
}