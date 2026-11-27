import { useEffect, useState } from 'react';
import { formatInr } from '../../shared/validation';

export function HeroLaptopIllustration() {
  return (
    <div className="relative w-full max-w-[560px] mx-auto select-none">
      {/* Subtle ambient blue/purple illumination */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-full opacity-60 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 55% 45%, rgba(56, 189, 248, 0.25), rgba(124, 58, 237, 0.2) 55%, transparent 75%)',
        }}
      />

      <svg
        viewBox="0 0 600 440"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative w-full h-auto drop-shadow-[0_24px_48px_rgba(8,13,25,0.85)]"
        role="img"
        aria-label="Futuristic dark laptop showing illuminated valuation waves"
      >
        <defs>
          <linearGradient id="screenGlow" x1="115" y1="50" x2="485" y2="285" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="50%" stopColor="#1E1B4B" />
            <stop offset="100%" stopColor="#0C4A6E" />
          </linearGradient>
          <linearGradient id="waveCyan" x1="120" y1="220" x2="490" y2="95" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="50%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#2DD4BF" />
          </linearGradient>
          <linearGradient id="wavePurple" x1="120" y1="110" x2="490" y2="250" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.1" />
            <stop offset="50%" stopColor="#A78BFA" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="chassisBody" x1="80" y1="285" x2="520" y2="375" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="50%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <linearGradient id="bezelStroke" x1="110" y1="44" x2="490" y2="288" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.55" />
            <stop offset="50%" stopColor="#A78BFA" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#24324B" />
          </linearGradient>
        </defs>

        {/* Orbital data trails behind laptop */}
        <path
          d="M 40 280 C 120 120, 470 50, 565 180"
          stroke="url(#waveCyan)"
          strokeWidth="1.5"
          strokeOpacity="0.38"
          strokeDasharray="6 6"
        />
        <path
          d="M 35 190 C 150 320, 440 340, 570 120"
          stroke="#A78BFA"
          strokeWidth="1.2"
          strokeOpacity="0.28"
        />

        {/* Laptop lid outer frame */}
        <rect
          x="105"
          y="42"
          width="390"
          height="248"
          rx="16"
          fill="#0B1221"
          stroke="url(#bezelStroke)"
          strokeWidth="2"
        />

        {/* Inner screen panel */}
        <rect x="119" y="56" width="362" height="218" rx="8" fill="url(#screenGlow)" />

        {/* Subtle digital grid on screen */}
        <g opacity="0.2" stroke="#38BDF8" strokeWidth="0.6">
          <line x1="119" y1="100" x2="481" y2="100" />
          <line x1="119" y1="145" x2="481" y2="145" />
          <line x1="119" y1="190" x2="481" y2="190" />
          <line x1="119" y1="235" x2="481" y2="235" />
          <line x1="190" y1="56" x2="190" y2="274" />
          <line x1="265" y1="56" x2="265" y2="274" />
          <line x1="340" y1="56" x2="340" y2="274" />
          <line x1="415" y1="56" x2="415" y2="274" />
        </g>

        {/* Illuminated valuation curve & waves inside screen */}
        <path
          d="M 122 215 Q 195 140, 270 180 T 478 102"
          stroke="url(#waveCyan)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M 122 238 Q 200 185, 290 212 T 478 136"
          stroke="url(#wavePurple)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M 122 215 Q 195 140, 270 180 T 478 102 L 478 272 L 122 272 Z"
          fill="url(#waveCyan)"
          fillOpacity="0.12"
        />

        {/* Data nodes on curve */}
        <circle cx="195" cy="175" r="4.5" fill="#38BDF8" />
        <circle cx="290" cy="173" r="4.5" fill="#A78BFA" />
        <circle cx="388" cy="138" r="5" fill="#2DD4BF" />
        <circle cx="388" cy="138" r="10" stroke="#2DD4BF" strokeOpacity="0.35" strokeWidth="1.5" />

        {/* Screen top camera dot */}
        <circle cx="300" cy="49" r="2.2" fill="#475569" />

        {/* Hinge */}
        <rect x="130" y="288" width="340" height="7" rx="3" fill="#0F172A" stroke="#24324B" strokeWidth="1" />

        {/* Laptop keyboard deck (perspective trapezoid) */}
        <path
          d="M 102 295 L 498 295 L 552 368 C 556 374 551 382 542 382 L 58 382 C 49 382 44 374 48 368 Z"
          fill="url(#chassisBody)"
          stroke="#24324B"
          strokeWidth="1.8"
        />

        {/* Keyboard key rows */}
        <g fill="#080D19" stroke="#24324B" strokeWidth="0.7" opacity="0.9">
          <rect x="128" y="306" width="344" height="8" rx="2" />
          <rect x="122" y="317" width="356" height="8" rx="2" />
          <rect x="116" y="328" width="368" height="8" rx="2" />
          <rect x="110" y="339" width="380" height="8" rx="2" />
        </g>

        {/* Trackpad */}
        <rect
          x="245"
          y="352"
          width="110"
          height="22"
          rx="4"
          fill="#0B1324"
          stroke="#38BDF8"
          strokeOpacity="0.35"
          strokeWidth="1"
        />

        {/* Subtle bottom shadow lip */}
        <rect x="64" y="382" width="472" height="6" rx="3" fill="#050811" />

        {/* Embedded analytical card chip */}
        <g transform="translate(362, 74)">
          <rect width="106" height="44" rx="8" fill="#080D19" fillOpacity="0.88" stroke="#24324B" />
          <text x="12" y="18" fill="#94A3B8" fontSize="9" fontFamily="DM Sans, sans-serif">
            ML Valuation
          </text>
          <text x="12" y="34" fill="#2DD4BF" fontSize="13" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            INR ₹ Model
          </text>
        </g>
      </svg>
    </div>
  );
}

