import { useId } from "react";

/**
 * CampusPulse brand mark and optional wordmark lockup.
 */
export default function BrandLogo({
  size = 38,
  showText = false,
  brandName = "CampusPulse",
  subtitle = "",
  tone = "light",
  className = "",
}) {
  const uid = useId();
  const bgId = `${uid}-bg`;
  const glowId = `${uid}-glow`;

  const isLightText = tone === "light";

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        width={size}
        height={size}
        fill="none"
        className="shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#005a9b" />
            <stop offset="100%" stopColor="#21395d" />
          </linearGradient>
          <radialGradient
            id={glowId}
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(46 18) rotate(135) scale(34)"
          >
            <stop offset="0%" stopColor="#9fdfee" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#9fdfee" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
        <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${glowId})`} />
        <rect
          x="2.75"
          y="2.75"
          width="58.5"
          height="58.5"
          rx="15.25"
          stroke="#9fdfee"
          strokeOpacity="0.22"
          strokeWidth="1.5"
        />

        <path
          d="M44.38 18.25 A18.5 18.5 0 1 0 44.38 45.75"
          stroke="#ffffff"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <path d="M33.5 20.5 L40.5 24.5 L33.5 28.5 L26.5 24.5 Z" fill="#60c0e4" />
        <rect x="30.75" y="31.25" width="5.5" height="12.5" rx="2.75" fill="#9fdfee" />
      </svg>

      {showText && (
        <div className="min-w-0 text-left">
          <p
            className={`font-display text-lg font-semibold leading-tight tracking-tight ${
              isLightText ? "text-white" : "text-slate-900"
            }`}
          >
            {brandName}
          </p>
          {subtitle && (
            <p
              className={`mt-1 text-[10px] font-semibold uppercase tracking-[0.19em] ${
                isLightText ? "text-white/45" : "text-slate-500"
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
