import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export type MotionStyleId = "editorial" | "wrapped" | "cinema" | "revista" | "galaxia";

export const MOTION_STYLES: { id: MotionStyleId; label: string; desc: string }[] = [
  { id: "editorial", label: "Editorial Polaroid", desc: "Abertura pérola + Polaroids + Revista + Destaques 3D" },
  { id: "wrapped", label: "Wrapped Dinâmico", desc: "Tipografia cinética + Cards no ritmo + Filmstrip + Fogos" },
  { id: "cinema", label: "Cinema Romance", desc: "Fita veludo + Tela dupla cinema + Polaroids + Revista" },
  { id: "revista", label: "Vogue & Destaques", desc: "Slam moderno + Mosaico revista + Cinema + Cards 3D" },
  { id: "galaxia", label: "Órbita 3D & Luxo", desc: "Veludo dourado + Órbita 3D + Filmstrip + Cinema" },
];

export function pickRandomMotion(excludeStyle?: MotionStyleId): {
  motionStyle: MotionStyleId;
  motionSeed: number;
} {
  const pool = excludeStyle
    ? MOTION_STYLES.filter((s) => s.id !== excludeStyle)
    : MOTION_STYLES;
  const chosen = pool[Math.floor(Math.random() * pool.length)] || MOTION_STYLES[0];
  return {
    motionStyle: chosen.id,
    motionSeed: Math.floor(Math.random() * 8999) + 1000,
  };
}

export type CustomerMotionProps = {
  mode: "casal" | "familia" | "amigos";
  theme: "romance" | "aurora" | "dourado" | "noite";
  title: string;
  subtitle: string;
  quote: string;
  startDate: string;
  musicFilename: string;
  musicLabel: string;
  photos: string[];
  motionStyle?: MotionStyleId;
  motionSeed?: number;
  disableInternalAudio?: boolean;
};

const PALETTES = {
  romance: { accent: "#F43F5E", dark: "#220813", deep: "#12040A", soft: "#FDA4AF", glow: "#FB7185" },
  aurora: { accent: "#10B981", dark: "#071B15", deep: "#04110D", soft: "#6EE7B7", glow: "#34D399" },
  dourado: { accent: "#F59E0B", dark: "#1C1406", deep: "#0F0A03", soft: "#FDE68A", glow: "#FBBF24" },
  noite: { accent: "#6366F1", dark: "#0B0D22", deep: "#050613", soft: "#A5B4FC", glow: "#818CF8" },
};

const FONT_CSS = `
@font-face {
  font-family: 'PlayfairEditorial';
  src: url('${staticFile("fonts/PlayfairDisplay-Italic.ttf")}') format('truetype');
  font-weight: 400 900;
  font-style: italic;
}
@font-face {
  font-family: 'JakartaModern';
  src: url('${staticFile("fonts/PlusJakartaSans.ttf")}') format('truetype');
  font-weight: 400 900;
  font-style: normal;
}
`;

function resolvePhotoSrc(src: string): string {
  if (src.startsWith("data:") || src.startsWith("http://") || src.startsWith("https://")) {
    return src;
  }
  return staticFile(src.replace(/^\/+/, ""));
}

function pickPhoto(photos: string[], index: number, seed = 0): string {
  const safe = photos.length > 0 ? photos : ["/demo-couple.jpg"];
  const shift = safe.length > 2 ? seed % safe.length : 0;
  return resolvePhotoSrc(safe[(index + shift) % safe.length]);
}

function getElapsedParts(dateStr: string) {
  if (!dateStr) return null;
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3) return null;
  const start = new Date(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  if (isNaN(start.getTime()) || start > now) return null;
  let y = now.getFullYear() - start.getFullYear();
  let m = now.getMonth() - start.getMonth();
  let d = now.getDate() - start.getDate();
  if (d < 0) {
    m -= 1;
    d += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  }
  if (m < 0) {
    y -= 1;
    m += 12;
  }
  return { y, m, d, h: now.getHours(), min: now.getMinutes(), s: now.getSeconds() };
}

