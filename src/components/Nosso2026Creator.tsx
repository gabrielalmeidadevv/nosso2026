"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  Clock,
  Film,
  Heart,
  Loader2,
  Lock,
  QrCode,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { compressImageFile } from "@/lib/compress-photo";
import { SurpriseMode, SurpriseTheme } from "@/lib/surprise-store";
import { formatPriceBRL, PRODUCT_ORIGINAL_PRICE_LABEL, PRODUCT_PRICE_CENTS } from "@/lib/stripe";
import { trackMetaEvent } from "@/lib/meta-pixel";

const MODES: { id: SurpriseMode; label: string; defaultSub: string }[] = [
  { id: "casal", label: "Casal ❤️", defaultSub: "Nosso 2026" },
  { id: "familia", label: "Família 🏡", defaultSub: "Nossa Família 2026" },
  { id: "amigos", label: "Amigos 🥂", defaultSub: "Amizade de Milhões" },
];

const THEMES: { id: SurpriseTheme; label: string; swatch: string; grad: string }[] = [
  { id: "romance", label: "Romance", swatch: "bg-rose-500", grad: "from-[#2d0c1e] via-[#1a0812] to-[#0e060b]" },
  { id: "aurora", label: "Verde", swatch: "bg-[#25D366]", grad: "from-[#0c241d] via-[#071411] to-[#060d0b]" },
  { id: "dourado", label: "Virada", swatch: "bg-amber-400", grad: "from-[#2a1f0a] via-[#171106] to-[#0d0a05]" },
  { id: "noite", label: "Noite", swatch: "bg-indigo-400", grad: "from-[#171836] via-[#0a0b1a] to-[#060712]" },
];

