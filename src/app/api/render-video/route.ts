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
export const maxDuration = 120;

// Serialize renders so Chromium memory never spikes on VPS
let renderQueue: Promise<unknown> = Promise.resolve();

function enqueueRender<T>(fn: () => Promise<T>): Promise<T> {
  const next = renderQueue.then(fn, fn);
  renderQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export async function POST(req: NextRequest) {
  try {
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
      // ZERO-STORAGE MODE: Photos come ephemerally from the user's browser, never saved to server disk!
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

    // Ephemeral render: written only to /tmp, streamed straight back to browser, and wiped in finally!
    const mp4Buffer = await enqueueRender(async () => {
      const workDir = path.join(os.tmpdir(), `nosso2026-motion-${crypto.randomUUID()}`);
      await fs.mkdir(workDir, { recursive: true });
      await fs.mkdir("/tmp/chromium-config", { recursive: true }).catch(() => {});
      await fs.mkdir("/tmp/chromium-cache", { recursive: true }).catch(() => {});
      const outputLocation = path.join(workDir, "nosso-2026-motion.mp4");

      const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || null;
      const chromiumOptions = {
        disableWebSecurity: true,
        ignoreCertificateErrors: true,
        gl: "swangle" as const,
      };

      try {
        const composition = await selectComposition({
          serveUrl: bundleDir,
          id: "CustomerMotionReel",
          inputProps,
          browserExecutable,
          timeoutInMilliseconds: 90000,
          chromiumOptions,
        });

        await renderMedia({
          composition,
          serveUrl: bundleDir,
          codec: "h264",
          pixelFormat: "yuv420p",
          outputLocation,
          inputProps,
          concurrency: 1,
          browserExecutable,
          timeoutInMilliseconds: 90000,
          chromiumOptions,
        });

        return await fs.readFile(outputLocation);
      } finally {
        await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
      }
    });

    return new NextResponse(new Uint8Array(mp4Buffer), {
      status: 200,
      headers: {
        "Content-Type": "video/mp4",
        "Content-Disposition": 'attachment; filename="nosso-2026-motion.mp4"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Remotion render-video error:", err);
    return NextResponse.json(
      { error: "Não foi possível renderizar o vídeo Motion Design agora. Tente novamente em instantes." },
      { status: 500 }
    );
  }
}
