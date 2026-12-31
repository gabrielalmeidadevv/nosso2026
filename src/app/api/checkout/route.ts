import { NextRequest, NextResponse } from "next/server";
import { getStripeClient, PRODUCT_PRICE_CENTS } from "@/lib/stripe";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      pageId?: string;
      title?: string;
    };

    const pageId = (body.pageId || "").replace(/[^a-zA-Z0-9_-]/g, "");
    if (!pageId) {
      return NextResponse.json(
        { error: "Salve sua página antes de ir para o pagamento." },
        { status: 400 }
      );
    }

    const origin =
      req.headers.get("origin") ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      "https://nosso2026.timbas.app";

    const stripe = getStripeClient();

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      locale: "pt-BR",
      line_items: [
        {
          price_data: {
            currency: "brl",
            unit_amount: PRODUCT_PRICE_CENTS,
            product_data: {
              name: "Nosso 2026 — Página Surpresa + Vídeo 9:16 com Música",
              description:
                "Libera o vídeo Motion Design HD + link/QR Code. Garantia de reembolso em 7 dias (CDC) em nosso2026.timbas.app/suporte ou gabriel-pontes09@hotmail.com.",
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        pageId,
        title: (body.title || "Nosso 2026").slice(0, 80),
      },
      success_url: `${origin}/p/${pageId}?unlocked=1&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/p/${pageId}?canceled=1`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Stripe checkout error:", err);
    const message =
      err instanceof Error ? err.message : "Erro ao iniciar pagamento.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
