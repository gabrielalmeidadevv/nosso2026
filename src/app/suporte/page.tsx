"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  Mail,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";

const SUPPORT_EMAIL = "gabriel-pontes09@hotmail.com";

interface OrderItem {
  paymentIntentId: string;
  title: string;
  amountCents: number;
  createdAt: string;
  refunded: boolean;
  refundId: string | null;
  canRefund: boolean;
  receiptUrl: string | null;
  pageId: string | null;
}

export default function SupportPage() {
  const [email, setEmail] = useState("");
  const [searching, setSearching] = useState(false);
  const [orders, setOrders] = useState<OrderItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refundingId, setRefundingId] = useState<string | null>(null);
  const [refundNotice, setRefundNotice] = useState<string | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSearching(true);
    setError(null);
    setRefundNotice(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "lookup", email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível consultar.");
        return;
      }
      setOrders(data.orders || []);
    } catch {
      setError("Erro de conexão. Tente novamente ou envie e-mail para " + SUPPORT_EMAIL);
    } finally {
      setSearching(false);
    }
  };

  const handleRefund = async (paymentIntentId: string) => {
    if (!window.confirm("Confirmar cancelamento e reembolso integral na Stripe?")) return;
    setRefundingId(paymentIntentId);
    setError(null);
    setRefundNotice(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "refund",
          email: email.trim(),
          paymentIntentId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível estornar agora.");
        return;
      }
      setRefundNotice(
        `${data.message || "Reembolso solicitado!"} (Protocolo Stripe: ${data.refundId || "confirmado"})`
      );
      setOrders((prev) =>
        prev
          ? prev.map((o) =>
              o.paymentIntentId === paymentIntentId
                ? { ...o, refunded: true, canRefund: false, refundId: data.refundId || o.refundId }
                : o
            )
          : prev
      );
    } catch {
      setError("Erro ao processar reembolso. Envie e-mail para " + SUPPORT_EMAIL);
    } finally {
      setRefundingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B090F] px-4 py-10 text-white sm:py-16">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-xs font-bold text-white/80 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para o Nosso 2026
        </Link>

        <div className="mt-6 rounded-[30px] border border-white/10 bg-white/[0.04] p-6 shadow-2xl backdrop-blur-xl sm:p-10">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            Atendimento, Histórico &amp; Reembolso
          </span>

          <h1 className="mt-4 font-serif text-3xl font-bold italic text-white sm:text-4xl">
            Meus Pedidos, Suporte &amp; Cancelamento
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-white/70">
            Consulte seu histórico de compra, baixe seu comprovante oficial da Stripe ou solicite{" "}
            <strong className="text-white">cancelamento e reembolso integral em até 7 dias</strong>{" "}
            diretamente por aqui, sem burocracia.
          </p>

          {/* Self-Service Order History + 1-Click CDC 7-Day Refund Lookup */}
          <div className="mt-6 rounded-2xl border border-white/15 bg-black/35 p-5">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
              <Receipt className="h-4 w-4 text-[#25D366]" />
              Consultar compra / Pedir reembolso automático (7 dias)
            </h2>
            <p className="mt-1 text-xs text-white/65">
              Digite o mesmo e-mail que você informou na tela do Pix ou Cartão da Stripe:
            </p>

            <form onSubmit={handleLookup} className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seuemail@exemplo.com"
                className="flex-1 rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-sm font-semibold text-white placeholder:text-white/40 focus:border-[#25D366] focus:outline-none"
              />
              <button
                type="submit"
                disabled={searching}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 text-xs font-black text-slate-950 transition hover:bg-[#20bd5a] disabled:opacity-60"
              >
                {searching ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Buscando...
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" />
                    Consultar compra
                  </>
                )}
              </button>
            </form>

            {error && (
              <p className="mt-3 rounded-xl bg-red-500/20 px-3.5 py-2.5 text-xs font-semibold text-red-200">
                {error}
              </p>
            )}

            {refundNotice && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-3 text-xs font-semibold text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{refundNotice}</span>
              </div>
            )}

            {orders !== null && (
              <div className="mt-4 space-y-3">
                {orders.length === 0 ? (
                  <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs text-white/70">
                    Nenhuma compra paga encontrada para <strong>{email}</strong>. Se usou outro
                    e-mail no checkout, tente novamente ou fale direto em{" "}
                    <strong>{SUPPORT_EMAIL}</strong>.
                  </p>
                ) : (
                  orders.map((order) => (
                    <div
                      key={order.paymentIntentId}
                      className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-extrabold text-white">{order.title}</p>
                          <p className="text-[11px] text-white/55">
                            {new Date(order.createdAt).toLocaleString("pt-BR")} •{" "}
                            <strong className="text-white">
                              R$ {(order.amountCents / 100).toFixed(2).replace(".", ",")}
                            </strong>
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                            order.refunded
                              ? "bg-amber-400/20 text-amber-200"
                              : "bg-emerald-500/20 text-emerald-300"
                          }`}
                        >
                          {order.refunded ? "Reembolsado" : "Pago"}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {order.receiptUrl && (
                          <a
                            href={order.receiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Ver recibo Stripe
                          </a>
                        )}
                        {order.pageId && !order.pageId.startsWith("local_") && (
                          <Link
                            href={`/p/${order.pageId}`}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
                          >
                            Abrir minha página
                          </Link>
                        )}
                        {order.canRefund && (
                          <button
                            type="button"
                            disabled={refundingId === order.paymentIntentId}
                            onClick={() => handleRefund(order.paymentIntentId)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/20 px-3.5 py-2 text-xs font-extrabold text-rose-200 transition hover:bg-rose-500/35 disabled:opacity-60"
                          >
                            {refundingId === order.paymentIntentId ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Estornando...
                              </>
                            ) : (
                              <>
                                <RefreshCw className="h-3.5 w-3.5" />
                                Cancelar e pedir reembolso (7 dias)
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Direct Contact Card */}
          <div className="mt-6 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-5">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
              <Mail className="h-4 w-4" />
              E-mail oficial de suporte humano
            </div>
            <a
              href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
                "Suporte / Reembolso - Nosso 2026"
              )}`}
              className="mt-2 inline-block break-all text-lg font-black text-white underline decoration-emerald-400/60 underline-offset-4 hover:text-emerald-200"
            >
              {SUPPORT_EMAIL}
            </a>
            <p className="mt-2 text-xs leading-relaxed text-white/75">
              Precisa reenviar sua página, teve dificuldade no download do vídeo ou quer suporte
              direto? Mande um e-mail com o endereço usado no pagamento que respondemos em até 24h.
            </p>
          </div>

          {/* Legal & Privacy Details */}
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-black/25 p-5">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                <RefreshCw className="h-4 w-4 text-emerald-400" />
                Direito de Arrependimento e Reembolso (CDC Art. 49)
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-white/70">
                Garantia integral de <strong>7 dias corridos</strong> após a compra. O estorno pode
                ser solicitado automaticamente no formulário acima ou pelo e-mail{" "}
                <strong className="text-white">{SUPPORT_EMAIL}</strong>, e é devolvido direto pela
                Stripe Brasil na mesma conta Pix ou cartão utilizado.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/25 p-5">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                <Lock className="h-4 w-4 text-rose-300" />
                Privacidade e Dados (LGPD)
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-white/70">
                Suas fotos de prévia ficam salvas apenas no seu navegador. Ao baixar o vídeo HD, o
                arquivo temporário é apagado imediatamente do servidor após a entrega. Links
                compartilháveis expiram automaticamente após 14 dias e podem ser removidos antes via
                suporte.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
