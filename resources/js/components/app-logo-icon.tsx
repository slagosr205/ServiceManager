import { SVGAttributes } from "react";

interface AppLogoIconProps extends SVGAttributes<SVGElement> {
  size?: number;
  
}

export default function AppLogoIcon({
  size = 28,
 
  ...props
}: AppLogoIconProps) {
  return (
  <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <defs>
        <linearGradient id="green" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#00c853" />
          <stop offset="100%" stopColor="#00e676" />
        </linearGradient>
        <linearGradient id="blue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e88e5" />
          <stop offset="100%" stopColor="#42a5f5" />
        </linearGradient>
        <linearGradient id="orange" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fb8c00" />
          <stop offset="100%" stopColor="#ffb74d" />
        </linearGradient>
      </defs>

      {/* STOP */}
      <path d="M10 32 A22 22 0 0 1 20 14" stroke="url(#orange)" strokeWidth="5" fill="none" />
      <rect x="8" y="28" width="4" height="8" rx="1" fill="#fb8c00" />
      <rect x="14" y="28" width="4" height="8" rx="1" fill="#fb8c00" />

      {/* START */}
      <path d="M20 14 A22 22 0 0 1 44 14" stroke="url(#green)" strokeWidth="5" fill="none" />
      <polygon points="32,6 38,16 26,16" fill="#00c853" />

      {/* RESTART */}
      <path d="M44 14 A22 22 0 0 1 54 32" stroke="url(#blue)" strokeWidth="5" fill="none" />
      <polygon points="52,28 60,32 52,36" fill="#1e88e5" />

      {/* CORE */}
      <rect x="22" y="22" width="20" height="20" rx="5" fill="#263238" />
      <text
        x="32"
        y="36"
        fontSize="10"
        textAnchor="middle"
        fill="#ffffff"
        fontWeight="700"
      >
        API
      </text>
    </svg>
  );
}

