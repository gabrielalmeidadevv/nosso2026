import { NextRequest, NextResponse } from "next/server";
import { getStripeClient } from "@/lib/stripe";
import { markSurprisePagePaid } from "@/lib/surprise-store";

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("session_id");
  const pageId = req.nextUrl.searchParams.get("page_id") || "";

  if (!sessionId) {
    return NextResponse.json({ paid: false }, { status: 400 });
  }

  try {
    const stripe = getStripeClient();
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const paid = session.payment_status === "paid";
    if (paid) {
      const targetPageId = session.metadata?.pageId || pageId;
      if (targetPageId) {
        await markSurprisePagePaid(targetPageId);
      }
    }
    return NextResponse.json({ paid });
  } catch (err) {
    console.error("Stripe verify error:", err);
    return NextResponse.json({ paid: false }, { status: 500 });
  }
}