const MaskedLine: React.FC<{
  children: React.ReactNode;
  delay: number;
  style?: React.CSSProperties;
}> = ({ children, delay, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const prog = spring({
    fps,
    frame: frame - delay,
    config: { damping: 16, stiffness: 155, mass: 0.78 },
  });
  return (
    <div style={{ overflow: "hidden", paddingBottom: 6 }}>
      <div
        style={{
          transform: `translateY(${interpolate(prog, [0, 1], [85, 0])}px)`,
          opacity: interpolate(prog, [0, 0.4, 1], [0, 1, 1]),
          ...style,
        }}
      >
        {children}
      </div>
    </div>
  );
};

// ============================================================================
// OPENERS (3 COMPLETELY DIFFERENT INTROS)
// ============================================================================

// OPENER A: Pearl Editorial + Self-Drawing Heart/Star + Liquid Iris Wipe
const OpenerPearl: React.FC<CustomerMotionProps> = ({ mode, theme, title, subtitle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;
  const isLove = mode === "casal" || theme === "romance";

  const drawProg = interpolate(frame, [4, 40], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const badgePop = spring({ fps, frame: frame - 2, config: { damping: 13, stiffness: 180 } });
  const wipe = spring({ fps, frame: frame - 54, config: { damping: 18, stiffness: 120 } });
  const circle = interpolate(wipe, [0, 1], [0, 1850]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#FCFAF7", justifyContent: "center", alignItems: "center", padding: 52 }}>
      <svg width="720" height="1280" viewBox="0 0 720 1280" style={{ position: "absolute", inset: 0, opacity: 0.13 }}>
        <circle cx="360" cy="640" r={interpolate(frame, [0, 74], [200, 320])} stroke={pal.accent} strokeWidth="2.5" fill="none" />
        <circle cx="360" cy="640" r={interpolate(frame, [0, 74], [330, 460])} stroke="#0F172A" strokeWidth="1.5" strokeDasharray="8 12" fill="none" />
      </svg>

      <div style={{ marginBottom: 24, transform: `scale(${badgePop})` }}>
        {isLove ? (
          <svg width="92" height="86" viewBox="0 0 130 120" fill="none">
            <path
              d="M65 104 C65 104 14 72 14 38 C14 20 28 8 44 8 C54 8 61 14 65 22 C69 14 76 8 86 8 C102 8 116 20 116 38 C116 72 65 104 65 104 Z"
              stroke={pal.accent}
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="420"
              strokeDashoffset={420 * drawProg}
              fill={pal.accent}
              fillOpacity={interpolate(frame, [28, 44], [0, 0.18], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
            />
          </svg>
        ) : (
          <svg width="88" height="88" viewBox="0 0 100 100" fill="none">
            <path
              d="M50 8 L60 40 L92 50 L60 60 L50 92 L40 60 L8 50 L40 40 Z"
              stroke={pal.accent}
              strokeWidth="5"
              strokeLinejoin="round"
              strokeDasharray="340"
              strokeDashoffset={340 * drawProg}
              fill={pal.accent}
              fillOpacity={interpolate(frame, [28, 44], [0, 0.2], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
            />
          </svg>
        )}
      </div>

      <div
        style={{
          transform: `scale(${badgePop})`,
          backgroundColor: `${pal.accent}18`,
          border: `1.5px solid ${pal.accent}45`,
          borderRadius: 999,
          padding: "10px 24px",
          marginBottom: 24,
          fontFamily: "JakartaModern",
          fontWeight: 800,
          fontSize: 18,
          letterSpacing: "0.18em",
          color: pal.accent,
          textTransform: "uppercase",
        }}
      >
        {subtitle || "NOSSO 2026"}
      </div>

      <div style={{ textAlign: "center", width: "100%" }}>
        <MaskedLine delay={8} style={{ fontFamily: "PlayfairEditorial", fontStyle: "italic", fontWeight: 700, fontSize: title.length > 18 ? 54 : 68, lineHeight: 1.08, color: "#0F172A" }}>
          {title}
        </MaskedLine>
        <MaskedLine delay={17} style={{ fontFamily: "JakartaModern", fontWeight: 700, fontSize: 22, color: "#64748B", marginTop: 14 }}>
          Uma história que merece ficar pra sempre
        </MaskedLine>
      </div>

      {circle > 0 && (
        <div style={{ position: "absolute", width: circle, height: circle, borderRadius: "50%", backgroundColor: pal.dark, zIndex: 30 }} />
      )}
    </AbsoluteFill>
  );
};

// OPENER B: Spotify Wrapped Bold Kinetic Typography Slam + Diagonal Shutter Wipe
const OpenerKineticSlam: React.FC<CustomerMotionProps> = ({ theme, title, subtitle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;

  const band1 = interpolate(frame, [0, 74], [-180, 120]);
  const band2 = interpolate(frame, [0, 74], [140, -180]);
  const slam = spring({ fps, frame: frame - 6, config: { damping: 11, stiffness: 190, mass: 0.7 } });
  const wipeX = interpolate(frame, [56, 74], [-900, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: pal.deep, justifyContent: "center", alignItems: "center", overflow: "hidden", padding: 48 }}>
      {/* Sliding background kinetic ribbons */}
      <div style={{ position: "absolute", top: 150, left: band1, fontFamily: "JakartaModern", fontWeight: 900, fontSize: 165, color: `${pal.accent}1A`, whiteSpace: "nowrap", letterSpacing: "-0.05em" }}>
        2026 • RETROSPECTIVA • 2026
      </div>
      <div style={{ position: "absolute", bottom: 140, left: band2, fontFamily: "JakartaModern", fontWeight: 900, fontSize: 165, color: "rgba(255,255,255,0.05)", whiteSpace: "nowrap", letterSpacing: "-0.05em" }}>
        MEMÓRIAS • HISTÓRIA • AMOR
      </div>

      {/* Central glowing kinetic card */}
      <div
        style={{
          transform: `scale(${interpolate(slam, [0, 1], [1.45, 1])}) rotate(${interpolate(slam, [0, 1], [-6, 0])}deg)`,
          opacity: interpolate(slam, [0, 0.3, 1], [0, 1, 1]),
          border: `3px solid ${pal.accent}`,
          borderRadius: 40,
          padding: "56px 40px",
          width: "100%",
          textAlign: "center",
          background: `linear-gradient(150deg, ${pal.dark}EE 0%, ${pal.deep}F5 100%)`,
          boxShadow: `0 30px 90px ${pal.accent}40`,
        }}
      >
        <div style={{ fontFamily: "JakartaModern", fontWeight: 900, fontSize: 18, letterSpacing: "0.28em", color: pal.soft, textTransform: "uppercase" }}>
          {subtitle || "EDIÇÃO ESPECIAL 2026"}
        </div>
        <div style={{ fontFamily: "PlayfairEditorial", fontStyle: "italic", fontWeight: 700, fontSize: title.length > 18 ? 52 : 66, color: "#FFFFFF", lineHeight: 1.06, marginTop: 18 }}>
          {title}
        </div>
        <div style={{ margin: "26px auto 0", width: 110, height: 5, borderRadius: 99, backgroundColor: pal.accent }} />
        <div style={{ fontFamily: "JakartaModern", fontWeight: 700, fontSize: 20, color: "rgba(255,255,255,0.75)", marginTop: 22 }}>
          Os melhores capítulos do nosso ano
        </div>
      </div>

      {/* Diagonal wipe curtain */}
      <div
        style={{
          position: "absolute",
          inset: -200,
          backgroundColor: pal.accent,
          transform: `translateX(${wipeX}px) skewX(-14deg)`,
          opacity: frame > 55 ? 1 : 0,
          zIndex: 30,
        }}
      />
    </AbsoluteFill>
  );
};

// OPENER C: Luxury Velvet Ribbon Reveal + Expanding Shimmer Emblem
const OpenerVelvet: React.FC<CustomerMotionProps> = ({ theme, title, subtitle, photos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;

  const ring = spring({ fps, frame: frame - 4, config: { damping: 14, stiffness: 120 } });
  const fadeOut = interpolate(frame, [60, 74], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: pal.dark, justifyContent: "center", alignItems: "center", overflow: "hidden", opacity: fadeOut }}>
      <Img
        src={pickPhoto(photos, 0)}
        style={{ position: "absolute", inset: -40, width: "115%", height: "115%", objectFit: "cover", filter: "blur(45px) brightness(0.32)", transform: `scale(${interpolate(frame, [0, 74], [1.12, 1.0])})` }}
      />
      {/* Rotating geometric crest */}
      <div
        style={{
          position: "absolute",
          width: 470,
          height: 470,
          borderRadius: 68,
          border: `1.5px solid ${pal.soft}55`,
          transform: `scale(${ring}) rotate(${frame * 0.65}deg)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 420,
          height: 420,
          borderRadius: "50%",
          border: `2px dashed ${pal.accent}70`,
          transform: `scale(${ring}) rotate(${-frame * 0.5}deg)`,
        }}
      />

      <div style={{ textAlign: "center", padding: "0 48px", zIndex: 10 }}>
        <MaskedLine delay={6} style={{ fontFamily: "JakartaModern", fontWeight: 800, fontSize: 18, letterSpacing: "0.26em", color: pal.soft, textTransform: "uppercase" }}>
          ✦ {subtitle || "NOSSO 2026"} ✦
        </MaskedLine>
        <MaskedLine delay={14} style={{ fontFamily: "PlayfairEditorial", fontStyle: "italic", fontWeight: 700, fontSize: title.length > 18 ? 56 : 70, color: "#FFFFFF", lineHeight: 1.08, marginTop: 14, textShadow: "0 12px 35px rgba(0,0,0,0.6)" }}>
          {title}
        </MaskedLine>
        <MaskedLine delay={22} style={{ fontFamily: "JakartaModern", fontWeight: 600, fontSize: 21, color: "rgba(255,255,255,0.8)", marginTop: 16 }}>
          Preparado especialmente para você
        </MaskedLine>
      </div>
    </AbsoluteFill>
  );
};

// ============================================================================
// PHOTO ANIMATION SCENES (6 DISTINCT MULTI-PHOTO MODULES!)
// ============================================================================

// PHOTO MODULE 1: Polaroid Collage Fan-Out (4 photos)
const ScenePolaroids: React.FC<CustomerMotionProps> = ({ photos, theme, title, motionSeed = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;
  const flip = motionSeed % 2 === 0 ? -1 : 1;

  const slots = [
    { src: pickPhoto(photos, 0, motionSeed), x: -158 * flip, y: -102, rot: -13 * flip, delay: 4 },
    { src: pickPhoto(photos, 1, motionSeed), x: 162 * flip, y: -68, rot: 12 * flip, delay: 11 },
    { src: pickPhoto(photos, 2, motionSeed), x: -142 * flip, y: 185, rot: -8 * flip, delay: 18 },
    { src: pickPhoto(photos, 3, motionSeed), x: 148 * flip, y: 205, rot: 9 * flip, delay: 25 },
  ];

  const exitOp = interpolate(frame, [82, 96], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: pal.dark, justifyContent: "center", alignItems: "center", overflow: "hidden", opacity: exitOp }}>
      <div style={{ position: "absolute", width: 640, height: 640, borderRadius: "50%", background: `radial-gradient(circle, ${pal.accent}48 0%, transparent 70%)`, filter: "blur(55px)" }} />

      <div style={{ position: "absolute", top: 88, textAlign: "center", zIndex: 20, width: "100%", padding: "0 40px" }}>
        <MaskedLine delay={2} style={{ fontFamily: "JakartaModern", fontWeight: 800, fontSize: 19, letterSpacing: "0.22em", color: pal.soft }}>
          MEMÓRIAS QUE FICAM
        </MaskedLine>
        <MaskedLine delay={8} style={{ fontFamily: "PlayfairEditorial", fontStyle: "italic", fontWeight: 700, fontSize: 52, color: "#FFFFFF", marginTop: 6 }}>
          {title}
        </MaskedLine>
      </div>

      <div style={{ position: "relative", width: 720, height: 740, marginTop: 150 }}>
        {slots.map((c, idx) => {
          const p = spring({ fps, frame: frame - c.delay, config: { damping: 12, stiffness: 145, mass: 0.85 } });
          const tx = interpolate(p, [0, 1], [0, c.x]);
          const ty = interpolate(p, [0, 1], [380, c.y]);
          const rot = interpolate(p, [0, 1], [0, c.rot]) + Math.sin((frame + idx * 14) / 16) * 1.5;
          const sc = interpolate(p, [0, 1], [0.5, 1]);

          return (
            <div
              key={idx}
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: 300,
                marginLeft: -150,
                marginTop: -185,
                transform: `translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${sc})`,
                backgroundColor: "#FCFAF7",
                borderRadius: 20,
                padding: "14px 14px 44px 14px",
                boxShadow: "0 24px 55px rgba(0,0,0,0.55)",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: -11,
                  left: "50%",
                  width: 74,
                  height: 20,
                  marginLeft: -37,
                  borderRadius: 4,
                  backgroundColor: idx % 2 === 0 ? pal.accent : "#FBBF24",
                  opacity: 0.9,
                  transform: `rotate(${idx % 2 === 0 ? 3 : -3}deg)`,
                }}
              />
              <Img src={c.src} style={{ width: "100%", height: 305, objectFit: "cover", borderRadius: 12 }} />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// PHOTO MODULE 2: Opposing Split-Screen Kinetic Filmstrip (6 photos in motion!)
const SceneKineticFilmstrip: React.FC<CustomerMotionProps> = ({ photos, theme, motionSeed = 2 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;

  const enter = spring({ fps, frame: frame - 2, config: { damping: 16, stiffness: 125 } });
  const leftOffset = interpolate(frame, [0, 102], [-220, 45]);
  const rightOffset = interpolate(frame, [0, 102], [110, -195]);
  const watermarkX = interpolate(frame, [0, 102], [60, -140]);
  const exitOp = interpolate(frame, [88, 102], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const leftStrip = [pickPhoto(photos, 4, motionSeed), pickPhoto(photos, 1, motionSeed), pickPhoto(photos, 6, motionSeed)];
  const rightStrip = [pickPhoto(photos, 5, motionSeed), pickPhoto(photos, 2, motionSeed), pickPhoto(photos, 7, motionSeed)];

  return (
    <AbsoluteFill style={{ backgroundColor: pal.deep, overflow: "hidden", opacity: exitOp }}>
      <div style={{ position: "absolute", top: "38%", left: watermarkX, fontFamily: "JakartaModern", fontWeight: 900, fontSize: 310, lineHeight: 0.9, color: `${pal.accent}18`, letterSpacing: "-0.06em", whiteSpace: "nowrap" }}>
        2026
      </div>

      <div style={{ position: "absolute", inset: "0 28px", display: "flex", gap: 22, transform: `scale(${interpolate(enter, [0, 1], [0.92, 1])})`, opacity: interpolate(enter, [0, 0.5, 1], [0, 1, 1]) }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 22, transform: `translateY(${leftOffset}px)` }}>
          {leftStrip.map((src, i) => (
            <div key={i} style={{ width: "100%", height: 440, borderRadius: 28, overflow: "hidden", border: "2px solid rgba(255,255,255,0.18)", boxShadow: "0 24px 48px rgba(0,0,0,0.45)" }}>
              <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${interpolate(frame, [0, 102], [1.02, 1.1])})` }} />
            </div>
          ))}
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 22, transform: `translateY(${rightOffset}px)` }}>
          {rightStrip.map((src, i) => (
            <div key={i} style={{ width: "100%", height: 440, borderRadius: 28, overflow: "hidden", border: "2px solid rgba(255,255,255,0.18)", boxShadow: "0 24px 48px rgba(0,0,0,0.45)" }}>
              <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${interpolate(frame, [0, 102], [1.09, 1.01])})` }} />
            </div>
          ))}
        </div>
      </div>

      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.08) 28%, rgba(0,0,0,0.08) 72%, rgba(0,0,0,0.82) 100%)" }} />
      <div style={{ position: "absolute", top: 66, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ backgroundColor: "rgba(0,0,0,0.55)", border: `1.5px solid ${pal.accent}90`, borderRadius: 999, padding: "9px 22px", fontFamily: "JakartaModern", fontWeight: 800, fontSize: 16, letterSpacing: "0.2em", color: "#FFFFFF" }}>
          CAPÍTULO 2026
        </div>
      </div>
      <div style={{ position: "absolute", bottom: 68, left: 36, right: 36, textAlign: "center" }}>
        <MaskedLine delay={10} style={{ fontFamily: "PlayfairEditorial", fontStyle: "italic", fontWeight: 700, fontSize: 48, color: "#FFFFFF", textShadow: "0 8px 28px rgba(0,0,0,0.65)" }}>
          Cada instante ao seu lado
        </MaskedLine>
      </div>
    </AbsoluteFill>
  );
};

// PHOTO MODULE 3: Beat-Synced 3D Kinetic Card Stack (4 rapid spotlight frames)
const SceneBeatStack: React.FC<CustomerMotionProps> = ({ photos, theme, motionSeed = 3 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;

  const badgeSets = [
    ["01 • SORRISOS", "02 • CUMPLICIDADE", "03 • NOSSO JEITO", "04 • PRA SEMPRE"],
    ["01 • MELHOR ANO", "02 • RISADAS", "03 • CONEXÃO", "04 • INESQUECÍVEL"],
    ["01 • HISTÓRIA", "02 • LEVEZA", "03 • PARCERIA", "04 • 2027 VEM AÍ"],
  ];
  const labels = badgeSets[motionSeed % badgeSets.length];

  const cards = [
    { src: pickPhoto(photos, 3, motionSeed), label: labels[0], start: 0, rot: -5 },
    { src: pickPhoto(photos, 4, motionSeed), label: labels[1], start: 22, rot: 4 },
    { src: pickPhoto(photos, 5, motionSeed), label: labels[2], start: 44, rot: -3.5 },
    { src: pickPhoto(photos, 0, motionSeed), label: labels[3], start: 66, rot: 2 },
  ];

  const exitOp = interpolate(frame, [90, 102], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: "#FCFAF7", justifyContent: "center", alignItems: "center", overflow: "hidden", opacity: exitOp }}>
      <div style={{ position: "absolute", width: 780, height: 780, borderRadius: "50%", background: `radial-gradient(circle, ${pal.accent}32 0%, transparent 68%)`, filter: "blur(60px)", transform: `scale(${1 + Math.sin(frame * 0.12) * 0.08})` }} />

      <div style={{ position: "absolute", top: 76, textAlign: "center", zIndex: 10 }}>
        <div style={{ fontFamily: "JakartaModern", fontWeight: 800, fontSize: 17, letterSpacing: "0.24em", color: pal.accent }}>NOSSOS DESTAQUES</div>
        <div style={{ fontFamily: "PlayfairEditorial", fontStyle: "italic", fontWeight: 700, fontSize: 48, color: "#0F172A", marginTop: 4 }}>Momentos inesquecíveis</div>
      </div>

      <div style={{ position: "relative", width: 540, height: 740, marginTop: 115, perspective: 1200 }}>
        {cards.map((card, i) => {
          if (frame < card.start) return null;
          const local = frame - card.start;
          const pop = spring({ fps, frame: local, config: { damping: 12, stiffness: 185, mass: 0.72 } });
          const ty = interpolate(pop, [0, 1], [420, i * 10 - 15]);
          const sc = interpolate(pop, [0, 1], [0.72, 1]);
          const rotZ = interpolate(pop, [0, 1], [card.rot * 3, card.rot]);
          const rotX = interpolate(pop, [0, 1], [24, 0]);
          const flash = interpolate(local, [0, 4, 14], [0.55, 0.25, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

          return (
            <div key={i} style={{ position: "absolute", inset: 0, borderRadius: 36, overflow: "hidden", backgroundColor: "#0F172A", border: "8px solid #FFFFFF", boxShadow: "0 30px 70px rgba(15,23,42,0.28)", transform: `translateY(${ty}px) scale(${sc}) rotateX(${rotX}deg) rotateZ(${rotZ}deg)`, zIndex: 10 + i }}>
              <Img src={card.src} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${interpolate(local, [0, 40], [1.1, 1.02], { extrapolateRight: "clamp" })})` }} />
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.08) 55%, rgba(0,0,0,0.75) 100%)" }} />
              <div style={{ position: "absolute", inset: 0, backgroundColor: "#FFFFFF", opacity: flash }} />
              <div style={{ position: "absolute", bottom: 26, left: 26, backgroundColor: pal.accent, color: "#FFFFFF", borderRadius: 999, padding: "9px 20px", fontFamily: "JakartaModern", fontWeight: 800, fontSize: 16, letterSpacing: "0.14em", boxShadow: "0 8px 20px rgba(0,0,0,0.3)" }}>
                {card.label}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// PHOTO MODULE 4 (NEW): Vogue Architectural Asymmetric Bento Mosaic (5 photos snapping in!)