export function CompactLaptopVisual({ accent = '#38BDF8' }: { accent?: string }) {
  return (
    <svg
      viewBox="0 0 220 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full max-w-[190px] h-auto"
      aria-hidden="true"
    >
      <rect x="35" y="14" width="150" height="92" rx="8" fill="#0B1221" stroke="#24324B" strokeWidth="1.5" />
      <rect x="42" y="21" width="136" height="78" rx="4" fill="#0F172A" />
      <path
        d="M 46 84 Q 86 52, 118 66 T 174 36"
        stroke={accent}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M 46 84 Q 86 52, 118 66 T 174 36 L 174 96 L 46 96 Z"
        fill={accent}
        fillOpacity="0.12"
      />
      <path
        d="M 30 108 L 190 108 L 206 128 C 207 131 205 133 201 133 L 19 133 C 15 133 13 131 14 128 Z"
        fill="#162033"
        stroke="#24324B"
        strokeWidth="1.2"
      />
      <rect x="88" y="118" width="44" height="9" rx="2" fill="#0B1221" />
    </svg>
  );
}

export function AssistantGuideIllustration() {
  return (
    <svg
      viewBox="0 0 240 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-40 h-40 mx-auto"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="botGlow" x1="40" y1="30" x2="200" y2="210" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
      <circle cx="120" cy="120" r="92" fill="url(#botGlow)" fillOpacity="0.1" stroke="#24324B" />
      <rect x="64" y="64" width="112" height="86" rx="24" fill="#121B2D" stroke="url(#botGlow)" strokeWidth="2.2" />
      <rect x="78" y="80" width="84" height="54" rx="14" fill="#080D19" />
      <circle cx="102" cy="107" r="7" fill="#38BDF8" />
      <circle cx="138" cy="107" r="7" fill="#38BDF8" />
      <path d="M 105 123 Q 120 130 135 123" stroke="#2DD4BF" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="120" y1="42" x2="120" y2="64" stroke="#A78BFA" strokeWidth="2.5" />
      <circle cx="120" cy="38" r="6" fill="#A78BFA" />
      <rect x="82" y="160" width="76" height="32" rx="12" fill="#121B2D" stroke="#24324B" strokeWidth="1.8" />
      <line x1="98" y1="176" x2="142" y2="176" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
    </svg>
  );
}

export function EmptyStateIllustration() {
  return (
    <svg
      viewBox="0 0 180 130"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-36 h-28 mx-auto"
      aria-hidden="true"
    >
      <rect x="24" y="20" width="132" height="88" rx="12" fill="#0B1221" stroke="#24324B" strokeWidth="1.5" />
      <rect x="38" y="36" width="52" height="8" rx="4" fill="#24324B" />
      <rect x="38" y="54" width="104" height="6" rx="3" fill="#1E293B" />
      <rect x="38" y="68" width="84" height="6" rx="3" fill="#1E293B" />
      <rect x="38" y="82" width="64" height="6" rx="3" fill="#1E293B" />
      <circle cx="136" cy="92" r="18" fill="#121B2D" stroke="#38BDF8" strokeWidth="1.5" />
      <path d="M 130 92 L 134 96 L 143 87" stroke="#2DD4BF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AnimatedPriceNumber({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplayValue(value);
      return;
    }

    const startVal = Math.max(0, Math.round(value * 0.65));
    const startTime = performance.now();
    const duration = 380;
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(startVal + (value - startVal) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  return <span className="font-display tabular-nums">{formatInr(displayValue)}</span>;
}
