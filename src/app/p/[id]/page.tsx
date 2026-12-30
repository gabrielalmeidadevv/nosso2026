import Link from "next/link";
import { getSurprisePage, markSurprisePagePaid } from "@/lib/surprise-store";
import { getStripeClient } from "@/lib/stripe";
import { SurpriseViewer } from "@/components/SurpriseViewer";

export const dynamic = "force-dynamic";

export default async function SurprisePageRoute({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ unlocked?: string; session_id?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;

  let page =
    id === "exemplo"
      ? {
          id: "exemplo",
          mode: "casal" as const,
          theme: "romance" as const,
          title: "Gabriel & Carol",
          subtitle: "Nosso 2026",
          startDate: "2024-08-12",
          message: "Obrigado por fazer 2026 ser o melhor ano da minha vida.",
          photos: [
            "/demo-couple.jpg",
            "/demo-sunset.jpg",
            "/demo-dinner.jpg",
            "/demo-cafe.jpg",
            "/demo-friends.jpg",
            "/demo-fireworks.jpg",
          ],
          musicId: "romance",
          paid: true,
          createdAt: "2026-12-30T12:00:00.000Z",
        }
      : await getSurprisePage(id);
  let justUnlocked = false;

  if (page && !page.paid && query.unlocked === "1" && query.session_id) {
    try {
      const stripe = getStripeClient();
      const session = await stripe.checkout.sessions.retrieve(query.session_id);
      if (session.payment_status === "paid") {
        const updated = await markSurprisePagePaid(id);
        if (updated) {
          page = updated;
          justUnlocked = true;
        }
      }
    } catch (err) {
      console.error("Verify payment on page load error:", err);
    }
  }

  if (!page) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#09090f] px-4 text-center text-white">
        <h1 className="text-2xl font-extrabold">Página não encontrada</h1>
        <p className="mt-2 text-sm text-white/70">
          O link pode ter expirado ou sido digitado errado.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-xl bg-[#25D366] px-5 py-3 text-sm font-extrabold text-slate-950"
        >
          Criar uma nova surpresa agora
        </Link>
      </div>
    );
  }

  return <SurpriseViewer initialPage={page} justUnlocked={justUnlocked} />;
}