const SceneMagazineBento: React.FC<CustomerMotionProps> = ({ photos, theme, title, motionSeed = 4 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;

  const p0 = spring({ fps, frame: frame - 3, config: { damping: 14, stiffness: 150 } });
  const p1 = spring({ fps, frame: frame - 11, config: { damping: 14, stiffness: 150 } });
  const p2 = spring({ fps, frame: frame - 19, config: { damping: 14, stiffness: 150 } });
  const p3 = spring({ fps, frame: frame - 27, config: { damping: 14, stiffness: 150 } });
  const p4 = spring({ fps, frame: frame - 35, config: { damping: 14, stiffness: 150 } });
  const exitOp = interpolate(frame, [88, 102], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: "#FCFAF7", padding: "54px 30px", overflow: "hidden", opacity: exitOp }}>
      {/* Editorial Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderBottom: "2px solid #0F172A", paddingBottom: 14, marginBottom: 22 }}>
        <div>
          <div style={{ fontFamily: "JakartaModern", fontWeight: 800, fontSize: 15, letterSpacing: "0.24em", color: pal.accent }}>EDIÇÃO COLECIONADOR</div>
          <div style={{ fontFamily: "PlayfairEditorial", fontStyle: "italic", fontWeight: 700, fontSize: 44, color: "#0F172A", lineHeight: 1.05 }}>{title}</div>
        </div>
        <div style={{ fontFamily: "JakartaModern", fontWeight: 900, fontSize: 34, color: "#0F172A" }}>’26</div>
      </div>

      {/* Architectural Bento Grid */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16, flex: 1 }}>
        {/* Top Row: Large Left + 2 Stacked Right */}
        <div style={{ display: "flex", gap: 16, height: 520 }}>
          <div style={{ flex: 1.25, borderRadius: 24, overflow: "hidden", transform: `scale(${interpolate(p0, [0, 1], [0.82, 1])})`, opacity: p0, boxShadow: "0 18px 40px rgba(15,23,42,0.14)" }}>
            <Img src={pickPhoto(photos, 0, motionSeed)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${interpolate(frame, [0, 102], [1.0, 1.08])})` }} />
          </div>
          <div style={{ flex: 0.95, display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ flex: 1, borderRadius: 24, overflow: "hidden", transform: `translateX(${interpolate(p1, [0, 1], [90, 0])}px)`, opacity: p1, boxShadow: "0 16px 34px rgba(15,23,42,0.12)" }}>
              <Img src={pickPhoto(photos, 1, motionSeed)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <div style={{ flex: 1, borderRadius: 24, overflow: "hidden", transform: `translateX(${interpolate(p2, [0, 1], [90, 0])}px)`, opacity: p2, boxShadow: "0 16px 34px rgba(15,23,42,0.12)" }}>
              <Img src={pickPhoto(photos, 2, motionSeed)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
          </div>
        </div>

        {/* Bottom Row: 2 Wide Cards + Accent Pill */}
        <div style={{ display: "flex", gap: 16, height: 470 }}>
          <div style={{ flex: 1, borderRadius: 24, overflow: "hidden", transform: `translateY(${interpolate(p3, [0, 1], [110, 0])}px)`, opacity: p3, boxShadow: "0 16px 34px rgba(15,23,42,0.12)" }}>
            <Img src={pickPhoto(photos, 3, motionSeed)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${interpolate(frame, [0, 102], [1.08, 1.0])})` }} />
          </div>
          <div style={{ flex: 1.15, borderRadius: 24, overflow: "hidden", position: "relative", transform: `translateY(${interpolate(p4, [0, 1], [110, 0])}px)`, opacity: p4, boxShadow: "0 16px 34px rgba(15,23,42,0.12)" }}>
            <Img src={pickPhoto(photos, 4, motionSeed)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            <div style={{ position: "absolute", bottom: 16, right: 16, backgroundColor: pal.accent, color: "#FFFFFF", borderRadius: 999, padding: "8px 18px", fontFamily: "JakartaModern", fontWeight: 800, fontSize: 15, letterSpacing: "0.14em" }}>
              NOSSO ANO ✦
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// PHOTO MODULE 5 (NEW): Orbital 3D Floating Memory Ring (6 photos orbiting in depth!)
const SceneOrbitalRing: React.FC<CustomerMotionProps> = ({ photos, theme, title, motionSeed = 5 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;
  const dir = motionSeed % 2 === 0 ? 1 : -1;

  const enter = spring({ fps, frame: frame - 3, config: { damping: 14, stiffness: 120 } });
  const exitOp = interpolate(frame, [88, 102], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const orbitItems = [0, 1, 2, 3, 4].map((i) => {
    const baseAngle = (i / 5) * Math.PI * 2 + (frame * 0.036 * dir);
    const x = Math.sin(baseAngle) * 235;
    const z = Math.cos(baseAngle); // -1 (back) to +1 (front)
    const y = Math.cos(baseAngle * 2) * 32 + (z * 75);
    const scale = interpolate(z, [-1, 1], [0.58, 1.08]);
    const opacity = interpolate(z, [-1, -0.3, 1], [0.35, 0.72, 1]);
    return { i, src: pickPhoto(photos, i + 1, motionSeed), x, y, z, scale, opacity };
  });

  // Depth sort back-to-front
  orbitItems.sort((a, b) => a.z - b.z);

  return (
    <AbsoluteFill style={{ backgroundColor: pal.deep, justifyContent: "center", alignItems: "center", overflow: "hidden", opacity: exitOp }}>
      <div style={{ position: "absolute", width: 680, height: 680, borderRadius: "50%", background: `radial-gradient(circle, ${pal.accent}42 0%, transparent 68%)`, filter: "blur(65px)" }} />

      <div style={{ position: "absolute", top: 94, textAlign: "center", zIndex: 5 }}>
        <MaskedLine delay={3} style={{ fontFamily: "JakartaModern", fontWeight: 800, fontSize: 18, letterSpacing: "0.24em", color: pal.soft }}>
          NOSSO UNIVERSO
        </MaskedLine>
        <MaskedLine delay={10} style={{ fontFamily: "PlayfairEditorial", fontStyle: "italic", fontWeight: 700, fontSize: 54, color: "#FFFFFF", marginTop: 6 }}>
          {title}
        </MaskedLine>
      </div>

      {/* 3D Orbital Cards */}
      <div style={{ position: "relative", width: 720, height: 760, marginTop: 90, transform: `scale(${interpolate(enter, [0, 1], [0.75, 1])})` }}>
        {orbitItems.map((item) => (
          <div
            key={item.i}
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: 320,
              height: 430,
              marginLeft: -160,
              marginTop: -215,
              borderRadius: 30,
              overflow: "hidden",
              border: "4px solid rgba(255,255,255,0.85)",
              boxShadow: "0 28px 65px rgba(0,0,0,0.65)",
              transform: `translate(${item.x}px, ${item.y}px) scale(${item.scale})`,
              opacity: item.opacity,
            }}
          >
            <Img src={item.src} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        ))}
      </div>

      <div style={{ position: "absolute", bottom: 72, fontFamily: "JakartaModern", fontWeight: 700, fontSize: 18, letterSpacing: "0.18em", color: "rgba(255,255,255,0.65)" }}>
        CADA FOTO CONTA UMA HISTÓRIA
      </div>
    </AbsoluteFill>
  );
};

// PHOTO MODULE 6 (NEW): Widescreen Cinema Diptyque + Counter-Panning Ken Burns + Film Timecode
const SceneCinemaDiptyque: React.FC<CustomerMotionProps> = ({ photos, theme, motionSeed = 6 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;

  const open = spring({ fps, frame: frame - 3, config: { damping: 16, stiffness: 130 } });
  const swap = interpolate(frame, [46, 60], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const panLeft = interpolate(frame, [0, 102], [-28, 28]);
  const panRight = interpolate(frame, [0, 102], [28, -28]);
  const exitOp = interpolate(frame, [88, 102], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: "#08080C", padding: "58px 28px", justifyContent: "space-between", overflow: "hidden", opacity: exitOp }}>
      {/* Top Cinema Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: pal.accent, opacity: Math.sin(frame * 0.28) > 0 ? 1 : 0.35 }} />
          <span style={{ fontFamily: "JakartaModern", fontWeight: 800, fontSize: 16, letterSpacing: "0.2em", color: "#FFFFFF" }}>REC • 2026</span>
        </div>
        <span style={{ fontFamily: "JakartaModern", fontWeight: 700, fontSize: 15, color: "rgba(255,255,255,0.55)" }}>00:18:24</span>
      </div>

      {/* Top Widescreen Frame */}
      <div style={{ position: "relative", height: 470, borderRadius: 28, overflow: "hidden", border: "1.5px solid rgba(255,255,255,0.16)", transform: `translateX(${interpolate(open, [0, 1], [-180, 0])}px)`, opacity: open }}>
        <Img src={pickPhoto(photos, 2, motionSeed)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(1.14) translateX(${panLeft}px)` }} />
        <Img src={pickPhoto(photos, 5, motionSeed)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: swap, transform: `scale(1.14) translateX(${panLeft}px)` }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, transparent 55%, rgba(0,0,0,0.6) 100%)" }} />
      </div>

      {/* Center Editorial Divider Quote */}
      <div style={{ textAlign: "center", padding: "6px 12px" }}>
        <div style={{ fontFamily: "PlayfairEditorial", fontStyle: "italic", fontWeight: 700, fontSize: 42, color: pal.soft }}>
          Cena após cena juntos
        </div>
      </div>

      {/* Bottom Widescreen Frame */}
      <div style={{ position: "relative", height: 470, borderRadius: 28, overflow: "hidden", border: "1.5px solid rgba(255,255,255,0.16)", transform: `translateX(${interpolate(open, [0, 1], [180, 0])}px)`, opacity: open }}>
        <Img src={pickPhoto(photos, 3, motionSeed)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(1.14) translateX(${panRight}px)` }} />
        <Img src={pickPhoto(photos, 6, motionSeed)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: swap, transform: `scale(1.14) translateX(${panRight}px)` }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.25) 0%, transparent 45%, rgba(0,0,0,0.55) 100%)" }} />
      </div>
    </AbsoluteFill>
  );
};

