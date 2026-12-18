import { CPBH_BRAND, formatReportBannerDate } from "@/lib/cpbhBrand";
import { DASHBOARD_LAST_PUBLISHED } from "@/data/dashboardBuildStamp";
import { siteReportingWindow } from "@/data/siteReporting";
import CpbhLogoMark from "@/components/CpbhLogoMark";

export type CpbhPageBannerProps = {
  title: string;
  subtitle: string;
  eyebrow?: string;
  /** ISO date for display line; defaults to dashboard publish date */
  documentDate?: string;
  showYtdPill?: boolean;
};

export default function CpbhPageBanner({
  title,
  subtitle,
  eyebrow = CPBH_BRAND.program,
  documentDate = DASHBOARD_LAST_PUBLISHED,
  showYtdPill = true,
}: CpbhPageBannerProps) {
  const dateLine = formatReportBannerDate(documentDate);
  const ytd = siteReportingWindow.label;

  return (
    <header className="relative overflow-hidden bg-hero-pattern text-white print:break-inside-avoid">
      <div
        className="absolute inset-0 opacity-30 pointer-events-none"
        aria-hidden
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 100% 0%, #5b4b8a 0%, transparent 55%), radial-gradient(ellipse 50% 80% at 0% 100%, #3d8b8b 0%, transparent 50%)",
        }}
      />
      <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-gradient-to-r from-cpbh-teal via-cpbh-purple to-cpbh-teal" />

      <div className="relative max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-8">
          <div className="space-y-5 max-w-3xl">
            <CpbhLogoMark size="lg" />
            <div>
              <p className="text-cpbh-soft text-xs font-semibold tracking-[0.2em] uppercase mb-2">
                {eyebrow}
              </p>
              <h1 className="font-display text-3xl md:text-4xl lg:text-[2.35rem] font-semibold leading-tight">
                {title}
              </h1>
              <p className="mt-3 text-white/90 text-sm md:text-base leading-relaxed max-w-2xl">
                {subtitle}
              </p>
            </div>
            <p className="text-xs text-white/70">{CPBH_BRAND.school}</p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0">
            <div className="rounded-xl border border-white/25 bg-white/10 backdrop-blur-sm px-4 py-3 min-w-[14rem]">
              <span className="text-cpbh-soft block text-[10px] font-semibold uppercase tracking-widest">
                Document date
              </span>
              <span className="mt-1 block text-sm font-medium leading-snug">
                {dateLine}
              </span>
            </div>
            {showYtdPill ? (
              <div className="rounded-xl border border-cpbh-teal/40 bg-cpbh-teal/20 px-4 py-3 min-w-[14rem]">
                <span className="text-cpbh-soft block text-[10px] font-semibold uppercase tracking-widest">
                  Metrics lock (YTD)
                </span>
                <span className="mt-1 block text-sm font-semibold whitespace-nowrap">
                  {ytd}
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}