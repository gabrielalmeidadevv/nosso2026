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
  disableInternalAudio?: boolean;
};

const PALETTES = {
  romance: { accent: "#F43F5E", dark: "#220813", deep: "#13050B", soft: "#FDA4AF", glow: "#FB7185" },
  aurora: { accent: "#10B981", dark: "#071B15", deep: "#04110D", soft: "#6EE7B7", glow: "#34D399" },
  dourado: { accent: "#F59E0B", dark: "#1C1406", deep: "#100B03", soft: "#FDE68A", glow: "#FBBF24" },
  noite: { accent: "#6366F1", dark: "#0B0D22", deep: "#060714", soft: "#A5B4FC", glow: "#818CF8" },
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

function pickPhoto(photos: string[], index: number): string {
  const safe = photos.length > 0 ? photos : ["/demo-couple.jpg"];
  return resolvePhotoSrc(safe[index % safe.length]);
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

// SCENE 1 (0 -> 72f): Pearl Editorial Opener + Self-Drawing Vector + Liquid Iris Wipe
const Scene1Opener: React.FC<CustomerMotionProps> = ({ mode, theme, title, subtitle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;
  const isLove = mode === "casal" || theme === "romance";

  const drawProg = interpolate(frame, [4, 40], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const badgePop = spring({ fps, frame: frame - 2, config: { damping: 13, stiffness: 180 } });
  const wipe = spring({ fps, frame: frame - 54, config: { damping: 18, stiffness: 120 } });
  const circle = interpolate(wipe, [0, 1], [0, 1850]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#FCFAF7",
        justifyContent: "center",
        alignItems: "center",
        padding: 52,
      }}
    >
      <svg width="720" height="1280" viewBox="0 0 720 1280" style={{ position: "absolute", inset: 0, opacity: 0.13 }}>
        <circle cx="360" cy="640" r={interpolate(frame, [0, 72], [200, 320])} stroke={pal.accent} strokeWidth="2.5" fill="none" />
        <circle cx="360" cy="640" r={interpolate(frame, [0, 72], [330, 460])} stroke="#0F172A" strokeWidth="1.5" strokeDasharray="8 12" fill="none" />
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
        <MaskedLine
          delay={8}
          style={{
            fontFamily: "PlayfairEditorial",
            fontStyle: "italic",
            fontWeight: 700,
            fontSize: title.length > 18 ? 54 : 68,
            lineHeight: 1.08,
            color: "#0F172A",
          }}
        >
          {title}
        </MaskedLine>
        <MaskedLine
          delay={17}
          style={{
            fontFamily: "JakartaModern",
            fontWeight: 700,
            fontSize: 22,
            color: "#64748B",
            marginTop: 14,
          }}
        >
          Uma história que merece ficar pra sempre
        </MaskedLine>
      </div>

      {circle > 0 && (
        <div
          style={{
            position: "absolute",
            width: circle,
            height: circle,
            borderRadius: "50%",
            backgroundColor: pal.dark,
            zIndex: 30,
          }}
        />
      )}
    </AbsoluteFill>
  );
};

// SCENE 2 (68 -> 162f): Spotify Wrapped Polaroid Collage Fan-Out (Photos 0, 1, 2, 3)
const Scene2Polaroids: React.FC<CustomerMotionProps> = ({ photos, theme, title }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;

  const slots = [
    { src: pickPhoto(photos, 0), x: -158, y: -102, rot: -13, delay: 4 },
    { src: pickPhoto(photos, 1), x: 162, y: -68, rot: 12, delay: 11 },
    { src: pickPhoto(photos, 2), x: -142, y: 185, rot: -8, delay: 18 },
    { src: pickPhoto(photos, 3), x: 148, y: 205, rot: 9, delay: 25 },
  ];

  const exitScale = interpolate(frame, [80, 94], [1, 1.08], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const exitOp = interpolate(frame, [80, 94], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: pal.dark,
        justifyContent: "center",
        alignItems: "center",
        overflow: "hidden",
        opacity: exitOp,
        transform: `scale(${exitScale})`,
      }}
    >
      <div
        style={{
          position: "absolute",
          width: 640,
          height: 640,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${pal.accent}48 0%, transparent 70%)`,
          filter: "blur(55px)",
        }}
      />

      <div style={{ position: "absolute", top: 92, textAlign: "center", zIndex: 20, width: "100%", padding: "0 40px" }}>
        <MaskedLine
          delay={2}
          style={{
            fontFamily: "JakartaModern",
            fontWeight: 800,
            fontSize: 19,
            letterSpacing: "0.22em",
            color: pal.soft,
          }}
        >
          MEMÓRIAS QUE FICAM
        </MaskedLine>
        <MaskedLine
          delay={8}
          style={{
            fontFamily: "PlayfairEditorial",
            fontStyle: "italic",
            fontWeight: 700,
            fontSize: 54,
            color: "#FFFFFF",
            marginTop: 6,
          }}
        >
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

// SCENE 3 (156 -> 258f): NEW Split-Screen Editorial Kinetic Filmstrip (Spotlights Photos 2, 3, 4, 5, 6+)
const Scene3KineticFilmstrip: React.FC<CustomerMotionProps> = ({ photos, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;

  const enter = spring({ fps, frame: frame - 2, config: { damping: 16, stiffness: 125 } });
  const leftOffset = interpolate(frame, [0, 102], [-220, 45]);
  const rightOffset = interpolate(frame, [0, 102], [110, -195]);
  const watermarkX = interpolate(frame, [0, 102], [60, -140]);
  const exitOp = interpolate(frame, [88, 102], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // Showcase extra photos (indices 4, 5, 2, 3, 6, 7...) so every uploaded photo shines!
  const leftStrip = [pickPhoto(photos, 4), pickPhoto(photos, 1), pickPhoto(photos, 6)];
  const rightStrip = [pickPhoto(photos, 5), pickPhoto(photos, 2), pickPhoto(photos, 7)];

  return (
    <AbsoluteFill
      style={{
        backgroundColor: pal.deep,
        overflow: "hidden",
        opacity: exitOp,
      }}
    >
      {/* Parallax giant kinetic typography watermark */}
      <div
        style={{
          position: "absolute",
          top: "38%",
          left: watermarkX,
          fontFamily: "JakartaModern",
          fontWeight: 900,
          fontSize: 310,
          lineHeight: 0.9,
          color: `${pal.accent}18`,
          letterSpacing: "-0.06em",
          whiteSpace: "nowrap",
          userSelect: "none",
        }}
      >
        2026
      </div>

      {/* Opposing Vertical Filmstrips */}
      <div
        style={{
          position: "absolute",
          inset: "0 28px",
          display: "flex",
          gap: 22,
          transform: `scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
          opacity: interpolate(enter, [0, 0.5, 1], [0, 1, 1]),
        }}
      >
        {/* Left column sliding DOWN */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: 22,
            transform: `translateY(${leftOffset}px)`,
          }}
        >
          {leftStrip.map((src, i) => (
            <div
              key={i}
              style={{
                width: "100%",
                height: 440,
                borderRadius: 28,
                overflow: "hidden",
                border: "2px solid rgba(255,255,255,0.18)",
                boxShadow: "0 24px 48px rgba(0,0,0,0.45)",
                position: "relative",
              }}
            >
              <Img
                src={src}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  transform: `scale(${interpolate(frame, [0, 102], [1.02, 1.1])})`,
                }}
              />
            </div>
          ))}
        </div>

        {/* Right column sliding UP */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: 22,
            transform: `translateY(${rightOffset}px)`,
          }}
        >
          {rightStrip.map((src, i) => (
            <div
              key={i}
              style={{
                width: "100%",
                height: 440,
                borderRadius: 28,
                overflow: "hidden",
                border: "2px solid rgba(255,255,255,0.18)",
                boxShadow: "0 24px 48px rgba(0,0,0,0.45)",
                position: "relative",
              }}
            >
              <Img
                src={src}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  transform: `scale(${interpolate(frame, [0, 102], [1.09, 1.01])})`,
                }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Vignette + Floating Editorial Chapter Ribbon */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.08) 28%, rgba(0,0,0,0.08) 72%, rgba(0,0,0,0.82) 100%)",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 66,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <div
          style={{
            backgroundColor: "rgba(0,0,0,0.55)",
            border: `1.5px solid ${pal.accent}90`,
            borderRadius: 999,
            padding: "9px 22px",
            fontFamily: "JakartaModern",
            fontWeight: 800,
            fontSize: 16,
            letterSpacing: "0.2em",
            color: "#FFFFFF",
          }}
        >
          CAPÍTULO 2026
        </div>
      </div>

      <div style={{ position: "absolute", bottom: 68, left: 36, right: 36, textAlign: "center" }}>
        <MaskedLine
          delay={10}
          style={{
            fontFamily: "PlayfairEditorial",
            fontStyle: "italic",
            fontWeight: 700,
            fontSize: 48,
            color: "#FFFFFF",
            textShadow: "0 8px 28px rgba(0,0,0,0.65)",
          }}
        >
          Cada instante ao seu lado
        </MaskedLine>
      </div>
    </AbsoluteFill>
  );
};

