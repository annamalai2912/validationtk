import React from "react";

export function TechKnotsEmblem({
  className = "w-8 h-8",
  color = "#0E6B3D",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="28" fill={color} />
      <path
        d="M17 34.5C17 25.8 24.5 20.5 31.5 25.2L37.8 29.4C41.2 31.7 45.8 29.3 45.8 25.2C45.8 20.6 41.2 17.8 36.2 19.6"
        stroke="#FFFFFF"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M47 29.5C47 38.2 39.5 43.5 32.5 38.8L26.2 34.6C22.8 32.3 18.2 34.7 18.2 38.8C18.2 43.4 22.8 46.2 27.8 44.4"
        stroke="#D4AF37"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TechKnotsWordmark() {
  return (
    <div className="flex flex-col items-start select-none">
      <div className="flex items-center tracking-tight font-extrabold text-[22px] leading-none text-[#0B4F30]">
        <span>TECHKN</span>
        <span className="inline-flex items-center justify-center mx-[1px]">
          <TechKnotsEmblem className="w-[21px] h-[21px]" color="#0E6B3D" />
        </span>
        <span>TS</span>
      </div>
      <div className="flex items-center gap-1.5 mt-1 w-full">
        <span className="h-[1px] flex-1 bg-[#4B6B58]" />
        <span className="text-[7.5px] italic tracking-wide text-[#2A4A38] font-serif whitespace-nowrap">
          One knot at a time
        </span>
        <span className="h-[1px] flex-1 bg-[#4B6B58]" />
      </div>
    </div>
  );
}

export function TechKnotsGoldSeal() {
  // 24-point scalloped gold seal
  const points = 28;
  const outerR = 47;
  const innerR = 42.5;
  const cx = 50;
  const cy = 50;
  const pathParts: string[] = [];

  for (let i = 0; i < points * 2; i++) {
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    pathParts.push(`${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`);
  }
  pathParts.push("Z");

  return (
    <svg
      viewBox="0 0 100 100"
      className="w-[96px] h-[96px] drop-shadow-sm select-none"
      aria-label="TechKnots Academy LLP Official Seal"
    >
      <defs>
        <linearGradient id="sealGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F3DC8A" />
          <stop offset="45%" stopColor="#D4A642" />
          <stop offset="100%" stopColor="#A6761E" />
        </linearGradient>
        <linearGradient id="sealInnerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E7C667" />
          <stop offset="100%" stopColor="#B8862D" />
        </linearGradient>
        <path id="topArc" d="M 18,50 A 32,32 0 1,1 82,50" />
        <path id="bottomArc" d="M 16,52 A 34,34 0 0,0 84,52" />
      </defs>

      <path d={pathParts.join(" ")} fill="url(#sealGoldGrad)" stroke="#9A6B19" strokeWidth="1" />
      <circle cx="50" cy="50" r="37" fill="url(#sealInnerGrad)" stroke="#8D6114" strokeWidth="1" />
      <circle cx="50" cy="50" r="24" fill="none" stroke="#8D6114" strokeWidth="0.9" />

      <text
        fill="#5D3E08"
        fontSize="7.4"
        fontWeight="700"
        letterSpacing="1.1"
        fontFamily="Georgia, serif"
      >
        <textPath href="#topArc" startOffset="50%" textAnchor="middle">
          TECHKNOTS
        </textPath>
      </text>

      <text
        fill="#5D3E08"
        fontSize="6.8"
        fontWeight="700"
        letterSpacing="0.9"
        fontFamily="Georgia, serif"
      >
        <textPath href="#bottomArc" startOffset="50%" textAnchor="middle">
          ACADEMY LLP
        </textPath>
      </text>

      {/* Center knot emblem inside seal */}
      <circle cx="50" cy="50" r="16" fill="#E8C86B" stroke="#8D6114" strokeWidth="0.9" />
      <path
        d="M41 51.5C41 46.2 45.6 43 50 45.8L53.8 48.3C55.9 49.7 58.6 48.2 58.6 45.8C58.6 43 55.8 41.2 52.8 42.4"
        stroke="#6B4709"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M59 48.5C59 53.8 54.4 57 50 54.2L46.2 51.7C44.1 50.3 41.4 51.8 41.4 54.2C41.4 57 44.2 58.8 47.2 57.6"
        stroke="#6B4709"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

export function SignatureMark() {
  return (
    <svg
      viewBox="0 0 180 54"
      className="w-[116px] h-[36px] text-[#3B3E42]"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Authorized Signature"
    >
      <path
        d="M14 39C20 26 30 14 37 13C41 12 31 28 24 37C21 41 28 42 40 36C52 30 62 19 67 16C70 14 63 32 61 36C60 39 67 34 77 27C83 23 85 28 84 32C83 36 93 29 102 22C110 15 113 18 108 27C104 34 114 34 134 26C146 21 158 19 167 22"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="51" cy="34" r="1.6" fill="currentColor" />
    </svg>
  );
}
