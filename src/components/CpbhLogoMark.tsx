/** Text + mark lockup (no external image asset). */
export default function CpbhLogoMark({
  className = "",
  size = "md",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const dim = size === "sm" ? 40 : size === "lg" ? 56 : 48;
  const fontSize = size === "sm" ? 11 : size === "lg" ? 14 : 12;

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 48 48"
        aria-hidden
        className="shrink-0 drop-shadow-sm"
      >
        <rect width="48" height="48" rx="10" fill="#2d3a6e" />
        <rect x="0" y="42" width="48" height="6" rx="0" fill="#3d8b8b" />
        <text
          x="24"
          y="28"
          textAnchor="middle"
          fill="white"
          fontSize="13"
          fontWeight="700"
          fontFamily="Georgia, serif"
        >
          CPBH
        </text>
      </svg>
      <div className="leading-tight" style={{ fontSize }}>
        <p className="font-display font-semibold text-white tracking-tight">
          Center for Personalized
        </p>
        <p className="font-display font-semibold text-cpbh-soft tracking-tight">
          Brain Health
        </p>
      </div>
    </div>
  );
}