"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  Film,
  Heart,
  Loader2,
  Lock,
  Pause,
  Play,
  QrCode,
  ShieldCheck,
  Trash2,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { compressImageFile } from "@/lib/compress-photo";
import { SurpriseMode, SurpriseTheme } from "@/lib/surprise-store";
import { MUSIC_TRACKS } from "@/lib/music-tracks";
import { AmbientHearts } from "@/components/AmbientHearts";
import { formatPriceBRL, PRODUCT_PRICE_CENTS } from "@/lib/stripe";
import { trackMetaEvent } from "@/lib/meta-pixel";

const MODES: { id: SurpriseMode; label: string; defaultSub: string; defaultMusic: string; defaultTheme: SurpriseTheme }[] = [
  { id: "casal", label: "Casal ❤️", defaultSub: "História de Amor", defaultMusic: "romance", defaultTheme: "romance" },
  { id: "familia", label: "Família 🏡", defaultSub: "Nossa Família", defaultMusic: "familia", defaultTheme: "dourado" },
  { id: "amigos", label: "Amigos 🥂", defaultSub: "Amizade de Milhões", defaultMusic: "amizade", defaultTheme: "aurora" },
];

const THEMES: { id: SurpriseTheme; label: string; swatch: string; grad: string }[] = [
  { id: "romance", label: "Rosa", swatch: "bg-rose-500", grad: "from-[#2d0c1e] via-[#1a0812] to-[#0e060b]" },
  { id: "aurora", label: "Verde", swatch: "bg-emerald-500", grad: "from-[#0c241d] via-[#071411] to-[#060d0b]" },
  { id: "dourado", label: "Dourado", swatch: "bg-amber-400", grad: "from-[#2a1f0a] via-[#171106] to-[#0d0a05]" },
  { id: "noite", label: "Noite", swatch: "bg-indigo-500", grad: "from-[#171836] via-[#0a0b1a] to-[#060712]" },
];

