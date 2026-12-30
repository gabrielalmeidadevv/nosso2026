"use client";

import { motion } from "framer-motion";
import { SurpriseMode, SurpriseTheme } from "@/lib/surprise-store";

interface AmbientHeartsProps {
  mode?: SurpriseMode;
  theme?: SurpriseTheme;
}

const ITEMS = [
  { left: "8%", size: 20, delay: 0, dur: 6.4, sway: 16 },
  { left: "19%", size: 13, delay: 1.2, dur: 7.2, sway: -14 },
  { left: "31%", size: 22, delay: 0.5, dur: 5.9, sway: 18 },
  { left: "44%", size: 14, delay: 2.1, dur: 6.9, sway: -12 },
  { left: "57%", size: 21, delay: 0.9, dur: 6.1, sway: 15 },
  { left: "70%", size: 15, delay: 2.7, dur: 7.1, sway: -16 },
  { left: "83%", size: 19, delay: 1.6, dur: 6.0, sway: 12 },
  { left: "92%", size: 12, delay: 0.3, dur: 5.6, sway: -10 },
  { left: "26%", size: 16, delay: 3.4, dur: 6.7, sway: 14 },
  { left: "63%", size: 17, delay: 3.8, dur: 6.3, sway: -15 },
];

export function AmbientHearts({ mode = "casal", theme = "romance" }: AmbientHeartsProps) {
  const isLove = mode === "casal" || theme === "romance";
  const isFriends = mode === "amigos";

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Soft top & bottom ambient bokeh orbs */}
      <div
        className={`absolute -left-16 top-12 h-44 w-44 rounded-full blur-3xl ${
          isLove
            ? "bg-rose-500/25"
            : isFriends
              ? "bg-emerald-400/20"
              : "bg-amber-400/25"
        }`}
      />
      <div
        className={`absolute -right-16 bottom-24 h-48 w-48 rounded-full blur-3xl ${
          isLove
            ? "bg-pink-500/20"
            : isFriends
              ? "bg-sky-400/20"
              : "bg-yellow-300/20"
        }`}
      />

      {ITEMS.map((h, i) => {
        const heartColor = i % 3 === 0 ? "#fb7185" : i % 3 === 1 ? "#f43f5e" : "#fda4af";
        const sparkleColor = isFriends
          ? i % 2 === 0
            ? "#34d399"
            : "#fbbf24"
          : "#fde68a";

        return (
          <motion.div
            key={i}
            initial={{ y: "105%", x: 0, opacity: 0, scale: 0.7 }}
            animate={{
              y: "-15%",
              x: [0, h.sway, -h.sway * 0.6, 0],
              opacity: [0, 0.58, 0.52, 0],
              scale: [0.75, 1, 1.08, 0.9],
              rotate: isFriends ? [0, 90, 180] : [0, 8, -8, 0],
            }}
            transition={{
              duration: h.dur,
              delay: h.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{
              position: "absolute",
              left: h.left,
              bottom: 0,
              filter: isLove
                ? "drop-shadow(0 0 10px rgba(244, 63, 94, 0.55))"
                : "drop-shadow(0 0 8px rgba(251, 191, 36, 0.55))",
            }}
          >
            {isLove ? (
              <svg
                width={h.size}
                height={h.size}
                viewBox="0 0 24 24"
                fill={heartColor}
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            ) : (
              <svg
                width={h.size}
                height={h.size}
                viewBox="0 0 24 24"
                fill={sparkleColor}
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
              </svg>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