export function Nosso2026Creator() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<SurpriseMode>("casal");
  const [theme, setTheme] = useState<SurpriseTheme>("romance");
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [message, setMessage] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const priceLabel = formatPriceBRL(PRODUCT_PRICE_CENTS);
  const activeTheme = THEMES.find((t) => t.id === theme) || THEMES[0];
  const activeMode = MODES.find((m) => m.id === mode) || MODES[0];

  const handlePhotosPicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    setError(null);
    setCompressing(true);
    try {
      const remainingSlots = 6 - photos.length;
      const toProcess = files.slice(0, remainingSlots);
      const compressed = await Promise.all(toProcess.map((f) => compressImageFile(f)));
      setPhotos((prev) => [...prev, ...compressed].slice(0, 6));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao carregar fotos. Tente novamente."
      );
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (photos.length === 0) {
      setError("Escolha pelo menos 1 foto da sua galeria (recomendado 3 a 6 fotos).");
      return;
    }
    if (!title.trim()) {
      setError("Digite os nomes de vocês ou o título da surpresa.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          theme,
          title: title.trim(),
          subtitle: activeMode.defaultSub,
          startDate,
          message: message.trim(),
          photos,
          musicId: "tropical",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro ao criar sua prévia.");
        return;
      }

      trackMetaEvent("ViewContent", {
        content_name: title.trim(),
        content_type: mode,
        value: PRODUCT_PRICE_CENTS / 100,
        currency: "BRL",
      });

      router.push(`/p/${data.id}`);
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07080d] text-white">
      {/* Top Trust Bar */}
      <div className="bg-gradient-to-r from-rose-600 via-rose-500 to-emerald-500 px-4 py-1.5 text-center text-[11px] font-extrabold tracking-wide text-white">
        ESPECIAL DE VIRADA • De {PRODUCT_ORIGINAL_PRICE_LABEL} por apenas {priceLabel} no Pix (pagamento único)
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#07080d]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <img src="/logo.jpg" alt="Nosso 2026" className="h-9 w-9 rounded-xl object-cover shadow" />
            <div>
              <span className="text-base font-extrabold tracking-tight">
                Nosso <span className="text-[#25D366]">2026</span>
              </span>
              <p className="text-[10px] font-semibold text-white/55">nosso2026.timbas.app</p>
            </div>
          </div>

          <a
            href="#criar-agora"
            className="rounded-xl bg-[#25D366] px-4 py-2 text-xs font-extrabold text-slate-950 shadow transition hover:bg-[#20bd5a]"
          >
            Criar por {priceLabel}
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:pt-10">
        <div className="grid items-start gap-8 lg:grid-cols-12">
          {/* Left: Hero + Instant 30-Second Builder */}
          <div id="criar-agora" className="lg:col-span-7">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/15 px-3 py-1 text-xs font-extrabold text-rose-300">
              <Sparkles className="h-3.5 w-3.5" />
              Pronto em 30 segundos • Direto no navegador
            </div>

            <h1 className="mt-3 text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
              Surpreenda quem você ama com fotos, música e vídeo 9:16.
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
              Escolha <strong>1 a 6 fotos da galeria</strong>, veja a prévia ao vivo grátis na hora e
              libere o <strong>link exclusivo + QR Code + vídeo HD</strong> para mandar no WhatsApp ou
              postar nos Stories por apenas <strong className="text-[#25D366]">{priceLabel}</strong>.
            </p>

            {/* Quick Trust Chips */}
            <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-bold text-white/80">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5">
                <Lock className="h-3.5 w-3.5 text-[#25D366]" />
                Pagamento seguro Stripe
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5">
                <Clock className="h-3.5 w-3.5 text-[#25D366]" />
                Pix libera na hora
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5">
                <Check className="h-3.5 w-3.5 text-[#25D366]" />
                Prévia grátis antes de pagar
              </span>
            </div>

            <form
              onSubmit={handleSubmit}
              className="mt-5 space-y-4 rounded-3xl border border-white/15 bg-white/[0.04] p-5 shadow-2xl sm:p-6"
            >
              {/* Mode Selector */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-white/65">
                  1. Pra quem é a surpresa?
                </label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-extrabold transition ${
                        mode === m.id
                          ? "border-[#25D366] bg-[#25D366]/15 text-[#25D366]"
                          : "border-white/15 bg-white/5 text-white/75 hover:bg-white/10"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Photo Picker */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-white/65">
                  2. Escolha de 1 a 6 fotos da galeria ({photos.length}/6)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotosPicked}
                  className="hidden"
                />

                {photos.length > 0 && (
                  <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {photos.map((src, idx) => (
                      <div
                        key={idx}
                        className="relative aspect-square overflow-hidden rounded-xl border border-white/15"
                      >
                        <img src={src} alt="" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setPhotos((p) => p.filter((_, i) => i !== idx))}
                          className="absolute right-1 top-1 rounded-full bg-black/75 p-1 text-white hover:bg-red-500"
                          aria-label="Remover foto"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {photos.length < 6 && (
                  <button
                    type="button"
                    disabled={compressing}
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#25D366]/50 bg-[#25D366]/5 px-4 py-4 text-sm font-extrabold text-white transition hover:border-[#25D366] hover:bg-[#25D366]/15"
                  >
                    {compressing ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin text-[#25D366]" />
                        Otimizando fotos...
                      </>
                    ) : (
                      <>
                        <Camera className="h-5 w-5 text-[#25D366]" />
                        {photos.length === 0
                          ? "Escolher fotos da galeria agora"
                          : "Adicionar mais fotos"}
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Names + Date */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-white/65">
                    3. Nomes ou título
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Gabriel & Carol"
                    maxLength={60}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-3 text-sm font-bold text-white placeholder:text-white/35 focus:border-[#25D366] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-white/65">
                    Data especial (contador ao vivo)
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-3 text-sm font-bold text-white focus:border-[#25D366] focus:outline-none"
                  />
                </div>
              </div>

              {/* Message */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-white/65">
                  4. Mensagem curta (opcional)
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={2}
                  maxLength={280}
                  placeholder="Ex: Obrigado por fazer 2026 ser o melhor ano da minha vida ❤️"
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#25D366] focus:outline-none"
                />
              </div>

              {/* Theme */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-white/65">
                  5. Cor da página
                </label>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTheme(t.id)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-bold transition ${
                        theme === t.id
                          ? "border-white bg-white/15 text-white"
                          : "border-white/15 bg-white/5 text-white/65"
                      }`}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${t.swatch}`} />
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <p className="rounded-xl bg-red-500/20 px-3.5 py-2.5 text-xs font-bold text-red-200">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-6 py-4 text-base font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-[#20bd5a] disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Montando sua prévia...
                  </>
                ) : (
                  <>Ver minha prévia ao vivo agora (Grátis)</>
                )}
              </button>

              <p className="text-center text-[11px] text-white/55">
                Você vê sua página funcionando antes de pagar • Só {priceLabel} no Pix pra liberar
              </p>
            </form>
          </div>

          {/* Right: Live Updating Phone Preview + Value Box */}
          <div className="space-y-5 lg:col-span-5">
            {/* Live Interactive Phone Mockup */}
            <div className="mx-auto max-w-[300px] overflow-hidden rounded-[34px] border-[6px] border-white/15 bg-[#09090f] shadow-2xl">
              <div className={`relative aspect-[9/15] w-full overflow-hidden bg-gradient-to-b ${activeTheme.grad} p-5 flex flex-col justify-between`}>
                {photos[0] && (
                  <img
                    src={photos[0]}
                    alt="Prévia ao vivo"
                    className="absolute inset-0 h-full w-full object-cover opacity-80"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-black/15 to-black/85" />

                <div className="relative z-10">
                  <div className="mb-3 flex gap-1">
                    <div className="h-1 flex-1 rounded-full bg-white" />
                    <div className="h-1 flex-1 rounded-full bg-white/30" />
                    <div className="h-1 flex-1 rounded-full bg-white/30" />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-400 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                    <Heart className="h-2.5 w-2.5 fill-current" />
                    {activeMode.defaultSub}
                  </span>
                  <p className="mt-2 text-2xl font-extrabold leading-tight text-white drop-shadow">
                    {title.trim() || "Gabriel & Carol"}
                  </p>
                </div>

                {!photos[0] && (
                  <div className="relative z-10 my-auto flex flex-col items-center text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-white/80 backdrop-blur-md">
                      <Camera className="h-7 w-7" />
                    </div>
                    <p className="mt-2 text-xs font-bold text-white/80">
                      Sua foto aparece aqui ao vivo
                    </p>
                  </div>
                )}

                <div className="relative z-10 space-y-2">
                  <div className="rounded-xl border border-white/15 bg-black/50 p-2.5 text-[11px] font-semibold text-white/95 backdrop-blur-md">
                    &quot;{message.trim() || "Obrigado por fazer 2026 ser o melhor ano da minha vida ❤️"}&quot;
                  </div>
                  <div className="rounded-xl border border-white/15 bg-black/60 p-2 text-center backdrop-blur-md">
                    <p className="text-[9px] font-extrabold uppercase tracking-widest text-emerald-300">
                      Compartilhando momentos há
                    </p>
                    <p className="text-[11px] font-extrabold text-white">
                      2a 4m 18d • 19h 42m 10s
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* What you get card */}
            <div className="rounded-3xl border border-white/15 bg-white/[0.04] p-5">
              <p className="text-xs font-extrabold uppercase tracking-widest text-[#25D366]">
                Tudo incluso por {priceLabel} (Pix ou Cartão)
              </p>

              <div className="mt-4 space-y-3">
                {[
                  {
                    icon: Heart,
                    title: "Página com link exclusivo que não expira",
                    desc: "Abre direto no WhatsApp com música e contador ao vivo.",
                  },
                  {
                    icon: Film,
                    title: "Vídeo 9:16 HD com música",
                    desc: "Pronto pra postar nos Stories do Instagram ou Status.",
                  },
                  {
                    icon: QrCode,
                    title: "QR Code exclusivo pra baixar",
                    desc: "Mande no Zap ou imprima junto de um presente.",
                  },
                  {
                    icon: Users,
                    title: "Casal, Família ou Amigos",
                    desc: "Sem baixar nenhum aplicativo.",
                  },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#25D366]">
                      <item.icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-white">{item.title}</p>
                      <p className="text-[11px] text-white/65">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-3.5 py-2.5 text-[11px] font-semibold text-emerald-200">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#25D366]" />
                Pagamento processado pela Stripe Brasil • Liberação imediata no Pix
              </div>
            </div>
          </div>
        </div>

        {/* Simple Trust FAQ */}
        <section className="mt-14 grid gap-4 sm:grid-cols-3">
          {[
            {
              q: "Precisa baixar algum aplicativo?",
              a: "Não. Tudo funciona direto no navegador do seu celular em 30 segundos.",
            },
            {
              q: "Como recebo depois de pagar os R$ 10?",
              a: "Na mesma hora após o Pix a página libera o link permanente, o QR Code e o download do vídeo HD com música.",
            },
            {
              q: "O link some depois?",
              a: "Não! Sua página fica salva no servidor com link único para abrir quando quiser.",
            },
          ].map((faq) => (
            <div key={faq.q} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <h2 className="text-sm font-extrabold text-white">{faq.q}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-white/70">{faq.a}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
