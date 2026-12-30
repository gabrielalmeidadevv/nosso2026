import { NextRequest, NextResponse } from "next/server";
import {
  createSurprisePage,
  MotionStyleId,
  SurpriseMode,
  SurpriseTheme,
} from "@/lib/surprise-store";
import { verifyUnlockToken } from "@/lib/unlock-token";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      pageId?: string;
      unlockToken?: string;
      mode?: SurpriseMode;
      theme?: SurpriseTheme;
      title?: string;
      subtitle?: string;
      startDate?: string;
      message?: string;
      secretNote?: string;
      photos?: string[];
      musicId?: string;
      motionStyle?: MotionStyleId;
      motionSeed?: number;
    };

    // Zero unpaid clutter on server: only paid/unlocked customers can publish a temporary share link!
    if (!verifyUnlockToken(body.unlockToken, body.pageId)) {
      return NextResponse.json(
        { error: "Apenas páginas liberadas podem gerar link compartilhável." },
        { status: 403 }
      );
    }

    if (!body.title?.trim()) {
      return NextResponse.json(
        { error: "Digite os nomes ou título da sua página." },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.photos) || body.photos.length < 1) {
      return NextResponse.json(
        { error: "Escolha pelo menos 1 foto da sua galeria." },
        { status: 400 }
      );
    }

    const validPhotos = body.photos
      .filter((p) => typeof p === "string" && p.startsWith("data:image/"))
      .slice(0, 8);

    if (validPhotos.length === 0) {
      return NextResponse.json(
        { error: "As fotos precisam estar em formato de imagem válido." },
        { status: 400 }
      );
    }

    const page = await createSurprisePage(
      {
        mode: body.mode || "casal",
        theme: body.theme || "romance",
        title: body.title.trim(),
        subtitle: (body.subtitle || "Nosso 2026").trim(),
        startDate: body.startDate || "",
        message: (body.message || "").trim(),
        secretNote: (body.secretNote || "").trim() || undefined,
        photos: validPhotos,
        musicId: body.musicId || "romance",
        motionStyle: body.motionStyle || "editorial",
        motionSeed: typeof body.motionSeed === "number" ? body.motionSeed : 2026,
      },
      { paid: true }
    );

    return NextResponse.json({ id: page.id });
  } catch (err) {
    console.error("Erro ao publicar link da página surpresa:", err);
    return NextResponse.json(
      { error: "Não foi possível publicar o link agora." },
      { status: 500 }
    );
  }
}
