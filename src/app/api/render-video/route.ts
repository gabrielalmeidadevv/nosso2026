import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { getSurprisePage, MotionStyleId, SurprisePageData } from "@/lib/surprise-store";
import { getMusicTrack } from "@/lib/music-tracks";
import { verifyUnlockToken } from "@/lib/unlock-token";

export const runtime = "nodejs";
export const maxDuration = 300;

interface RenderJob {
  id: string;
  status: "queued" | "rendering" | "ready" | "error";
  progress: number;
  error?: string;
  workDir?: string;
  outputPath?: string;
  createdAt: number;
}

// Ephemeral in-memory job registry (auto-wiped immediately after download or 5 min TTL)
const jobs = new Map<string, RenderJob>();
let renderQueue: Promise<unknown> = Promise.resolve();

function cleanupJob(jobId: string) {
  const job = jobs.get(jobId);
  if (!job) return;
  jobs.delete(jobId);
  if (job.workDir) {
    fs.rm(job.workDir, { recursive: true, force: true }).catch(() => {});
  }
}

function sweepExpiredJobs() {
  const now = Date.now();
  for (const [id, job] of jobs.entries()) {
    if (now - job.createdAt > 5 * 60 * 1000) {
      cleanupJob(id);
    }
  }
}

function enqueueRender(fn: () => Promise<void>) {
  const next = renderQueue.then(fn, fn);
  renderQueue = next.then(
    () => undefined,
    () => undefined
  );
}