// ============================================================================
// SCENE 5: 3D PERSPECTIVE TITANIUM IPHONE SHOWCASE (LIVE EQUALIZER + QUOTE + COUNTER)
// ============================================================================
const ScenePhoneShowcase: React.FC<CustomerMotionProps> = ({
  photos,
  theme,
  mode,
  title,
  quote,
  startDate,
  musicLabel,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;
  const elapsed = getElapsedParts(startDate);
  const liveSec = ((elapsed?.s ?? 10) + Math.floor(frame / 30)) % 60;

  const enter = spring({ fps, frame: frame - 3, config: { damping: 14, stiffness: 115 } });
  const rotY = interpolate(enter, [0, 1], [-22, 0]);
  const rotX = interpolate(enter, [0, 1], [10, 0]);
  const ty = interpolate(enter, [0, 1], [190, 0]);
  const sc = interpolate(enter, [0, 1], [0.86, 1]);
  const kb = interpolate(frame, [0, 106], [1.0, 1.09]);
  const swapOp = interpolate(frame, [48, 64], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const hero1 = pickPhoto(photos, 0, 0);
  const hero2 = pickPhoto(photos, photos.length > 1 ? photos.length - 1 : 0, 0);

  return (
    <AbsoluteFill style={{ backgroundColor: "#090A10", justifyContent: "center", alignItems: "center", overflow: "hidden" }}>
      <Img src={hero1} style={{ position: "absolute", inset: -40, width: "115%", height: "115%", objectFit: "cover", filter: "blur(55px) brightness(0.4)" }} />

      <div style={{ perspective: 1100, zIndex: 15 }}>
        <div
          style={{
            width: 520,
            height: 960,
            borderRadius: 54,
            border: "10px solid #1E293B",
            boxShadow: `0 36px 90px rgba(0,0,0,0.75), 0 0 70px ${pal.accent}35`,
            overflow: "hidden",
            position: "relative",
            backgroundColor: "#0F172A",
            transform: `translateY(${ty}px) rotateY(${rotY}deg) rotateX(${rotX}deg) scale(${sc})`,
          }}
        >
          <Img src={hero1} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(${kb})` }} />
          {photos.length > 1 && (
            <Img src={hero2} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: swapOp, transform: `scale(${kb})` }} />
          )}

          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.08) 45%, rgba(0,0,0,0.9) 100%)" }} />

          {/* Bouncing Music Equalizer Pill */}
          <div style={{ position: "absolute", top: 34, left: 28, display: "flex", alignItems: "center", gap: 10, backgroundColor: "rgba(0,0,0,0.52)", border: "1px solid rgba(255,255,255,0.22)", borderRadius: 999, padding: "10px 18px" }}>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 16 }}>
              {[0, 1, 2, 3].map((b) => (
                <div key={b} style={{ width: 4, height: 5 + Math.abs(Math.sin((frame + b * 7) * 0.25)) * 11, borderRadius: 2, backgroundColor: "#25D366" }} />
              ))}
            </div>
            <span style={{ fontFamily: "JakartaModern", fontWeight: 700, fontSize: 16, color: "#FFFFFF" }}>{musicLabel}</span>
          </div>

          {/* Floating Hearts/Sparkles */}
          {[0, 1, 2, 3].map((idx) => {
            const hy = interpolate((frame + idx * 26) % 106, [0, 106], [920, 120]);
            const hx = 65 + idx * 115 + Math.sin((frame + idx * 10) / 14) * 18;
            const hop = interpolate((frame + idx * 26) % 106, [0, 18, 84, 106], [0, 0.72, 0.62, 0]);
            return mode === "casal" ? (
              <svg key={idx} width="26" height="26" viewBox="0 0 24 24" fill={pal.accent} style={{ position: "absolute", left: hx, top: hy, opacity: hop }}>
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            ) : (
              <svg key={idx} width="22" height="22" viewBox="0 0 24 24" fill="#FDE68A" style={{ position: "absolute", left: hx, top: hy, opacity: hop }}>
                <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
              </svg>
            );
          })}

          {/* Bottom User Title + Quote + Live Digit Counter */}
          <div style={{ position: "absolute", bottom: 34, left: 28, right: 28, textAlign: "center" }}>
            <div style={{ fontFamily: "PlayfairEditorial", fontStyle: "italic", fontWeight: 700, fontSize: 46, color: "#FFFFFF", lineHeight: 1.08 }}>{title}</div>
            {quote && (
              <div style={{ fontFamily: "JakartaModern", fontWeight: 500, fontSize: 18, color: "rgba(255,255,255,0.92)", marginTop: 10 }}>
                &ldquo;{quote}&rdquo;
              </div>
            )}
            {elapsed && (
              <div style={{ marginTop: 20, display: "flex", justifyContent: "space-between", gap: 6, backgroundColor: "rgba(0,0,0,0.48)", border: "1px solid rgba(255,255,255,0.18)", borderRadius: 20, padding: "14px 12px" }}>
                {[
                  { v: String(elapsed.y).padStart(2, "0"), l: "ANOS" },
                  { v: String(elapsed.m).padStart(2, "0"), l: "MESES" },
                  { v: String(elapsed.d).padStart(2, "0"), l: "DIAS" },
                  { v: String(elapsed.h).padStart(2, "0"), l: "HRS" },
                  { v: String(elapsed.min).padStart(2, "0"), l: "MIN" },
                  { v: String(liveSec).padStart(2, "0"), l: "SEG" },
                ].map((u) => (
                  <div key={u.l} style={{ flex: 1, textAlign: "center" }}>
                    <div style={{ fontFamily: "JakartaModern", fontWeight: 800, fontSize: 23, color: "#FFFFFF" }}>{u.v}</div>
                    <div style={{ fontFamily: "JakartaModern", fontWeight: 700, fontSize: 10, color: "#94A3B8" }}>{u.l}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ============================================================================
// FINALES (2 DISTINCT CELEBRATORY ENDINGS: PEARL LIGHT & MIDNIGHT FIREWORKS)
// ============================================================================
const FinaleRoll: React.FC<CustomerMotionProps & { darkMode: boolean }> = ({ title, theme, darkMode }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;

  const flipProg = spring({ fps, frame: frame - 14, config: { damping: 13, stiffness: 125 } });
  const digitY = interpolate(flipProg, [0, 1], [0, -104]);
  const burst = spring({ fps, frame: frame - 18, config: { damping: 16, stiffness: 90 } });

  const bg = darkMode ? pal.deep : "#FCFAF7";
  const fg = darkMode ? "#FFFFFF" : "#0F172A";
  const sub = darkMode ? "rgba(255,255,255,0.72)" : "#64748B";

  return (
    <AbsoluteFill style={{ backgroundColor: bg, justifyContent: "center", alignItems: "center", padding: 52, overflow: "hidden" }}>
      {darkMode && (
        <div style={{ position: "absolute", width: 650, height: 650, borderRadius: "50%", background: `radial-gradient(circle, ${pal.accent}42 0%, transparent 70%)`, filter: "blur(65px)" }} />
      )}

      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        const dist = interpolate(burst, [0, 1], [35, 250 + (i % 3) * 55]);
        const op = interpolate(frame, [18, 30, 74], [0, 0.9, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return (
          <div
            key={deg}
            style={{
              position: "absolute",
              left: 360 + Math.cos(rad) * dist - 6,
              top: 520 + Math.sin(rad) * dist - 6,
              width: i % 2 === 0 ? 12 : 9,
              height: i % 2 === 0 ? 12 : 9,
              borderRadius: i % 2 === 0 ? "50%" : 3,
              backgroundColor: i % 3 === 0 ? pal.accent : i % 3 === 1 ? "#FBBF24" : pal.soft,
              opacity: op,
              transform: `rotate(${frame * 4}deg)`,
            }}
          />
        );
      })}

      <div style={{ display: "flex", alignItems: "center", fontFamily: "JakartaModern", fontWeight: 900, fontSize: 102, color: fg, letterSpacing: "-0.04em", lineHeight: 1, marginBottom: 20 }}>
        <span>202</span>
        <div style={{ height: 104, overflow: "hidden", display: "inline-flex", flexDirection: "column", color: pal.accent }}>
          <div style={{ transform: `translateY(${digitY}px)` }}>
            <div style={{ height: 104, lineHeight: "104px" }}>6</div>
            <div style={{ height: 104, lineHeight: "104px" }}>7</div>
          </div>
        </div>
      </div>

      <div style={{ textAlign: "center" }}>
        <MaskedLine delay={10} style={{ fontFamily: "PlayfairEditorial", fontStyle: "italic", fontWeight: 700, fontSize: 56, color: fg, lineHeight: 1.1 }}>
          {title}
        </MaskedLine>
        <MaskedLine delay={18} style={{ fontFamily: "JakartaModern", fontWeight: 600, fontSize: 22, color: sub, marginTop: 14 }}>
          Que o próximo ano seja ainda mais especial
        </MaskedLine>
      </div>

      <div style={{ position: "absolute", bottom: 84, fontFamily: "JakartaModern", fontWeight: 700, fontSize: 20, color: darkMode ? "rgba(255,255,255,0.45)" : "#94A3B8" }}>
        nosso2026.timbas.app
      </div>
    </AbsoluteFill>
  );
};

// ============================================================================
// MASTER DIRECTOR: COMPOSES 5 DISTINCT RANDOMIZED MOTION DESIGN TEMPLATES
// ============================================================================
export const CustomerMotionReel: React.FC<CustomerMotionProps> = (props) => {
  const { durationInFrames } = useVideoConfig();
  const style: MotionStyleId = props.motionStyle || "editorial";

  const renderOpener = () => {
    if (style === "wrapped" || style === "revista") return <OpenerKineticSlam {...props} />;
    if (style === "cinema" || style === "galaxia") return <OpenerVelvet {...props} />;
    return <OpenerPearl {...props} />;
  };

  const renderMid1 = () => {
    if (style === "wrapped") return <SceneBeatStack {...props} />;
    if (style === "cinema") return <SceneCinemaDiptyque {...props} />;
    if (style === "revista") return <SceneMagazineBento {...props} />;
    if (style === "galaxia") return <SceneOrbitalRing {...props} />;
    return <ScenePolaroids {...props} />;
  };

  const renderMid2 = () => {
    if (style === "wrapped") return <SceneKineticFilmstrip {...props} />;
    if (style === "cinema") return <ScenePolaroids {...props} />;
    if (style === "revista") return <SceneCinemaDiptyque {...props} />;
    if (style === "galaxia") return <SceneKineticFilmstrip {...props} />;
    return <SceneMagazineBento {...props} />;
  };

  const renderMid3 = () => {
    if (style === "wrapped") return <SceneOrbitalRing {...props} />;
    if (style === "cinema") return <SceneMagazineBento {...props} />;
    if (style === "revista") return <SceneBeatStack {...props} />;
    if (style === "galaxia") return <SceneCinemaDiptyque {...props} />;
    return <SceneBeatStack {...props} />;
  };

  const darkFinale = style === "wrapped" || style === "cinema" || style === "galaxia";

  return (
    <AbsoluteFill style={{ backgroundColor: "#FCFAF7" }}>
      <style>{FONT_CSS}</style>
      {!props.disableInternalAudio && (
        <Audio
          src={staticFile(`audio/${props.musicFilename || "romance-piano.mp3"}`)}
          volume={(f) =>
            interpolate(f, [0, 18, durationInFrames - 25, durationInFrames], [0, 1, 1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
          }
        />
      )}
      <Sequence from={0} durationInFrames={74}>
        {renderOpener()}
      </Sequence>
      <Sequence from={68} durationInFrames={96}>
        {renderMid1()}
      </Sequence>
      <Sequence from={158} durationInFrames={102}>
        {renderMid2()}
      </Sequence>
      <Sequence from={254} durationInFrames={102}>
        {renderMid3()}
      </Sequence>
      <Sequence from={350} durationInFrames={104}>
        <ScenePhoneShowcase {...props} />
      </Sequence>
      <Sequence from={448} durationInFrames={92}>
        <FinaleRoll {...props} darkMode={darkFinale} />
      </Sequence>
    </AbsoluteFill>
  );
};
