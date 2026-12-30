"use client";

import { motion } from "framer-motion";
import { SurpriseMode, SurpriseTheme } from "@/lib/surprise-store";

interface PageDecorationsProps {
  mode?: SurpriseMode;
  theme?: SurpriseTheme;
}

const MESH_COLORS: Record<
  SurpriseTheme,
  { orb1: string; orb2: string; orb3: string }
> = {
  romance: {
    orb1: "bg-rose-600/30",
    orb2: "bg-fuchsia-700/20",
    orb3: "bg-amber-500/15",
  },
  aurora: {
    orb1: "bg-emerald-500/28",
    orb2: "bg-teal-600/20",
    orb3: "bg-sky-500/15",
  },
  dourado: {
    orb1: "bg-amber-500/28",
    orb2: "bg-orange-600/20",
    orb3: "bg-rose-500/15",
  },
  noite: {
    orb1: "bg-indigo-600/30",
    orb2: "bg-violet-600/22",
    orb3: "bg-sky-400/15",
  },
};

// Clean Apple Music / Spotify Wrapped inspired animated aurora mesh — zero kitsch clutter
export function PageDecorations({ theme = "romance" }: PageDecorationsProps) {
  const palette = MESH_COLORS[theme] || MESH_COLORS.romance;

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
      {/* Subtle architectural radial vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 20%, transparent 0%, rgba(7,6,11,0.55) 75%, rgba(7,6,11,0.88) 100%)",
        }}
      />
    </div>
  );
}
