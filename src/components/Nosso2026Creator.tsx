"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  Film,
  Heart,
  Loader2,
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

const THEMES: { id: SurpriseTheme; label: string; swatch: string }[] = [
  { id: "romance", label: "Romance", swatch: "bg-rose-500" },
  { id: "aurora", label: "Verde", swatch: "bg-[#25D366]" },
  { id: "dourado", label: "Virada", swatch: "bg-amber-400" },
  { id: "noite", label: "Noite", swatch: "bg-indigo-400" },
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
      const modeObj = MODES.find((m) => m.id === mode);
      const res = await fetch("/api/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          theme,
          title: title.trim(),
          subtitle: modeObj?.defaultSub || "Nosso 2026",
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
    <div className="min-h-screen bg-[#09090f] text-white">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#09090f]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <img src="/logo.jpg" alt="Nosso 2026" className="h-8 w-8 rounded-xl object-cover" />
            <span className="text-base font-extrabold tracking-tight">
              Nosso <span className="text-[#25D366]">2026</span>
            </span>
          </div>
          <span className="rounded-full bg-[#25D366]/15 px-3 py-1 text-xs font-extrabold text-[#25D366]">
            Prévia grátis • {priceLabel} no Pix
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:pt-10">
        <div className="grid items-start gap-8 lg:grid-cols-12">
          {/* Left: Hero + Instant 30-Second Form */}
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-3 py-1 text-xs font-extrabold text-rose-300">
              <Sparkles className="h-3.5 w-3.5" />
              Pronto em 30 segundos direto no celular
            </p>

            <h1 className="mt-3 text-3xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl">
              Transforme suas fotos em uma página surpresa + vídeo com música.
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
              Escolha de <strong>1 a 6 fotos da galeria</strong>, veja a prévia ao vivo na hora e
              libere o <strong>link com QR Code + vídeo 9:16 pros Stories</strong> por apenas{" "}
              <strong className="text-[#25D366]">{priceLabel}</strong>.
            </p>

            <form
              onSubmit={handleSubmit}
              className="mt-6 space-y-4 rounded-3xl border border-white/15 bg-white/[0.04] p-5 shadow-2xl sm:p-6"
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
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-white/65">
                    2. Escolha de 1 a 6 fotos da galeria ({photos.length}/6)
                  </label>
                </div>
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
                    className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-white/25 bg-white/5 px-4 py-4 text-sm font-extrabold text-white transition hover:border-[#25D366] hover:bg-[#25D366]/10"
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
                          ? "Escolher fotos da galeria"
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
                    Data especial (opcional)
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
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-6 py-4 text-base font-extrabold text-slate-950 shadow-lg transition hover:bg-[#20bd5a] disabled:opacity-60"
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
                Você vê tudo pronto antes de pagar • Só {priceLabel} no Pix para liberar o link + vídeo HD
              </p>
            </form>
          </div>

          {/* Right: Visual Value Summary */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-3xl border border-white/15 bg-gradient-to-br from-rose-950/60 via-slate-900 to-emerald-950/60 p-6">
              <p className="text-xs font-extrabold uppercase tracking-widest text-[#25D366]">
                O que você recebe por {priceLabel}
              </p>
              <p className="mt-1 text-xs text-white/65">
                De <span className="line-through">{PRODUCT_ORIGINAL_PRICE_LABEL}</span> por{" "}
                <strong className="text-white">{priceLabel}</strong> (pagamento único)
              </p>

              <div className="mt-5 space-y-3.5">
                {[
                  {
                    icon: Heart,
                    title: "Página Surpresa com link exclusivo",
                    desc: "Abre direto no WhatsApp da pessoa com música, fotos e contador ao vivo.",
                  },
                  {
                    icon: Film,
                    title: "Vídeo 9:16 HD com música",
                    desc: "Pronto para baixar e postar nos Stories do Instagram ou Status do WhatsApp.",
                  },
                  {
                    icon: QrCode,
                    title: "QR Code exclusivo",
                    desc: "Baixe o QR Code pronto para mandar ou imprimir junto de um presente.",
                  },
                  {
                    icon: Users,
                    title: "Casal, Família ou Amigos",
                    desc: "Funciona para namorado(a), mãe, filhos, amigos ou retrospectiva de viagem.",
                  },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#25D366]">
                      <item.icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-white">{item.title}</p>
                      <p className="text-xs leading-relaxed text-white/70">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex items-center gap-2 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-xs text-emerald-200">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#25D366]" />
                <span>Pagamento seguro via Pix ou Cartão na Stripe • Libera na hora</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              {[
                { label: "30 seg", sub: "pra criar" },
                { label: "Pix", sub: "libera na hora" },
                { label: "HD 9:16", sub: "com música" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-3"
                >
                  <p className="text-base font-extrabold text-[#25D366]">{stat.label}</p>
                  <p className="text-[11px] text-white/65">{stat.sub}</p>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-center gap-2 text-xs text-white/50">
              <Check className="h-3.5 w-3.5 text-[#25D366]" />
              <span>Sem mensalidade • Sem app pra baixar</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
