import { NextRequest, NextResponse } from "next/server";
import { markSurprisePagePaid } from "@/lib/surprise-store";
import { signUnlockToken } from "@/lib/unlock-token";

const DEFAULT_COUPONS = ["NOSSOVIP2026", "RETROVIP2026"];

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { code?: string; pageId?: string };
    const normalized = (body.code || "").trim().toUpperCase();

    const envCoupons = (process.env.FREE_COUPON_CODES || "")
      .split(",")
      .map((c) => c.trim().toUpperCase())
      .filter(Boolean);

    const allowed = new Set([...DEFAULT_COUPONS, ...envCoupons]);

    if (normalized && allowed.has(normalized)) {
      const pageId = (body.pageId || "").replace(/[^a-zA-Z0-9_-]/g, "");
      if (pageId && !pageId.startsWith("local_")) {
        await markSurprisePagePaid(pageId).catch(() => {});
      }
      const unlockToken = pageId ? signUnlockToken(pageId) : undefined;
      return NextResponse.json({ valid: true, unlockToken });
    }

    return NextResponse.json(
      { valid: false, error: "Cupom inválido ou expirado." },
      { status: 400 }
    );
  } catch {
    return NextResponse.json(
      { valid: false, error: "Erro ao validar cupom." },
      { status: 500 }
    );
  }
}
