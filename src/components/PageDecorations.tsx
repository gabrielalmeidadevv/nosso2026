"use client";

import { motion } from "framer-motion";
import { SurpriseMode, SurpriseTheme } from "@/lib/surprise-store";

interface PageDecorationsProps {
  mode?: SurpriseMode;
  theme?: SurpriseTheme;
}

export function PageDecorations({ mode = "casal", theme = "romance" }: PageDecorationsProps) {
  const isLove = mode === "casal" || theme === "romance";
  const isFriends = mode === "amigos";
  const ribbonMain = isLove ? "#e11d48" : isFriends ? "#10b981" : "#d97706";
  const ribbonLight = isLove ? "#fb7185" : isFriends ? "#34d399" : "#fbbf24";
  const bulbColor = isFriends ? "#6ee7b7" : "#fde68a";

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Top Draping Golden Fairy Lights Garland */}
      <svg
        className="absolute inset-x-0 top-0 h-32 w-full opacity-85"
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M-20,10 Q360,125 720,38 Q1080,125 1460,10"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="2"
        />
        {[
          { x: 90, y: 42 },
          { x: 210, y: 69 },
          { x: 340, y: 80 },
          { x: 470, y: 74 },
          { x: 595, y: 56 },
          { x: 720, y: 38 },
          { x: 845, y: 56 },
          { x: 970, y: 74 },
          { x: 1100, y: 80 },
          { x: 1230, y: 69 },
          { x: 1350, y: 42 },
        ].map((b, i) => (
          <g key={i}>
            <circle cx={b.x} cy={b.y + 8} r="18" fill={bulbColor} opacity="0.22" />
            <circle cx={b.x} cy={b.y + 8} r="7" fill={bulbColor} opacity="0.65" />
            <circle cx={b.x} cy={b.y + 8} r="3.2" fill="#ffffff" opacity="0.95" />
          </g>
        ))}
      </svg>

      {/* Top-Left & Bottom-Right Floating Wax-Sealed Love Letters (Cartinhas) on Desktop */}
      <motion.div
        animate={{ y: [0, -10, 0], rotate: [-8, -5, -8] }}
        transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute left-12 top-24 hidden lg:block xl:left-24"
      >
        <svg width="92" height="68" viewBox="0 0 92 68" fill="none">
          <rect
            x="3"
            y="4"
            width="86"
            height="60"
            rx="10"
            fill="#FDF8F1"
            stroke="rgba(255,255,255,0.6)"
            strokeWidth="2"
          />
          <path d="M6 9L46 39L86 9" stroke="#E2D5C5" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M6 59L33 34M86 59L59 34" stroke="#EBE0D2" strokeWidth="2" strokeLinecap="round" />
          {/* Wax Heart Seal */}
          <circle cx="46" cy="36" r="11" fill={ribbonMain} />
          <path
            d="M46 41.2L44.9 40.2C42.2 37.8 40.5 36.2 40.5 34.4C40.5 32.9 41.7 31.8 43.1 31.8C44 31.8 44.8 32.2 45.3 32.9C45.8 32.2 46.6 31.8 47.5 31.8C48.9 31.8 50.1 32.9 50.1 34.4C50.1 36.2 48.4 37.8 45.7 40.2L46 41.2Z"
            fill="#FFF5F5"
          />
        </svg>
      </motion.div>

      {/* Top-Right Satin Silk Ribbon Bow (Laço) */}
      <motion.div
        animate={{ y: [0, 8, 0], rotate: [10, 14, 10] }}
        transition={{ duration: 7.2, repeat: Infinity, ease: "easeInOut" }}
        className="absolute right-12 top-28 hidden lg:block xl:right-24"
      >
        <svg width="96" height="80" viewBox="0 0 96 80" fill="none">
          {/* Ribbon tails */}
          <path d="M44 40C35 55 28 66 20 75L32 72L45 46Z" fill={ribbonMain} />
          <path d="M52 40C61 55 68 66 76 75L64 72L51 46Z" fill={ribbonMain} />
          {/* Bow loops */}
          <path
            d="M46 37C33 18 10 18 12 36C14 51 34 49 46 40Z"
            fill={ribbonLight}
            stroke={ribbonMain}
            strokeWidth="2"
          />
          <path
            d="M50 37C63 18 86 18 84 36C82 51 62 49 50 40Z"
            fill={ribbonLight}
            stroke={ribbonMain}
            strokeWidth="2"
          />
          {/* Center knot */}
          <rect x="41" y="31" width="14" height="15" rx="6" fill={ribbonMain} />
        </svg>
      </motion.div>

      {/* Bottom-Left Satin Bow */}
      <motion.div
        animate={{ y: [0, -7, 0], rotate: [-12, -8, -12] }}
        transition={{ duration: 6.8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-14 left-16 hidden lg:block xl:left-28"
      >
        <svg width="76" height="64" viewBox="0 0 96 80" fill="none" opacity="0.85">
          <path d="M44 40C35 55 28 66 20 75L32 72L45 46Z" fill={ribbonMain} />
          <path d="M52 40C61 55 68 66 76 75L64 72L51 46Z" fill={ribbonMain} />
          <path d="M46 37C33 18 10 18 12 36C14 51 34 49 46 40Z" fill={ribbonLight} />
          <path d="M50 37C63 18 86 18 84 36C82 51 62 49 50 40Z" fill={ribbonLight} />
          <rect x="41" y="31" width="14" height="15" rx="6" fill={ribbonMain} />
        </svg>
      </motion.div>

      {/* Bottom-Right Wax-Sealed Love Letter */}
      <motion.div
        animate={{ y: [0, 9, 0], rotate: [7, 11, 7] }}
        transition={{ duration: 7.4, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-16 right-16 hidden lg:block xl:right-28"
      >
        <svg width="84" height="62" viewBox="0 0 92 68" fill="none" opacity="0.9">
          <rect x="3" y="4" width="86" height="60" rx="10" fill="#FDF8F1" />
          <path d="M6 9L46 39L86 9" stroke="#E2D5C5" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="46" cy="36" r="10.5" fill={ribbonMain} />
          <path
            d="M46 41L45 40C42.3 37.6 40.7 36.1 40.7 34.4C40.7 33 41.8 31.9 43.2 31.9C44 31.9 44.8 32.3 45.3 33C45.8 32.3 46.6 31.9 47.4 31.9C48.8 31.9 49.9 33 49.9 34.4C49.9 36.1 48.3 37.6 45.6 40L46 41Z"
            fill="#FFF5F5"
          />
        </svg>
      </motion.div>
    </div>
  );
}
