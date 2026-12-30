"use client";

import { motion } from "framer-motion";
import { SurpriseMode, SurpriseTheme } from "@/lib/surprise-store";

interface PageDecorationsProps {
  mode?: SurpriseMode;
  theme?: SurpriseTheme;
}

const MESH_COLORS: Record<
  SurpriseTheme,
  { orb1: string; orb2: string; orb3: string; mote: string }
> = {
  romance: {
    orb1: "bg-rose-600/30",
    orb2: "bg-fuchsia-700/20",
    orb3: "bg-amber-500/15",
    mote: "#fda4af",
  },
  aurora: {
    orb1: "bg-emerald-500/28",
    orb2: "bg-teal-600/20",
    orb3: "bg-sky-500/15",
    mote: "#6ee7b7",
  },
  dourado: {
    orb1: "bg-amber-500/28",
    orb2: "bg-orange-600/20",
    orb3: "bg-rose-500/15",
    mote: "#fde68a",
  },
  noite: {
    orb1: "bg-indigo-600/30",
    orb2: "bg-violet-600/22",
    orb3: "bg-sky-400/15",
    mote: "#c7d2fe",
  },
};

const MOTES = [
  { left: "9%", size: 11, delay: 0.2, dur: 11 },
  { left: "21%", size: 7, delay: 2.4, dur: 13 },
  { left: "35%", size: 10, delay: 1.1, dur: 12 },
  { left: "48%", size: 6, delay: 3.7, dur: 14 },
  { left: "62%", size: 11, delay: 0.8, dur: 11.5 },
  { left: "76%", size: 8, delay: 2.9, dur: 12.5 },
  { left: "89%", size: 10, delay: 1.7, dur: 13.5 },
  { left: "15%", size: 6, delay: 5.1, dur: 15 },
  { left: "83%", size: 7, delay: 4.3, dur: 14.2 },
];

// Clean Apple Music / Spotify inspired animated aurora mesh + ultra-delicate theme motes
export function PageDecorations({ mode = "casal", theme = "romance" }: PageDecorationsProps) {
  const palette = MESH_COLORS[theme] || MESH_COLORS.romance;
  const isLove = mode === "casal" || theme === "romance";

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <motion.div
        animate={{ x: [0, 40, -25, 0], y: [0, -30, 20, 0], scale: [1, 1.12, 0.96, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        className={`absolute -left-32 -top-24 h-[520px] w-[520px] rounded-full blur-[130px] ${palette.orb1}`}
      />
      <motion.div
        animate={{ x: [0, -45, 30, 0], y: [0, 35, -25, 0], scale: [1, 0.94, 1.1, 1] }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
        className={`absolute -right-28 top-1/4 h-[500px] w-[500px] rounded-full blur-[140px] ${palette.orb2}`}
      />
      <motion.div
        animate={{ x: [0, 30, -35, 0], y: [0, -20, 30, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        className={`absolute -bottom-36 left-1/3 h-[460px] w-[460px] rounded-full blur-[130px] ${palette.orb3}`}
      />

      {/* Ultra-delicate low-opacity floating theme motes (classy, never cluttered) */}
      {MOTES.map((m, idx) => (
        <motion.div
          key={idx}
          initial={{ y: "105vh", opacity: 0 }}
          animate={{
            y: "-12vh",
            x: [0, idx % 2 === 0 ? 18 : -18, 0],
            opacity: [0, 0.24, 0.2, 0],
          }}
          transition={{
            duration: m.dur,
            delay: m.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{ position: "absolute", left: m.left, top: 0 }}
        >
          {isLove ? (
            <svg width={m.size} height={m.size} viewBox="0 0 24 24" fill={palette.mote}>
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          ) : (
            <svg width={m.size} height={m.size} viewBox="0 0 24 24" fill={palette.mote}>
              <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" />
            </svg>
          )}
        </motion.div>
      ))}

      {/* Subtle architectural radial vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 20%, transparent 0%, rgba(7,6,11,0.5) 75%, rgba(7,6,11,0.88) 100%)",
        }}
      />
    </div>
  );
}
