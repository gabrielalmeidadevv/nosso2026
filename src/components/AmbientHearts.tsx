"use client";

import { motion } from "framer-motion";

interface AmbientHeartsProps {
  mode?: "casal" | "familia" | "amigos";
}

const HEARTS = [
  { left: "10%", size: 18, delay: 0, dur: 6.2, sway: 14, color: "#fb7185", opacity: 0.55 },
  { left: "24%", size: 12, delay: 1.4, dur: 7.4, sway: -12, color: "#f43f5e", opacity: 0.42 },
  { left: "38%", size: 22, delay: 0.6, dur: 5.8, sway: 18, color: "#e11d48", opacity: 0.50 },
  { left: "54%", size: 14, delay: 2.3, dur: 6.8, sway: -15, color: "#fda4af", opacity: 0.48 },
  { left: "68%", size: 20, delay: 1.1, dur: 6.0, sway: 12, color: "#f43f5e", opacity: 0.55 },
  { left: "82%", size: 15, delay: 2.9, dur: 7.0, sway: -16, color: "#fb7185", opacity: 0.45 },
  { left: "90%", size: 11, delay: 0.3, dur: 5.5, sway: 10, color: "#e11d48", opacity: 0.38 },
  { left: "16%", size: 16, delay: 3.5, dur: 6.5, sway: -10, color: "#fda4af", opacity: 0.46 },
  { left: "46%", size: 13, delay: 4.1, dur: 7.2, sway: 14, color: "#fb7185", opacity: 0.40 },
  { left: "74%", size: 19, delay: 3.8, dur: 6.1, sway: -13, color: "#e11d48", opacity: 0.52 },
];

export function AmbientHearts({ mode = "casal" }: AmbientHeartsProps) {
  const isLove = mode === "casal";

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {HEARTS.map((h, i) => (
        <motion.div
          key={i}
          initial={{ y: "105%", x: 0, opacity: 0, scale: 0.7 }}
          animate={{
            y: "-15%",
            x: [0, h.sway, -h.sway * 0.6, 0],
            opacity: [0, h.opacity, h.opacity, 0],
            scale: [0.75, 1, 1.05, 0.9],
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
            filter: "drop-shadow(0 2px 8px rgba(244, 63, 94, 0.45))",
          }}
        >
          {isLove ? (
            <svg
              width={h.size}
              height={h.size}
              viewBox="0 0 24 24"
              fill={h.color}
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          ) : (
            <div
              style={{
                width: h.size * 0.55,
                height: h.size * 0.55,
                borderRadius: "9999px",
                background: "radial-gradient(circle, #fde68a 0%, rgba(251,191,36,0) 72%)",
              }}
            />
          )}
        </motion.div>
      ))}
    </div>
  );
}
