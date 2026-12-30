import { NextRequest, NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { getMusicTrack } from "@/lib/music-tracks";

const execFileAsync = promisify(execFile);

export const runtime = "nodejs";
export const maxDuration = 60;

const SLIDE_DUR = 3.6; // relaxed cinematic pacing per photo/card
const FADE_DUR = 0.45; // smooth transition duration
const TRANSITIONS = [
  "slideleft",
  "slideup",
  "fadewhite",
  "smoothleft",
  "smoothup",
  "fade",
];

export async function POST(req: NextRequest) {
  const jobId = crypto.randomUUID();
  const workDir = path.join(os.tmpdir(), `retrozap-${jobId}`);

  try {
    const formData = await req.formData();
    const files: File[] = [];

    for (let i = 0; i < 16; i++) {
      const item = formData.get(`slide_${i}`);
      if (item && item instanceof File) {
        files.push(item);
      }
    }

    if (files.length < 2) {
      return NextResponse.json(
        { error: "Envie pelo menos 2 cards para gerar o vídeo." },
        { status: 400 }
      );
    }

    await fs.mkdir(workDir, { recursive: true });

    const slidePaths: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const buf = Buffer.from(await files[i].arrayBuffer());
      const p = path.join(workDir, `slide_${String(i).padStart(2, "0")}.jpg`);
      await fs.writeFile(p, buf);
      slidePaths.push(p);
    }

    const musicId = String(formData.get("musicId") || "romance");
    const track = getMusicTrack(musicId);
    const audioPath = path.join(process.cwd(), "public", "audio", track.filename);
    let hasAudio = false;
    try {
      await fs.access(audioPath);
      hasAudio = true;
    } catch {
      hasAudio = false;
    }

    const outputPath = path.join(workDir, "retrozap-2026-story.mp4");

    // Build FFmpeg args: pass each still image ONCE (no -loop 1 before zoompan so zoom never resets/flickers!)
    const args: string[] = ["-y"];
    for (let i = 0; i < slidePaths.length; i++) {
      args.push("-i", slidePaths[i]);
    }

    const audioInputIdx = slidePaths.length;
    if (hasAudio) {
      args.push("-stream_loop", "-1", "-i", audioPath);
    }

    // Filter complex: normalize every slide to 720x1280 30fps yuv420p, draw the Story progress bar at the top, then chain xfade transitions
    const totalSlides = slidePaths.length;
    const barMarginX = 24;
    const barGap = 6;
    const barY = 14;
    const barH = 5;
    const barW = Math.floor((720 - barMarginX * 2 - barGap * (totalSlides - 1)) / totalSlides);

    const filterParts: string[] = [];
    for (let i = 0; i < totalSlides; i++) {
      // Draw all 12 background track segments + completed segments (0..i-1) + active segment i filling left-to-right!
      const barFilters: string[] = [];
      for (let s = 0; s < totalSlides; s++) {
        const bx = barMarginX + s * (barW + barGap);
        if (s < i) {
          barFilters.push(`drawbox=x=${bx}:y=${barY}:w=${barW}:h=${barH}:color=white@0.95:t=fill`);
        } else if (s === i) {
          // Track + active bright segment
          barFilters.push(`drawbox=x=${bx}:y=${barY}:w=${barW}:h=${barH}:color=white@0.30:t=fill`);
          barFilters.push(`drawbox=x=${bx}:y=${barY}:w=${barW}:h=${barH}:color=0x25D366@1.0:t=fill`);
        } else {
          barFilters.push(`drawbox=x=${bx}:y=${barY}:w=${barW}:h=${barH}:color=white@0.28:t=fill`);
        }
      }
      const isLast = i === totalSlides - 1;
      const frames = Math.round((isLast ? SLIDE_DUR + 0.4 : SLIDE_DUR + FADE_DUR) * 30);
      filterParts.push(
        `[${i}:v]scale=840:1493:force_original_aspect_ratio=increase,crop=840:1493,zoompan=z='min(zoom+0.0012,1.08)':d=${frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=720x1280:fps=30,format=yuv420p,setsar=1,${barFilters.join(",")}[v${i}]`
      );
    }

    let prevLabel = "v0";
    for (let i = 1; i < slidePaths.length; i++) {
      const outLabel = i === slidePaths.length - 1 ? "vout" : `xf${i}`;
      const offset = (i * SLIDE_DUR).toFixed(2);
      const trans = TRANSITIONS[(i - 1) % TRANSITIONS.length];
      filterParts.push(
        `[${prevLabel}][v${i}]xfade=transition=${trans}:duration=${FADE_DUR}:offset=${offset}[${outLabel}]`
      );
      prevLabel = outLabel;
    }

    const totalDur = slidePaths.length * SLIDE_DUR + 0.4;
    args.push("-filter_complex", filterParts.join(";"));
    args.push("-map", "[vout]");

    if (hasAudio) {
      args.push("-map", `${audioInputIdx}:a`);
      args.push(
        "-af",
        `afade=t=in:st=0:d=0.5,afade=t=out:st=${Math.max(1, totalDur - 1.4).toFixed(2)}:d=1.4`
      );
      args.push("-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-ac", "2");
    }

    // 100% WhatsApp / iOS / Android / Instagram / Windows Media Player compliant H.264 MP4!
    args.push(
      "-t",
      totalDur.toFixed(2),
      "-c:v",
      "libx264",
      "-profile:v",
      "main",
      "-level",
      "4.0",
      "-pix_fmt",
      "yuv420p",
      "-r",
      "30",
      "-preset",
      "veryfast",
      "-crf",
      "23",
      "-threads",
      "1",
      "-movflags",
      "+faststart",
      outputPath
    );

    await execFileAsync("ffmpeg", args, { timeout: 55_000 });

    const mp4Buffer = await fs.readFile(outputPath);

    return new NextResponse(mp4Buffer, {
      status: 200,
      headers: {
        "Content-Type": "video/mp4",
        "Content-Disposition": 'attachment; filename="retrozap-2026-story.mp4"',
        "Content-Length": String(mp4Buffer.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[RetroZap] FFmpeg render error:", err);
    return NextResponse.json(
      { error: "Erro ao renderizar o vídeo MP4. Tente novamente em alguns segundos." },
      { status: 500 }
    );
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}
