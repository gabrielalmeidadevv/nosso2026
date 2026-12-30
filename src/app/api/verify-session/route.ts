import { NextRequest, NextResponse } from "next/server";
import { getStripeClient } from "@/lib/stripe";
import { markSurprisePagePaid } from "@/lib/surprise-store";
import { signUnlockToken } from "@/lib/unlock-token";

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
      if (targetPageId && !targetPageId.startsWith("local_")) {
        await markSurprisePagePaid(targetPageId).catch(() => {});
      }
      const unlockToken = targetPageId ? signUnlockToken(targetPageId) : undefined;
      return NextResponse.json({ paid: true, unlockToken });
    }
    return NextResponse.json({ paid: false });
  } catch (err) {
    console.error("Stripe verify error:", err);
    return NextResponse.json({ paid: false }, { status: 500 });
  }
}