export function Nosso2026Creator() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const demoVideoRef = useRef<HTMLVideoElement>(null);
  const previewAudioRef = useRef<HTMLAudioElement>(null);

  const [mode, setMode] = useState<SurpriseMode>("casal");
  const [theme, setTheme] = useState<SurpriseTheme>("romance");
  const [musicId, setMusicId] = useState<string>("romance");
  const [playingPreviewMusic, setPlayingPreviewMusic] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [message, setMessage] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoMuted, setDemoMuted] = useState(true);

  const priceLabel = formatPriceBRL(PRODUCT_PRICE_CENTS);
  const activeTheme = THEMES.find((t) => t.id === theme) || THEMES[0];
  const activeMode = MODES.find((m) => m.id === mode) || MODES[0];

  const handleSelectMode = (m: (typeof MODES)[number]) => {
    setMode(m.id);
    setTheme(m.defaultTheme);
    setMusicId(m.defaultMusic);
  };

  const toggleDemoAudio = () => {
    if (!demoVideoRef.current) return;
    const nextMuted = !demoMuted;
    demoVideoRef.current.muted = nextMuted;
    if (!nextMuted) {
      demoVideoRef.current.play().catch(() => {});
    }
    setDemoMuted(nextMuted);
  };

  const toggleMusicPreview = (id: string, src: string) => {
    const audio = previewAudioRef.current;
    if (!audio) return;
    if (playingPreviewMusic === id) {
      audio.pause();
      setPlayingPreviewMusic(null);
    } else {
      audio.src = src;
      audio.play().then(() => setPlayingPreviewMusic(id)).catch(() => {});
    }
  };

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
      setError("Digite os nomes de vocês ou o título da página.");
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
          musicId,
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
    <div className="min-h-screen bg-[#FCFAF7] text-slate-900">
      <audio ref={previewAudioRef} loop preload="none" />

      {/* Clean Minimal Editorial Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FCFAF7]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.jpg"
              alt="Nosso 2026"
              className="h-9 w-9 rounded-xl object-cover shadow-xs"
            />
            <span className="font-serif text-xl font-bold italic tracking-tight text-slate-900">
              Nosso 2026
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/p/exemplo"
              className="hidden text-xs font-bold text-slate-600 transition hover:text-slate-950 sm:inline-block"
            >
              Ver exemplo pronto
            </Link>
            <a
              href="#criar"
              className="rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
            >
              Criar agora • {priceLabel}
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:pt-12">
        <div className="grid items-start gap-10 lg:grid-cols-12">
          {/* Left: Refined Headline + Studio Builder */}
          <div id="criar" className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-rose-200/80 bg-rose-50/80 px-3.5 py-1 text-xs font-bold text-rose-700">
              <Heart className="h-3 w-3 fill-current" />
              Página Surpresa + Vídeo 9:16 com Música
            </div>

            <h1 className="mt-4 text-3xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl">
              Transforme suas fotos em uma{" "}
              <span className="font-serif font-bold italic text-rose-600">
                surpresa inesquecível.
              </span>
            </h1>

            <p className="mt-3.5 max-w-xl text-base leading-relaxed text-slate-600">
              Escolha até 6 fotos da galeria, escolha a música e veja a página pronta com abertura
              de presente, contador ao vivo e vídeo HD para Stories. Libere tudo por apenas{" "}
              <strong className="text-slate-900">{priceLabel} no Pix</strong>.
            </p>

            {/* Studio Builder Card */}
            <form
              onSubmit={handleSubmit}
              className="mt-6 space-y-5 rounded-[28px] border border-stone-200/90 bg-white p-5 shadow-xl shadow-stone-900/[0.04] sm:p-7"
            >
              {/* Mode */}
              <div>
                <label className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                  1. Para quem é a surpresa?
                </label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectMode(m)}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                        mode === m.id
                          ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                          : "border-stone-200 bg-stone-50 text-slate-700 hover:bg-stone-100"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Photos */}
              <div>
                <label className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                  2. Suas fotos ({photos.length}/6)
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
                  <div className="mt-2.5 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                    {photos.map((src, idx) => (
                      <div
                        key={idx}
                        className="relative aspect-square overflow-hidden rounded-xl border border-stone-200"
                      >
                        <img src={src} alt="" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setPhotos((p) => p.filter((_, i) => i !== idx))}
                          className="absolute right-1 top-1 rounded-full bg-slate-900/80 p-1 text-white hover:bg-rose-600"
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
                    className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-stone-300 bg-stone-50/80 px-4 py-4 text-sm font-bold text-slate-800 transition hover:border-slate-900 hover:bg-stone-100"
                  >
                    {compressing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-slate-700" />
                        Otimizando fotos...
                      </>
                    ) : (
                      <>
                        <Camera className="h-4 w-4 text-rose-600" />
                        {photos.length === 0
                          ? "Escolher fotos da galeria"
                          : "Adicionar mais fotos"}
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Names & Date */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                    3. Nomes ou título
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Gabriel & Carol"
                    maxLength={60}
                    className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                    Data especial (contador)
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Message */}
              <div>
                <label className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                  4. Dedicatória (opcional)
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={2}
                  maxLength={280}
                  placeholder="Ex: Obrigado por fazer 2026 ser o melhor ano da minha vida."
                  className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                />
              </div>

              {/* Theme */}
              <div>
                <label className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                  5. Clima &amp; Cores
                </label>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTheme(t.id)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-bold transition ${
                        theme === t.id
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-stone-200 bg-white text-slate-700 hover:bg-stone-50"
                      }`}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${t.swatch}`} />
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4 Distinct Music Tracks */}
              <div>
                <label className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                  6. Trilha sonora da página e do vídeo
                </label>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {MUSIC_TRACKS.map((tr) => {
                    const selected = musicId === tr.id;
                    const isPlaying = playingPreviewMusic === tr.id;
                    return (
                      <div
                        key={tr.id}
                        onClick={() => setMusicId(tr.id)}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 transition ${
                          selected
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-stone-200 bg-white text-slate-800 hover:bg-stone-50"
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <p className="truncate text-xs font-extrabold">{tr.label}</p>
                          <p
                            className={`truncate text-[10px] ${
                              selected ? "text-white/75" : "text-slate-500"
                            }`}
                          >
                            {tr.vibe}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setMusicId(tr.id);
                            toggleMusicPreview(tr.id, tr.src);
                          }}
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                            selected ? "bg-white/20 text-white" : "bg-stone-100 text-slate-700"
                          }`}
                          aria-label={`Ouvir ${tr.label}`}
                        >
                          {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#16A34A] px-6 py-4 text-base font-extrabold text-white shadow-lg shadow-emerald-600/15 transition hover:bg-[#15803d] disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Preparando sua surpresa...
                  </>
                ) : (
                  <>Ver minha prévia grátis agora</>
                )}
              </button>

              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Lock className="h-3 w-3 text-emerald-600" />
                  Stripe Brasil
                </span>
                <span>•</span>
                <span>Prévia grátis</span>
                <span>•</span>
                <span>Só {priceLabel} no Pix para liberar link + vídeo HD</span>
              </div>
            </form>
          </div>

          {/* Right: Sleek Phone Frame playing Cinema Motion Video + Live Preview Link */}
          <div className="flex flex-col items-center lg:col-span-5">
            <div className="w-full max-w-[320px]">
              <div className="mb-3 flex items-center justify-between px-1">
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                  {photos.length > 0 ? "Prévia das suas fotos" : "Exemplo real em vídeo"}
                </span>
                {photos.length === 0 && (
                  <button
                    type="button"
                    onClick={toggleDemoAudio}
                    className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 text-[11px] font-bold text-slate-700 shadow-xs hover:bg-stone-50"
                  >
                    {demoMuted ? (
                      <>
                        <VolumeX className="h-3.5 w-3.5 text-slate-500" />
                        Ouvir piano
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5 text-emerald-600" />
                        Som ligado
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="overflow-hidden rounded-[38px] border-[8px] border-slate-900 bg-slate-950 shadow-2xl shadow-slate-900/20">
                {photos.length === 0 ? (
                  <video
                    ref={demoVideoRef}
                    src="/demo-story.mp4"
                    autoPlay
                    muted={demoMuted}
                    loop
                    playsInline
                    className="aspect-[9/16] w-full object-cover"
                  />
                ) : (
                  <div className={`relative aspect-[9/16] w-full overflow-hidden bg-gradient-to-b ${activeTheme.grad} flex flex-col justify-end p-6 text-center text-white`}>
                    <img
                      src={photos[0]}
                      alt="Prévia"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/80" />
                    <AmbientHearts mode={mode} theme={theme} />

                    <div className="relative z-10 space-y-2 pb-2">
                      <p className="font-serif text-3xl font-bold italic leading-tight drop-shadow">
                        {title.trim() || "Seu título aqui"}
                      </p>
                      {message.trim() && (
                        <p className="text-xs font-medium text-white/90 drop-shadow">
                          &quot;{message.trim()}&quot;
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 text-center">
                <Link
                  href="/p/exemplo"
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-800 shadow-xs transition hover:border-slate-900 hover:bg-stone-50"
                >
                  Abrir página surpresa completa de exemplo
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Feature Grid */}
        <section className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Film,
              title: "Vídeo HD com música",
              desc: "Baixe o vídeo 9:16 pronto com suas fotos e música para postar nos Stories ou WhatsApp.",
            },
            {
              icon: Heart,
              title: "Abertura de presente",
              desc: "Quem recebe toca para abrir o presente, a música começa a tocar e os corações sobem na tela.",
            },
            {
              icon: QrCode,
              title: "Link permanente + QR Code",
              desc: "Mande no WhatsApp ou imprima o QR Code exclusivo junto de um presente físico.",
            },
            {
              icon: Users,
              title: "4 trilhas & 4 climas",
              desc: "Amor, Família, Amizade ou Virada — cada página ganha visual e trilha próprios.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-xs"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-100 text-slate-900">
                <item.icon className="h-4 w-4" />
              </div>
              <h2 className="mt-3 text-sm font-extrabold text-slate-900">{item.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </section>

        {/* Clean FAQ */}
        <section className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            {
              q: "Precisa baixar algum aplicativo?",
              a: "Não. Tudo funciona direto no navegador do celular em menos de 1 minuto.",
            },
            {
              q: "Quando recebo minha página e o vídeo?",
              a: "Na mesma hora após a confirmação do Pix ou Cartão, sem fila nem espera.",
            },
            {
              q: "O pagamento é seguro?",
              a: "Sim. O valor único de R$ 10 é processado pela Stripe Brasil, com liberação imediata.",
            },
          ].map((faq) => (
            <div
              key={faq.q}
              className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Check className="h-4 w-4 text-emerald-600" />
                {faq.q}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{faq.a}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-stone-200 bg-white py-6 text-center text-xs text-slate-500">
        <div className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          <span>Nosso 2026 • Pagamento oficial Stripe Brasil • Suas fotos são privadas na sua página</span>
        </div>
      </footer>
    </div>
  );
}
