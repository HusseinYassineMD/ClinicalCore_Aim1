import DashboardNav from "@/components/DashboardNav";
import SitePeriodStrip from "@/components/SitePeriodStrip";
import DashboardReportBuilder from "@/components/DashboardReportBuilder";

export default function ReportsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-cpbh-mist/15">
      <header className="bg-hero-pattern text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <p className="text-cpbh-soft text-xs font-medium tracking-wide uppercase mb-2">
            USC ADRC · Clinical Core Aim 1
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold mb-3">
            Download reports
          </h1>
          <p className="text-white/90 text-sm max-w-2xl leading-relaxed">
            Build a meeting-ready PDF from dashboard data sources — black YTD or
            last RPPR period. Choose sections or export everything in one file.
          </p>
        </div>
      </header>
      <DashboardNav />
      <SitePeriodStrip />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <DashboardReportBuilder />
      </main>
    </div>
  );
}