// SCENE 4 (252 -> 354f): NEW Beat-Synced 3D Kinetic Card Stack (Spotlight Rapid Burst for Multi-Photos)
const Scene4BeatStack: React.FC<CustomerMotionProps> = ({ photos, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;

  // Pick up to 4 distinct spotlight frames favoring later photos too
  const total = Math.max(photos.length, 1);
  const deckIndices =
    total >= 6
      ? [3, 4, 5, 0]
      : total >= 4
      ? [2, 3, 1, 0]
      : [0, 1, 2, 0];

  const cards = [
    { src: pickPhoto(photos, deckIndices[0]), label: "01 • SORRISOS", start: 0, rot: -5 },
    { src: pickPhoto(photos, deckIndices[1]), label: "02 • CUMPLICIDADE", start: 22, rot: 4 },
    { src: pickPhoto(photos, deckIndices[2]), label: "03 • NOSSO JEITO", start: 44, rot: -3.5 },
    { src: pickPhoto(photos, deckIndices[3]), label: "04 • PRA SEMPRE", start: 66, rot: 2 },
  ];

  const exitOp = interpolate(frame, [90, 102], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#FCFAF7",
        justifyContent: "center",
        alignItems: "center",
        overflow: "hidden",
        opacity: exitOp,
      }}
    >
      {/* Dynamic soft radial color aura */}
      <div
        style={{
          position: "absolute",
          width: 780,
          height: 780,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${pal.accent}32 0%, transparent 68%)`,
          filter: "blur(60px)",
          transform: `scale(${1 + Math.sin(frame * 0.12) * 0.08})`,
        }}
      />

      <div style={{ position: "absolute", top: 76, textAlign: "center", zIndex: 10 }}>
        <div
          style={{
            fontFamily: "JakartaModern",
            fontWeight: 800,
            fontSize: 17,
            letterSpacing: "0.24em",
            color: pal.accent,
          }}
        >
          NOSSOS DESTAQUES
        </div>
        <div
          style={{
            fontFamily: "PlayfairEditorial",
            fontStyle: "italic",
            fontWeight: 700,
            fontSize: 48,
            color: "#0F172A",
            marginTop: 4,
          }}
        >
          Momentos inesquecíveis
        </div>
      </div>

      {/* Stacked 3D Spring Cards slamming in on the beat */}
      <div style={{ position: "relative", width: 540, height: 740, marginTop: 115, perspective: 1200 }}>
        {cards.map((card, i) => {
          if (frame < card.start) return null;
          const local = frame - card.start;
          const pop = spring({
            fps,
            frame: local,
            config: { damping: 12, stiffness: 185, mass: 0.72 },
          });
          const ty = interpolate(pop, [0, 1], [420, i * 10 - 15]);
          const sc = interpolate(pop, [0, 1], [0.72, 1]);
          const rotZ = interpolate(pop, [0, 1], [card.rot * 3, card.rot]);
          const rotX = interpolate(pop, [0, 1], [24, 0]);
          const flash = interpolate(local, [0, 4, 14], [0.55, 0.25, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });

          return (
            <div
              key={i}
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: 36,
                overflow: "hidden",
                backgroundColor: "#0F172A",
                border: "8px solid #FFFFFF",
                boxShadow: "0 30px 70px rgba(15,23,42,0.28)",
                transform: `translateY(${ty}px) scale(${sc}) rotateX(${rotX}deg) rotateZ(${rotZ}deg)`,
                zIndex: 10 + i,
              }}
            >
              <Img
                src={card.src}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  transform: `scale(${interpolate(local, [0, 40], [1.1, 1.02], { extrapolateRight: "clamp" })})`,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "linear-gradient(180deg, rgba(0,0,0,0.08) 55%, rgba(0,0,0,0.75) 100%)",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backgroundColor: "#FFFFFF",
                  opacity: flash,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  bottom: 26,
                  left: 26,
                  display: "inline-flex",
                  alignItems: "center",
                  backgroundColor: pal.accent,
                  color: "#FFFFFF",
                  borderRadius: 999,
                  padding: "9px 20px",
                  fontFamily: "JakartaModern",
                  fontWeight: 800,
                  fontSize: 16,
                  letterSpacing: "0.14em",
                  boxShadow: "0 8px 20px rgba(0,0,0,0.3)",
                }}
              >
                {card.label}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// SCENE 5 (348 -> 454f): 3D Perspective Titanium iPhone Showcase + Live Equalizer + Quote + Ticking Counter
const Scene5PhoneShowcase: React.FC<CustomerMotionProps> = ({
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

  const hero1 = pickPhoto(photos, 0);
  const hero2 = pickPhoto(photos, photos.length > 1 ? photos.length - 1 : 0);

  return (
    <AbsoluteFill style={{ backgroundColor: "#090A10", justifyContent: "center", alignItems: "center", overflow: "hidden" }}>
      <Img
        src={hero1}
        style={{
          position: "absolute",
          inset: -40,
          width: "115%",
          height: "115%",
          objectFit: "cover",
          filter: "blur(55px) brightness(0.4)",
        }}
      />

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
          <Img
            src={hero1}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(${kb})` }}
          />
          {photos.length > 1 && (
            <Img
              src={hero2}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                opacity: swapOp,
                transform: `scale(${kb})`,
              }}
            />
          )}

          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(180deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.08) 45%, rgba(0,0,0,0.9) 100%)",
            }}
          />

          {/* Bouncing Music Equalizer Pill */}
          <div
            style={{
              position: "absolute",
              top: 34,
              left: 28,
              display: "flex",
              alignItems: "center",
              gap: 10,
              backgroundColor: "rgba(0,0,0,0.52)",
              border: "1px solid rgba(255,255,255,0.22)",
              borderRadius: 999,
              padding: "10px 18px",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 16 }}>
              {[0, 1, 2, 3].map((b) => (
                <div
                  key={b}
                  style={{
                    width: 4,
                    height: 5 + Math.abs(Math.sin((frame + b * 7) * 0.25)) * 11,
                    borderRadius: 2,
                    backgroundColor: "#25D366",
                  }}
                />
              ))}
            </div>
            <span style={{ fontFamily: "JakartaModern", fontWeight: 700, fontSize: 16, color: "#FFFFFF" }}>
              {musicLabel}
            </span>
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
            <div style={{ fontFamily: "PlayfairEditorial", fontStyle: "italic", fontWeight: 700, fontSize: 46, color: "#FFFFFF", lineHeight: 1.08 }}>
              {title}
            </div>
            {quote && (
              <div style={{ fontFamily: "JakartaModern", fontWeight: 500, fontSize: 18, color: "rgba(255,255,255,0.92)", marginTop: 10 }}>
                &ldquo;{quote}&rdquo;
              </div>
            )}
            {elapsed && (
              <div
                style={{
                  marginTop: 20,
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 6,
                  backgroundColor: "rgba(0,0,0,0.48)",
                  border: "1px solid rgba(255,255,255,0.18)",
                  borderRadius: 20,
                  padding: "14px 12px",
                }}
              >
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

// SCENE 6 (448 -> 540f): Apple Keynote 2026 -> 2027 Slot-Roll Finale + Celebratory Vector Burst
const Scene6Finale: React.FC<CustomerMotionProps> = ({ title, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;

  const flipProg = spring({ fps, frame: frame - 14, config: { damping: 13, stiffness: 125 } });
  const digitY = interpolate(flipProg, [0, 1], [0, -104]);
  const burst = spring({ fps, frame: frame - 18, config: { damping: 16, stiffness: 90 } });

  return (
    <AbsoluteFill style={{ backgroundColor: "#FCFAF7", justifyContent: "center", alignItems: "center", padding: 52, overflow: "hidden" }}>
      {/* Celebratory radiating sparkles on 6 -> 7 flip */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        const dist = interpolate(burst, [0, 1], [40, 240 + (i % 2) * 55]);
        const op = interpolate(frame, [18, 30, 72], [0, 0.85, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return (
          <div
            key={deg}
            style={{
              position: "absolute",
              left: 360 + Math.cos(rad) * dist - 6,
              top: 520 + Math.sin(rad) * dist - 6,
              width: 12,
              height: 12,
              borderRadius: i % 2 === 0 ? "50%" : 3,
              backgroundColor: i % 2 === 0 ? pal.accent : "#F59E0B",
              opacity: op,
              transform: `rotate(${frame * 4}deg)`,
            }}
          />
        );
      })}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          fontFamily: "JakartaModern",
          fontWeight: 900,
          fontSize: 102,
          color: "#0F172A",
          letterSpacing: "-0.04em",
          lineHeight: 1,
          marginBottom: 20,
        }}
      >
        <span>202</span>
        <div style={{ height: 104, overflow: "hidden", display: "inline-flex", flexDirection: "column", color: pal.accent }}>
          <div style={{ transform: `translateY(${digitY}px)` }}>
            <div style={{ height: 104, lineHeight: "104px" }}>6</div>
            <div style={{ height: 104, lineHeight: "104px" }}>7</div>
          </div>
        </div>
      </div>

      <div style={{ textAlign: "center" }}>
        <MaskedLine
          delay={10}
          style={{
            fontFamily: "PlayfairEditorial",
            fontStyle: "italic",
            fontWeight: 700,
            fontSize: 56,
            color: "#0F172A",
            lineHeight: 1.1,
          }}
        >
          {title}
        </MaskedLine>
        <MaskedLine
          delay={18}
          style={{
            fontFamily: "JakartaModern",
            fontWeight: 600,
            fontSize: 22,
            color: "#64748B",
            marginTop: 14,
          }}
        >
          Que o próximo ano seja ainda mais especial
        </MaskedLine>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 84,
          fontFamily: "JakartaModern",
          fontWeight: 700,
          fontSize: 20,
          color: "#94A3B8",
        }}
      >
        nosso2026.timbas.app
      </div>
    </AbsoluteFill>
  );
};

export const CustomerMotionReel: React.FC<CustomerMotionProps> = (props) => {
  const { durationInFrames } = useVideoConfig();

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
        <Scene1Opener {...props} />
      </Sequence>
      <Sequence from={68} durationInFrames={94}>
        <Scene2Polaroids {...props} />
      </Sequence>
      <Sequence from={156} durationInFrames={102}>
        <Scene3KineticFilmstrip {...props} />
      </Sequence>
      <Sequence from={252} durationInFrames={102}>
        <Scene4BeatStack {...props} />
      </Sequence>
      <Sequence from={348} durationInFrames={106}>
        <Scene5PhoneShowcase {...props} />
      </Sequence>
      <Sequence from={448} durationInFrames={92}>
        <Scene6Finale {...props} />
      </Sequence>
    </AbsoluteFill>
  );
};
