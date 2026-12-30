import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { getSurprisePage, SurprisePageData } from "@/lib/surprise-store";
import { getMusicTrack } from "@/lib/music-tracks";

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
      override?: Partial<SurprisePageData>;
    };

    const pageId = (body.pageId || "").replace(/[^a-zA-Z0-9_-]/g, "");
    let page: SurprisePageData | null = null;

    if (pageId === "exemplo") {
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
        paid: true,
        createdAt: "2026-12-30T12:00:00.000Z",
      };
    } else if (pageId) {
      page = await getSurprisePage(pageId);
    }

    if (!page) {
      return NextResponse.json(
        { error: "Página não encontrada para gerar o vídeo." },
        { status: 404 }
      );
    }

    if (!page.paid) {
      return NextResponse.json(
        { error: "Libere a página antes de baixar o vídeo em Motion Design." },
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
      photos: page.photos.slice(0, 8),
    };

    const mp4Buffer = await enqueueRender(async () => {
      const workDir = path.join(os.tmpdir(), `nosso2026-motion-${crypto.randomUUID()}`);
      await fs.mkdir(workDir, { recursive: true });
      const outputLocation = path.join(workDir, "nosso-2026-motion.mp4");

      const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || null;

      try {
        const composition = await selectComposition({
          serveUrl: bundleDir,
          id: "CustomerMotionReel",
          inputProps,
          browserExecutable,
          chromiumOptions: {
            disableWebSecurity: true,
            gl: "angle",
          },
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
          chromiumOptions: {
            disableWebSecurity: true,
            gl: "angle",
          },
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
