"use client";

import { SurpriseMode, SurpriseTheme } from "@/lib/surprise-store";

interface PageDecorationsProps {
  mode?: SurpriseMode;
  theme?: SurpriseTheme;
}

export function PageDecorations({ mode = "casal", theme = "romance" }: PageDecorationsProps) {
  const isLove = mode === "casal" || theme === "romance";
  const bgSrc = isLove ? "/bg-amor.jpg" : "/bg-festa.jpg";

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <img
        src={bgSrc}
        alt=""
        className="h-full w-full object-cover opacity-85 transition-opacity duration-700"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/15 to-black/50" />
    </div>
  );
}
