import { NextRequest, NextResponse } from "next/server";
import { createSurprisePage, SurpriseMode, SurpriseTheme } from "@/lib/surprise-store";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      mode?: SurpriseMode;
      theme?: SurpriseTheme;
      title?: string;
      subtitle?: string;
      startDate?: string;
      message?: string;
      photos?: string[];
      musicId?: string;
    };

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
      .slice(0, 6);

    if (validPhotos.length === 0) {
      return NextResponse.json(
        { error: "As fotos precisam estar em formato de imagem válido." },
        { status: 400 }
      );
    }

    const page = await createSurprisePage({
      mode: body.mode || "casal",
      theme: body.theme || "aurora",
      title: body.title.trim(),
      subtitle: (body.subtitle || "Nosso 2026").trim(),
      startDate: body.startDate || "",
      message: (body.message || "").trim(),
      photos: validPhotos,
      musicId: body.musicId || "tropical",
    });

    return NextResponse.json({ id: page.id });
  } catch (err) {
    console.error("Erro ao salvar página surpresa:", err);
    return NextResponse.json(
      { error: "Não foi possível salvar sua página agora." },
      { status: 500 }
    );
  }
}