// GET /api/render-video?jobId=xxx -> returns real progress JSON
// GET /api/render-video?jobId=xxx&download=1 -> streams MP4 and immediately deletes temp file!
export async function GET(req: NextRequest) {
  sweepExpiredJobs();
  const jobId = (req.nextUrl.searchParams.get("jobId") || "").replace(/[^a-zA-Z0-9_-]/g, "");
  const download = req.nextUrl.searchParams.get("download") === "1";

  const job = jobs.get(jobId);
  if (!job) {
    return NextResponse.json(
      { status: "error", error: "Renderização expirada. Clique para gerar novamente." },
      { status: 404 }
    );
  }

  if (download) {
    if (job.status !== "ready" || !job.outputPath) {
      return NextResponse.json(
        { status: job.status, progress: job.progress, error: job.error || "Vídeo ainda em preparo." },
        { status: 409 }
      );
    }
    try {
      const mp4Buffer = await fs.readFile(job.outputPath);
      // Zero-storage guarantee: delete temp folder immediately after reading into response!
      cleanupJob(jobId);
      return new NextResponse(new Uint8Array(mp4Buffer), {
        status: 200,
        headers: {
          "Content-Type": "video/mp4",
          "Content-Length": String(mp4Buffer.byteLength),
          "Content-Disposition": 'attachment; filename="nosso-2026-motion.mp4"',
          "Cache-Control": "no-store",
        },
      });
    } catch {
      cleanupJob(jobId);
      return NextResponse.json(
        { status: "error", error: "Não foi possível ler o arquivo gerado." },
        { status: 500 }
      );
    }
  }

  return NextResponse.json(
    {
      jobId: job.id,
      status: job.status,
      progress: job.progress,
      error: job.error,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

// POST /api/render-video -> starts ephemeral background job immediately (returns in <50ms, immune to Cloudflare 524!)
export async function POST(req: NextRequest) {
  try {
    sweepExpiredJobs();
    const body = (await req.json().catch(() => ({}))) as {
      pageId?: string;
      unlockToken?: string;
      override?: Partial<SurprisePageData>;
    };

    const pageId = (body.pageId || "").replace(/[^a-zA-Z0-9_-]/g, "");
    let page: SurprisePageData | null = null;
    let authorized = false;

    if (pageId === "exemplo") {
      authorized = true;
      page = {
        id: "exemplo",
        mode: body.override?.mode || "casal",
        theme: body.override?.theme || "romance",
        title: body.override?.title || "Gabriel & Carol",
        subtitle: body.override?.subtitle || "História de Amor",
        startDate: body.override?.startDate || "2024-08-12",
        message:
          body.override?.message ||
          "Obrigado por fazer 2026 ser o melhor ano da minha vida.",
        photos:
          body.override?.photos && body.override.photos.length > 0
            ? body.override.photos
            : [
                "/demo-couple.jpg",
                "/demo-sunset.jpg",
                "/demo-dinner.jpg",
                "/demo-cafe.jpg",
                "/demo-friends.jpg",
                "/demo-fireworks.jpg",
              ],
        musicId: body.override?.musicId || "romance",
        motionStyle: (body.override?.motionStyle as MotionStyleId) || "editorial",
        motionSeed: typeof body.override?.motionSeed === "number" ? body.override.motionSeed : 2026,
        paid: true,
        createdAt: "2026-12-30T12:00:00.000Z",
      };
    } else if (body.override && verifyUnlockToken(body.unlockToken, pageId)) {
      authorized = true;
      page = {
        id: pageId,
        mode: body.override.mode || "casal",
        theme: body.override.theme || "romance",
        title: (body.override.title || "Nosso 2026").slice(0, 60),
        subtitle: (body.override.subtitle || "Nosso 2026").slice(0, 60),
        startDate: (body.override.startDate || "").slice(0, 10),
        message: (body.override.message || "").slice(0, 400),
        photos: Array.isArray(body.override.photos) ? body.override.photos.slice(0, 8) : [],
        musicId: body.override.musicId || "romance",
        motionStyle: (body.override.motionStyle as MotionStyleId) || "editorial",
        motionSeed: typeof body.override.motionSeed === "number" ? body.override.motionSeed : 2026,
        paid: true,
        createdAt: new Date().toISOString(),
      };
    } else if (pageId && !pageId.startsWith("local_")) {
      const stored = await getSurprisePage(pageId);
      if (stored && stored.paid) {
        authorized = true;
        page = stored;
      }
    }

    if (!page || !authorized) {
      return NextResponse.json(
        { error: "Libere a página antes de gerar o vídeo Motion Design em HD." },
        { status: 403 }
      );
    }

    const bundleDir = path.join(process.cwd(), ".remotion-bundle");
    try {
      await fs.access(bundleDir);
    } catch {
      return NextResponse.json(
        { error: "Motor de Motion Design ainda não compilado neste ambiente." },
        { status: 500 }
      );
    }

    const track = getMusicTrack(page.musicId);
    const inputProps = {
      mode: page.mode,
      theme: page.theme,
      title: page.title,
      subtitle: page.subtitle || "Nosso 2026",
      quote: page.message || "",
      startDate: page.startDate || "",
      musicFilename: track.filename,
      musicLabel: track.label,
      motionStyle: page.motionStyle || "editorial",
      motionSeed: page.motionSeed || 2026,
      photos: page.photos.slice(0, 8),
    };

    const jobId = crypto.randomBytes(8).toString("hex");
    const job: RenderJob = {
      id: jobId,
      status: "queued",
      progress: 4,
      createdAt: Date.now(),
    };
    jobs.set(jobId, job);

    enqueueRender(async () => {
      const workDir = path.join(os.tmpdir(), `nosso2026-motion-${jobId}`);
      job.workDir = workDir;
      job.status = "rendering";
      job.progress = 8;

      try {
        await fs.mkdir(workDir, { recursive: true });
        await fs.mkdir("/tmp/chromium-config", { recursive: true }).catch(() => {});
        await fs.mkdir("/tmp/chromium-cache", { recursive: true }).catch(() => {});
        const outputLocation = path.join(workDir, "nosso-2026-motion.mp4");
        const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || null;
        const chromiumOptions = {
          disableWebSecurity: true,
          ignoreCertificateErrors: true,
          gl: null as null,
        };

        const composition = await selectComposition({
          serveUrl: bundleDir,
          id: "CustomerMotionReel",
          inputProps,
          browserExecutable,
          timeoutInMilliseconds: 90000,
          chromiumOptions,
        });

        job.progress = 12;

        await renderMedia({
          composition,
          serveUrl: bundleDir,
          codec: "h264",
          pixelFormat: "yuv420p",
          imageFormat: "jpeg",
          jpegQuality: 84,
          x264Preset: "ultrafast",
          crf: 25,
          scale: 0.75,
          outputLocation,
          inputProps,
          concurrency: Math.min(4, Math.max(2, os.cpus().length)),
          browserExecutable,
          timeoutInMilliseconds: 120000,
          chromiumOptions,
          onProgress: ({ progress }) => {
            job.progress = Math.max(12, Math.min(98, Math.round(12 + progress * 86)));
          },
        });

        job.outputPath = outputLocation;
        job.progress = 100;
        job.status = "ready";
      } catch (err) {
        console.error("Remotion render-video job error:", err);
        job.status = "error";
        job.error = "Não foi possível renderizar o vídeo agora. Tente novamente.";
        await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
      }
    });

    return NextResponse.json(
      { jobId, status: job.status, progress: job.progress },
      { status: 202, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("Remotion render-video start error:", err);
    return NextResponse.json(
      { error: "Erro ao iniciar renderização do vídeo." },
      { status: 500 }
    );
  }
}
