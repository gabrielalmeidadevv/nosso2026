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
  romance: { accent: "#F43F5E", dark: "#220813", soft: "#FDA4AF" },
  aurora: { accent: "#10B981", dark: "#071B15", soft: "#6EE7B7" },
  dourado: { accent: "#F59E0B", dark: "#1C1406", soft: "#FDE68A" },
  noite: { accent: "#6366F1", dark: "#0B0D22", soft: "#A5B4FC" },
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
    config: { damping: 16, stiffness: 150, mass: 0.8 },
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

// SCENE 1 (0 -> 80f): Pearl Editorial Opener + Self-Drawing Heart/Star + Iris Wipe
const Scene1: React.FC<CustomerMotionProps> = ({ mode, theme, title, subtitle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;
  const isLove = mode === "casal" || theme === "romance";

  const drawProg = interpolate(frame, [5, 45], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const badgePop = spring({ fps, frame: frame - 3, config: { damping: 13, stiffness: 170 } });
  const wipe = spring({ fps, frame: frame - 60, config: { damping: 18, stiffness: 115 } });
  const circle = interpolate(wipe, [0, 1], [0, 1800]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#FCFAF7",
        justifyContent: "center",
        alignItems: "center",
        padding: 52,
      }}
    >
      <svg width="720" height="1280" viewBox="0 0 720 1280" style={{ position: "absolute", inset: 0, opacity: 0.12 }}>
        <circle cx="360" cy="640" r={interpolate(frame, [0, 80], [210, 310])} stroke={pal.accent} strokeWidth="2.5" fill="none" />
        <circle cx="360" cy="640" r={interpolate(frame, [0, 80], [340, 440])} stroke="#0F172A" strokeWidth="1.5" strokeDasharray="8 12" fill="none" />
      </svg>

      <div style={{ marginBottom: 28, transform: `scale(${badgePop})` }}>
        {isLove ? (
          <svg width="90" height="84" viewBox="0 0 130 120" fill="none">
            <path
              d="M65 104 C65 104 14 72 14 38 C14 20 28 8 44 8 C54 8 61 14 65 22 C69 14 76 8 86 8 C102 8 116 20 116 38 C116 72 65 104 65 104 Z"
              stroke={pal.accent}
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="420"
              strokeDashoffset={420 * drawProg}
              fill={pal.accent}
              fillOpacity={interpolate(frame, [32, 48], [0, 0.16], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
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
              fillOpacity={interpolate(frame, [32, 48], [0, 0.18], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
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
          marginBottom: 26,
          fontFamily: "JakartaModern",
          fontWeight: 800,
          fontSize: 19,
          letterSpacing: "0.18em",
          color: pal.accent,
          textTransform: "uppercase",
        }}
      >
        {subtitle || "NOSSO 2026"}
      </div>

      <div style={{ textAlign: "center", width: "100%" }}>
        <MaskedLine
          delay={10}
          style={{
            fontFamily: "PlayfairEditorial",
            fontStyle: "italic",
            fontWeight: 700,
            fontSize: title.length > 18 ? 56 : 68,
            lineHeight: 1.1,
            color: "#0F172A",
          }}
        >
          {title}
        </MaskedLine>
        <MaskedLine
          delay={20}
          style={{
            fontFamily: "JakartaModern",
            fontWeight: 700,
            fontSize: 24,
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

// SCENE 2 (75 -> 175f): Spotify Wrapped Polaroid Deck Fan-Out with User's Own Photos!
const Scene2Polaroids: React.FC<CustomerMotionProps> = ({ photos, theme, title }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;
  const safePhotos = photos.length > 0 ? photos : ["/demo-couple.jpg"];

  const slots = [
    { src: safePhotos[0], x: -155, y: -100, rot: -14, delay: 5 },
    { src: safePhotos[1 % safePhotos.length], x: 160, y: -70, rot: 13, delay: 13 },
    { src: safePhotos[2 % safePhotos.length], x: -140, y: 185, rot: -8, delay: 21 },
    { src: safePhotos[3 % safePhotos.length], x: 145, y: 205, rot: 9, delay: 29 },
  ];

  const exitFade = interpolate(frame, [85, 100], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: pal.dark,
        justifyContent: "center",
        alignItems: "center",
        overflow: "hidden",
        opacity: exitFade,
      }}
    >
      <div
        style={{
          position: "absolute",
          width: 620,
          height: 620,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${pal.accent}45 0%, transparent 70%)`,
          filter: "blur(50px)",
        }}
      />

      <div style={{ position: "absolute", top: 96, textAlign: "center", zIndex: 20, width: "100%", padding: "0 40px" }}>
        <MaskedLine
          delay={2}
          style={{
            fontFamily: "JakartaModern",
            fontWeight: 700,
            fontSize: 20,
            letterSpacing: "0.2em",
            color: pal.soft,
          }}
        >
          MEMÓRIAS QUE FICAM
        </MaskedLine>
        <MaskedLine
          delay={9}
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
          const p = spring({ fps, frame: frame - c.delay, config: { damping: 12, stiffness: 135, mass: 0.9 } });
          const tx = interpolate(p, [0, 1], [0, c.x]);
          const ty = interpolate(p, [0, 1], [380, c.y]);
          const rot = interpolate(p, [0, 1], [0, c.rot]) + Math.sin((frame + idx * 14) / 18) * 1.4;
          const sc = interpolate(p, [0, 1], [0.55, 1]);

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
                  opacity: 0.88,
                  transform: `rotate(${idx % 2 === 0 ? 3 : -3}deg)`,
                }}
              />
              <Img
                src={resolvePhotoSrc(c.src)}
                style={{ width: "100%", height: 305, objectFit: "cover", borderRadius: 12 }}
              />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// SCENE 3 (170 -> 305f): 3D Perspective iPhone Showcase with User's Photos + Quote + Live Counter
const Scene3Phone: React.FC<CustomerMotionProps> = ({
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
  const safePhotos = photos.length > 0 ? photos : ["/demo-couple.jpg"];
  const elapsed = getElapsedParts(startDate);
  const liveSec = ((elapsed?.s ?? 10) + Math.floor(frame / 30)) % 60;

  const enter = spring({ fps, frame: frame - 4, config: { damping: 14, stiffness: 110 } });
  const rotY = interpolate(enter, [0, 1], [-24, 0]);
  const rotX = interpolate(enter, [0, 1], [12, 0]);
  const ty = interpolate(enter, [0, 1], [200, 0]);
  const sc = interpolate(enter, [0, 1], [0.85, 1]);
  const kb = interpolate(frame, [0, 135], [1.0, 1.09]);
  const swapOp = interpolate(frame, [60, 76], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: "#090A10", justifyContent: "center", alignItems: "center", overflow: "hidden" }}>
      <Img
        src={resolvePhotoSrc(safePhotos[0])}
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
            src={resolvePhotoSrc(safePhotos[0])}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(${kb})` }}
          />
          {safePhotos.length > 1 && (
            <Img
              src={resolvePhotoSrc(safePhotos[1])}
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
              background: "linear-gradient(180deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.08) 45%, rgba(0,0,0,0.88) 100%)",
            }}
          />

          {/* Bouncing Music Pill */}
          <div
            style={{
              position: "absolute",
              top: 34,
              left: 28,
              display: "flex",
              alignItems: "center",
              gap: 10,
              backgroundColor: "rgba(0,0,0,0.48)",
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
            const hy = interpolate((frame + idx * 28) % 110, [0, 110], [920, 120]);
            const hx = 65 + idx * 115 + Math.sin((frame + idx * 10) / 14) * 18;
            const hop = interpolate((frame + idx * 28) % 110, [0, 20, 88, 110], [0, 0.72, 0.62, 0]);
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
            <div style={{ fontFamily: "PlayfairEditorial", fontStyle: "italic", fontWeight: 700, fontSize: 48, color: "#FFFFFF", lineHeight: 1.08 }}>
              {title}
            </div>
            {quote && (
              <div style={{ fontFamily: "JakartaModern", fontWeight: 500, fontSize: 18, color: "rgba(255,255,255,0.9)", marginTop: 10 }}>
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
                  backgroundColor: "rgba(0,0,0,0.45)",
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

// SCENE 4 (300 -> 390f): Apple Keynote 2026 -> 2027 Finale with User's Title
const Scene4Finale: React.FC<CustomerMotionProps> = ({ title, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pal = PALETTES[theme] || PALETTES.romance;

  const flipProg = spring({ fps, frame: frame - 14, config: { damping: 14, stiffness: 120 } });
  const digitY = interpolate(flipProg, [0, 1], [0, -104]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#FCFAF7", justifyContent: "center", alignItems: "center", padding: 52 }}>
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
            fontSize: 58,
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
      <Sequence from={0} durationInFrames={82}>
        <Scene1 {...props} />
      </Sequence>
      <Sequence from={75} durationInFrames={100}>
        <Scene2Polaroids {...props} />
      </Sequence>
      <Sequence from={170} durationInFrames={135}>
        <Scene3Phone {...props} />
      </Sequence>
      <Sequence from={300} durationInFrames={90}>
        <Scene4Finale {...props} />
      </Sequence>
    </AbsoluteFill>
  );
};
