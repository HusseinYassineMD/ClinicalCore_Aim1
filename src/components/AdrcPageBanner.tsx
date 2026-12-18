import { ADRC_BRAND, formatReportBannerDate } from "@/lib/adrcBrand";
import { DASHBOARD_LAST_PUBLISHED } from "@/data/dashboardBuildStamp";
import { siteReportingWindow } from "@/data/siteReporting";
import AdrcLogoMark from "@/components/AdrcLogoMark";

export type AdrcPageBannerProps = {
  title: string;
  subtitle: string;
  eyebrow?: string;
  documentDate?: string;
  showYtdPill?: boolean;
};

export default function AdrcPageBanner({
  title,
  subtitle,
  eyebrow = ADRC_BRAND.short,
  documentDate = DASHBOARD_LAST_PUBLISHED,
  showYtdPill = true,
}: AdrcPageBannerProps) {
  const dateLine = formatReportBannerDate(documentDate);
  const ytd = siteReportingWindow.label;

  return (
    <header
      className="relative overflow-hidden text-white print:break-inside-avoid"
      style={{
        background: `linear-gradient(105deg, ${ADRC_BRAND.cardinalDark} 0%, ${ADRC_BRAND.cardinal} 42%, #7a1010 100%)`,
      }}
    >
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        aria-hidden
        style={{
          background:
            "radial-gradient(ellipse 70% 50% at 90% 10%, rgba(255,204,0,0.35) 0%, transparent 60%)",
        }}
      />
      <div
        className="absolute bottom-0 left-0 right-0 h-2"
        style={{ background: ADRC_BRAND.gold }}
      />

      <div className="relative max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-8">
          <div className="space-y-5 max-w-3xl">
            <AdrcLogoMark />
            <div>
              <p
                className="text-xs font-bold tracking-[0.18em] uppercase mb-2"
                style={{ color: ADRC_BRAND.gold }}
              >
                {eyebrow}
              </p>
              <h1 className="font-display text-3xl md:text-4xl lg:text-[2.35rem] font-semibold leading-tight">
                {title}
              </h1>
              <p className="mt-3 text-white/92 text-sm md:text-base leading-relaxed max-w-2xl">
                {subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0">
            <div className="rounded-xl border border-white/30 bg-black/15 backdrop-blur-sm px-4 py-3 min-w-[14rem]">
              <span
                className="block text-[10px] font-bold uppercase tracking-widest"
                style={{ color: ADRC_BRAND.gold }}
              >
                Document date
              </span>
              <span className="mt-1 block text-sm font-medium leading-snug">
                {dateLine}
              </span>
            </div>
            {showYtdPill ? (
              <div
                className="rounded-xl border-2 px-4 py-3 min-w-[14rem]"
                style={{
                  borderColor: ADRC_BRAND.gold,
                  background: "rgba(0,0,0,0.2)",
                }}
              >
                <span
                  className="block text-[10px] font-bold uppercase tracking-widest"
                  style={{ color: ADRC_BRAND.gold }}
                >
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