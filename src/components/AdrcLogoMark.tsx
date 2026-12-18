import { ADRC_BRAND, adrcLogoUrl } from "@/lib/adrcBrand";

export default function AdrcLogoMark({
  className = "",
}: {
  className?: string;
}) {
  const src = adrcLogoUrl();

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`${ADRC_BRAND.short} logo`}
        width={220}
        height={60}
        className="h-12 w-auto max-w-[min(100%,16rem)] object-contain object-left drop-shadow-sm"
      />
      <p className="text-[11px] font-medium tracking-wide text-white/85 uppercase">
        {ADRC_BRAND.school}
      </p>
    </div>
  );
}