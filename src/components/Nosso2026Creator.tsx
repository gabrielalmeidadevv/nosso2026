"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Player } from "@remotion/player";
import {
  ArrowDown,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Film,
  Flame,
  Gift,
  Heart,
  Loader2,
  Lock,
  Music,
  Pause,
  Play,
  QrCode,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import {
  CustomerMotionReel,
  MOTION_STYLES,
  MotionStyleId,
  pickRandomMotion,
} from "../../remotion/CustomerMotionReel";
import { compressImageFile } from "@/lib/compress-photo";
import { SurpriseMode, SurpriseTheme } from "@/lib/surprise-store";
import { generateLocalPageId, saveLocalPage } from "@/lib/local-vault";
import { getMusicTrack, MUSIC_TRACKS } from "@/lib/music-tracks";
import {
  formatPriceBRL,
  PRODUCT_ORIGINAL_PRICE_LABEL,
  PRODUCT_PRICE_CENTS,
} from "@/lib/stripe";
import { trackMetaEvent } from "@/lib/meta-pixel";

const MAX_PHOTOS = 8;

const MODES: {
  id: SurpriseMode;
  label: string;
  defaultSub: string;
  defaultMusic: string;
  defaultTheme: SurpriseTheme;
  defaultDate: string;
  defaultMessage: string;
  defaultSecretNote: string;
}[] = [
  {
    id: "casal",
    label: "Casal ❤️",
    defaultSub: "História de Amor",
    defaultMusic: "romance",
    defaultTheme: "romance",
    defaultDate: "2025-01-01",
    defaultMessage:
      "Obrigado por fazer 2026 ser o melhor ano da minha vida. Que 2027 seja ainda mais incrível ao seu lado!",
    defaultSecretNote:
      "Que 2027 traga ainda mais viagens, abraços apertados, conquistas e sonhos realizados juntos. Te amo hoje e sempre! ✨",
  },
  {
    id: "familia",
    label: "Família 🏡",
    defaultSub: "Nossa Família",
    defaultMusic: "familia",
    defaultTheme: "dourado",
    defaultDate: "2020-01-01",
    defaultMessage:
      "O melhor lugar do mundo sempre vai ser ao lado de vocês. Obrigado por cada momento de 2026!",
    defaultSecretNote:
      "Que 2027 seja repleto de saúde, união, paz e muitas risadas na nossa casa. Amo vocês demais! 🏡✨",
  },
  {
    id: "amigos",
    label: "Amigos 🥂",
    defaultSub: "Amizade de Milhões",
    defaultMusic: "amizade",
    defaultTheme: "aurora",
    defaultDate: "2022-01-01",
    defaultMessage:
      "Que 2027 traga ainda mais risadas, rolês inesquecíveis e histórias pra contar juntos!",
    defaultSecretNote:
      "Obrigado por estarem comigo em cada fase de 2026. Feliz 2027, turma de milhões! 🥂✨",
  },
];

const THEMES: { id: SurpriseTheme; label: string; swatch: string }[] = [
  { id: "romance", label: "Rosa", swatch: "bg-rose-500" },
  { id: "aurora", label: "Esmeralda", swatch: "bg-emerald-500" },
  { id: "dourado", label: "Dourado", swatch: "bg-amber-400" },
  { id: "noite", label: "Virada", swatch: "bg-indigo-500" },
];

const HERO_DEMOS = {
  casal: {
    label: "Amor ❤️",
    mode: "casal" as SurpriseMode,
    theme: "romance" as SurpriseTheme,
    title: "Gabriel & Carol",
    subtitle: "História de Amor",
    quote: "Obrigado por fazer 2026 ser o melhor ano da minha vida.",
    startDate: "2024-08-12",
    musicId: "romance",
    photos: [
      "/demo-couple.jpg",
      "/demo-sunset.jpg",
      "/demo-dinner.jpg",
      "/demo-cafe.jpg",
      "/demo-friends.jpg",
      "/demo-fireworks.jpg",
    ],
  },
  familia: {
    label: "Família 🏡",
    mode: "familia" as SurpriseMode,
    theme: "dourado" as SurpriseTheme,
    title: "Nossa Família",
    subtitle: "Gratidão 2026",
    quote: "O melhor lugar do mundo sempre vai ser ao lado de vocês.",
    startDate: "2020-01-01",
    musicId: "familia",
    photos: [
      "/demo-friends.jpg",
      "/demo-dinner.jpg",
      "/demo-couple.jpg",
      "/demo-sunset.jpg",
      "/demo-cafe.jpg",
      "/demo-fireworks.jpg",
    ],
  },
  amigos: {
    label: "Amigos 🥂",
    mode: "amigos" as SurpriseMode,
    theme: "aurora" as SurpriseTheme,
    title: "Turma de Milhões",
    subtitle: "Amizade Verdadeira",
    quote: "Que 2027 traga ainda mais risadas e histórias juntos.",
    startDate: "2022-03-15",
    musicId: "amizade",
    photos: [
      "/demo-friends.jpg",
      "/demo-fireworks.jpg",
      "/demo-sunset.jpg",
      "/demo-dinner.jpg",
      "/demo-cafe.jpg",
      "/demo-couple.jpg",
    ],
  },
  virada: {
    label: "Virada ✨",
    mode: "familia" as SurpriseMode,
    theme: "noite" as SurpriseTheme,
    title: "Feliz 2027!",
    subtitle: "Virada Inesquecível",
    quote: "Brindando tudo o que vivemos juntos neste ano incrível.",
    startDate: "2024-08-12",
    musicId: "virada",
    photos: [
      "/demo-fireworks.jpg",
      "/demo-sunset.jpg",
      "/demo-dinner.jpg",
      "/demo-couple.jpg",
      "/demo-friends.jpg",
      "/demo-cafe.jpg",
    ],
  },
};

type HeroPresetKey = keyof typeof HERO_DEMOS;

export function Nosso2026Creator() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewAudioRef = useRef<HTMLAudioElement>(null);
  const heroAudioRef = useRef<HTMLAudioElement>(null);
  const builderSectionRef = useRef<HTMLElement>(null);

  const [mounted, setMounted] = useState(false);
  const [builderVisible, setBuilderVisible] = useState(false);
  const [heroPreset, setHeroPreset] = useState<HeroPresetKey>("casal");
  const [heroMotionStyle, setHeroMotionStyle] = useState<MotionStyleId>("editorial");
  const [heroMotionSeed, setHeroMotionSeed] = useState<number>(2026);
  const [heroAudioOn, setHeroAudioOn] = useState(false);

  // Builder state (randomized motion style automatically!)
  const [mode, setMode] = useState<SurpriseMode>("casal");
  const [theme, setTheme] = useState<SurpriseTheme>("romance");
  const [musicId, setMusicId] = useState<string>("romance");
  const [motionStyle, setMotionStyle] = useState<MotionStyleId>("wrapped");
  const [motionSeed, setMotionSeed] = useState<number>(4026);
  const [playingPreviewMusic, setPlayingPreviewMusic] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState(MODES[0].defaultDate);
  const [message, setMessage] = useState(MODES[0].defaultMessage);
  const [secretNote, setSecretNote] = useState(MODES[0].defaultSecretNote);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    const rnd = pickRandomMotion();
    setMotionStyle(rnd.motionStyle);
    setMotionSeed(rnd.motionSeed);
  }, []);

  // Lazy-mount the second Remotion Player only when visitor scrolls near #criar (2x faster mobile load!)
  useEffect(() => {
    if (builderVisible || photos.length > 0) {
      setBuilderVisible(true);
      return;
    }
    const el = builderSectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setBuilderVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setBuilderVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: "320px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [builderVisible, photos.length]);

  const handleShuffleHeroMotion = () => {
    const next = pickRandomMotion(heroMotionStyle);
    setHeroMotionStyle(next.motionStyle);
    setHeroMotionSeed(next.motionSeed);
  };

  const handleShuffleBuilderMotion = () => {
    const next = pickRandomMotion(motionStyle);
    setMotionStyle(next.motionStyle);
    setMotionSeed(next.motionSeed);
  };

  const activeMotionMeta =
    MOTION_STYLES.find((s) => s.id === motionStyle) || MOTION_STYLES[0];
  const heroMotionMeta =
    MOTION_STYLES.find((s) => s.id === heroMotionStyle) || MOTION_STYLES[0];

  const priceLabel = formatPriceBRL(PRODUCT_PRICE_CENTS);
  const activeMode = MODES.find((m) => m.id === mode) || MODES[0];
  const activeTrack = getMusicTrack(musicId);
  const currentHero = HERO_DEMOS[heroPreset];
  const heroTrack = getMusicTrack(currentHero.musicId);

  const handleSelectHeroPreset = (key: HeroPresetKey) => {
    setHeroPreset(key);
    if (heroAudioOn && heroAudioRef.current) {
      const nextTrack = getMusicTrack(HERO_DEMOS[key].musicId);
      heroAudioRef.current.src = nextTrack.src;
      heroAudioRef.current.play().catch(() => {});
    }
  };

  const toggleHeroAudio = () => {
    const audio = heroAudioRef.current;
    if (!audio) return;
    if (heroAudioOn) {
      audio.pause();
      setHeroAudioOn(false);
    } else {
      audio.src = heroTrack.src;
      audio.play().then(() => setHeroAudioOn(true)).catch(() => {});
    }
  };

  const handleSelectMode = (m: (typeof MODES)[number]) => {
    setMode(m.id);
    setTheme(m.defaultTheme);
    setMusicId(m.defaultMusic);
    if (MODES.some((item) => item.defaultDate === startDate)) {
      setStartDate(m.defaultDate);
    }
    if (MODES.some((item) => item.defaultMessage === message)) {
      setMessage(m.defaultMessage);
    }
    if (MODES.some((item) => item.defaultSecretNote === secretNote)) {
      setSecretNote(m.defaultSecretNote);
    }
  };

  const toggleMusicPreview = (id: string, src: string) => {
    const audio = previewAudioRef.current;
    if (!audio) return;
    if (playingPreviewMusic === id) {
      audio.pause();
      setPlayingPreviewMusic(null);
    } else {
      if (heroAudioRef.current) {
        heroAudioRef.current.pause();
        setHeroAudioOn(false);
      }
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
      const remainingSlots = MAX_PHOTOS - photos.length;
      const toProcess = files.slice(0, remainingSlots);
      const compressed = await Promise.all(toProcess.map((f) => compressImageFile(f)));
      setPhotos((prev) => [...prev, ...compressed].slice(0, MAX_PHOTOS));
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
      setError("Escolha pelo menos 1 foto da sua galeria (recomendado 4 a 8 fotos).");
      return;
    }
    if (!title.trim()) {
      setError("Digite os nomes de vocês ou o título da página.");
      return;
    }

    setSaving(true);
    try {
      // ZERO-STORAGE PRIVACY: Save 100% locally inside the user's own browser (IndexedDB).
      // Nothing is uploaded or stored on our server during creation or preview!
      const localId = generateLocalPageId();
      await saveLocalPage({
        id: localId,
        mode,
        theme,
        title: title.trim(),
        subtitle: activeMode.defaultSub,
        startDate,
        message: message.trim(),
        secretNote: secretNote.trim() || undefined,
        photos,
        musicId,
        motionStyle,
        motionSeed,
        paid: false,
        createdAt: new Date().toISOString(),
      });

      trackMetaEvent("ViewContent", {
        content_name: title.trim(),
        content_type: mode,
        value: PRODUCT_PRICE_CENTS / 100,
        currency: "BRL",
      });

      router.push(`/p/${localId}`);
    } catch {
      setError("Não foi possível montar sua prévia no navegador. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  const builderPhotos =
    photos.length > 0
      ? photos
      : [
          "/demo-couple.jpg",
          "/demo-sunset.jpg",
          "/demo-dinner.jpg",
          "/demo-cafe.jpg",
          "/demo-friends.jpg",
          "/demo-fireworks.jpg",
        ];

  return (
    <div className="min-h-screen bg-[#0B090F] text-white selection:bg-rose-500/30">
      <audio ref={previewAudioRef} loop preload="none" />
      <audio ref={heroAudioRef} loop preload="none" />

      {/* Top Promo Ribbon */}
      <div className="border-b border-white/10 bg-gradient-to-r from-rose-600/25 via-amber-500/20 to-emerald-500/25 px-4 py-2 text-center text-[11px] font-bold tracking-wide text-white/95 sm:text-xs">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          Especial Virada 2026 → 2027 • De{" "}
          <span className="text-white/60 line-through">{PRODUCT_ORIGINAL_PRICE_LABEL}</span> por{" "}
          <span className="rounded bg-[#25D366]/20 px-1.5 py-0.5 text-[#4ade80]">
            {priceLabel} no Pix
          </span>{" "}
          (pagamento único)
        </span>
      </div>

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B090F]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.jpg"
              alt="Nosso 2026"
              className="h-9 w-9 rounded-xl object-cover ring-1 ring-white/20"
            />
            <span className="font-serif text-xl font-bold italic tracking-tight text-white">
              Nosso 2026
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4">
            <Link
              href="/suporte"
              className="text-xs font-bold text-white/70 transition hover:text-white"
            >
              Suporte / Reembolso
            </Link>
            <Link
              href="/p/exemplo"
              className="hidden text-xs font-bold text-white/75 transition hover:text-white sm:inline-block"
            >
              Ver página pronta
            </Link>
            <a
              href="#criar"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-4 py-2 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-[#20bd5a]"
            >
              Criar grátis
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* HERO SECTION: Emotional Dark-Cinema Showcase + LIVE Remotion Motion Design Phone */}
      <section className="relative overflow-hidden pb-16 pt-10 sm:pb-24 sm:pt-16">
        {/* Ambient Editorial Glows */}
        <div className="pointer-events-none absolute -left-32 top-0 h-[500px] w-[500px] rounded-full bg-rose-600/20 blur-[130px]" />
        <div className="pointer-events-none absolute -right-32 top-24 h-[460px] w-[460px] rounded-full bg-amber-500/15 blur-[130px]" />

        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-4 lg:grid-cols-12">
          {/* Hero Copy & CTAs */}
          <div className="text-center lg:col-span-7 lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/30 bg-rose-500/15 px-3.5 py-1.5 text-xs font-bold text-rose-200">
              <Flame className="h-3.5 w-3.5 text-rose-400" />
              Presente viral da Virada • Pronto em 30 segundos
            </div>

            <h1 className="mt-5 text-4xl font-black leading-[1.06] tracking-tight text-white sm:text-6xl">
              Faça quem você ama{" "}
              <span className="bg-gradient-to-r from-rose-300 via-pink-200 to-amber-200 bg-clip-text font-serif font-bold italic text-transparent">
                se emocionar
              </span>{" "}
              nesta virada.
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg lg:mx-0">
              Escolha até <strong className="text-white">8 fotos da sua galeria</strong> e ganhe na
              hora uma <strong className="text-white">Página Surpresa decorada</strong> + um{" "}
              <strong className="text-white">Vídeo Motion Design 2D em HD com música</strong> e QR
              Code exclusivo.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
              <a
                href="#criar"
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-7 py-4 text-base font-black text-slate-950 shadow-xl shadow-emerald-500/25 transition hover:scale-[1.02] hover:bg-[#20bd5a] sm:w-auto"
              >
                Criar minha surpresa grátis
                <ArrowDown className="h-4 w-4" />
              </a>
              <Link
                href="/p/exemplo"
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-4 text-sm font-extrabold text-white backdrop-blur-md transition hover:bg-white/10 sm:w-auto"
              >
                <Play className="h-4 w-4 fill-white" />
                Ver página ao vivo
              </Link>
            </div>

            {/* Instant Trust & Friction-Zero Badges */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-semibold text-white/65 lg:justify-start">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#25D366]" />
                Prévia 100% grátis
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-amber-300" />
                Só {priceLabel} no Pix (libera na hora)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-sky-300" />
                Sem baixar nenhum app
              </span>
            </div>

            {/* Occasion Social Proof Strip */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
              {["💑 Namorados & Casais", "🏡 Retrospectiva de Família", "🥂 Melhores Amigos", "🎆 Virada 2026→2027"].map(
                (tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-white/75"
                  >
                    {tag}
                  </span>
                )
              )}
            </div>
          </div>

          {/* Right: Interactive Live Titanium iPhone playing REAL 6-scene Remotion Motion Design! */}
          <div className="flex flex-col items-center lg:col-span-5">
            <div className="w-full max-w-[330px]">
              {/* Interactive Theme Pills right above the Hero Phone */}
              <div className="mb-3 flex items-center justify-between gap-1 rounded-2xl border border-white/10 bg-white/[0.05] p-1 backdrop-blur-md">
                {(Object.keys(HERO_DEMOS) as HeroPresetKey[]).map((key) => {
                  const active = heroPreset === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectHeroPreset(key)}
                      className={`flex-1 rounded-xl py-1.5 text-[11px] font-extrabold transition ${
                        active
                          ? "bg-white text-slate-950 shadow"
                          : "text-white/75 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      {HERO_DEMOS[key].label}
                    </button>
                  );
                })}
              </div>

              <div className="relative">
                {/* Floating Callout Pill Top-Left */}
                <button
                  type="button"
                  onClick={toggleHeroAudio}
                  className="absolute -left-2 top-5 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/75 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-xl backdrop-blur-md transition hover:bg-black sm:-left-6"
                >
                  {heroAudioOn ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-[#25D366]" />
                      {heroTrack.label}
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5 text-rose-300" />
                      Ouvir trilha
                    </>
                  )}
                </button>

                {/* Floating Callout Pill Bottom-Right */}
                <button
                  type="button"
                  onClick={handleShuffleHeroMotion}
                  className="absolute -right-2 bottom-8 z-20 inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-black/85 px-3.5 py-2 text-left shadow-2xl backdrop-blur-md transition hover:scale-[1.03] hover:border-rose-400/50 sm:-right-6"
                >
                  <Shuffle className="h-4 w-4 text-[#25D366]" />
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#25D366]">
                      Trocar estilo ({heroMotionMeta.label})
                    </p>
                    <p className="text-[11px] font-bold text-white">5 modelos • 10 animações</p>
                  </div>
                </button>

                {/* Titanium iPhone Frame with LIVE Remotion Player */}
                <div className="overflow-hidden rounded-[42px] border-[9px] border-[#1F2430] bg-slate-950 shadow-[0_30px_90px_rgba(244,63,94,0.22)] ring-1 ring-white/15">
                  <div className="aspect-[9/16] w-full">
                    {mounted && builderVisible ? (
                      <Player
                        key={`hero-${heroPreset}-${heroMotionStyle}-${heroMotionSeed}`}
                        component={CustomerMotionReel}
                        inputProps={{
                          mode: currentHero.mode,
                          theme: currentHero.theme,
                          title: currentHero.title,
                          subtitle: currentHero.subtitle,
                          quote: currentHero.quote,
                          startDate: currentHero.startDate,
                          musicFilename: heroTrack.filename,
                          musicLabel: heroTrack.label,
                          motionStyle: heroMotionStyle,
                          motionSeed: heroMotionSeed,
                          photos: currentHero.photos,
                          disableInternalAudio: true,
                        }}
                        durationInFrames={360}
                        compositionWidth={720}
                        compositionHeight={1280}
                        fps={24}
                        autoPlay
                        loop
                        style={{ width: "100%", height: "100%" }}
                      />
                    ) : (
                      <img
                        src="/demo-couple.jpg"
                        alt="Exemplo Nosso 2026"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                </div>
              </div>

              <p className="mt-3 text-center text-[11px] font-semibold text-white/55">
                ↑ Prévia real em tempo real. Você troca tudo pelas suas fotos abaixo.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* BENTO SHOWCASE: What You Get for R$ 10 */}
      <section className="border-y border-white/10 bg-[#120F17] py-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-rose-300">
              Pacote completo • Pagamento único de {priceLabel}
            </span>
            <h2 className="mt-2.5 text-3xl font-black tracking-tight text-white sm:text-4xl">
              Não é só um slide de fotos. É uma{" "}
              <span className="font-serif font-bold italic text-rose-300">experiência inteira.</span>
            </h2>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Film,
                badge: "6 CENAS ANIMADAS",
                title: "Vídeo Motion Design 2D em HD",
                desc: "Colagem Polaroid, galeria cinematográfica, stack de destaques, tela 3D e virada 2026→2027 com até 8 fotos.",
                accent: "text-rose-300 bg-rose-500/15 border-rose-400/25",
              },
              {
                icon: Gift,
                badge: "ABERTURA MÁGICA",
                title: "Página Surpresa com Presente",
                desc: "Quem recebe toca no envelope, confetes explodem, a música começa a tocar e o contador marca cada segundo juntos.",
                accent: "text-amber-200 bg-amber-500/15 border-amber-400/25",
              },
              {
                icon: QrCode,
                badge: "WHATSAPP + IMPRESSO",
                title: "Link Permanente + QR Code",
                desc: "Envie o link no WhatsApp ou baixe o QR Code exclusivo para colar em flores, cartas ou presentes físicos.",
                accent: "text-emerald-300 bg-emerald-500/15 border-emerald-400/25",
              },
              {
                icon: Music,
                badge: "4 TRILHAS & 4 TEMAS",
                title: "Feito com a cara de vocês",
                desc: "Escolha entre Amor, Família, Amizade ou Virada com música original e decoração de luxo exclusiva.",
                accent: "text-indigo-300 bg-indigo-500/15 border-indigo-400/25",
              },
            ].map((card) => (
              <div
                key={card.title}
                className="flex flex-col rounded-3xl border border-white/10 bg-white/[0.03] p-6 transition hover:border-white/20 hover:bg-white/[0.05]"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${card.accent}`}
                  >
                    <card.icon className="h-5 w-5" />
                  </div>
                  <span className="text-[10px] font-extrabold tracking-widest text-white/45">
                    {card.badge}
                  </span>
                </div>
                <h3 className="mt-5 text-base font-extrabold text-white">{card.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-white/65">{card.desc}</p>
              </div>
            ))}
          </div>

          {/* 3-Step Strip */}
          <div className="mt-10 grid gap-3 rounded-3xl border border-white/10 bg-black/30 p-5 sm:grid-cols-3 sm:p-6">
            {[
              { n: "01", t: "Suba até 8 fotos", d: "Direto da galeria do celular, sem instalar nada." },
              { n: "02", t: "Veja o vídeo ao vivo grátis", d: "Assista à sua prévia animada na hora antes de pagar." },
              { n: "03", t: `Libere por ${priceLabel} no Pix`, d: "Baixe o MP4 em HD e envie o link + QR Code." },
            ].map((step) => (
              <div key={step.n} className="flex items-start gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 font-serif text-base font-bold italic text-rose-300">
                  {step.n}
                </span>
                <div>
                  <p className="text-sm font-extrabold text-white">{step.t}</p>
                  <p className="mt-0.5 text-xs text-white/60">{step.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* INTERACTIVE STUDIO CREATOR (#criar) WITH LIVE REMOTION PREVIEW OF USER'S OWN PHOTOS */}
      <section ref={builderSectionRef} id="criar" className="bg-[#FCFAF7] py-16 text-slate-900 sm:py-20">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1 text-xs font-extrabold text-rose-700">
              <Heart className="h-3 w-3 fill-current" />
              Monte agora e assista grátis
            </span>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-900 sm:text-5xl">
              Personalize sua{" "}
              <span className="font-serif font-bold italic text-rose-600">surpresa em 30s</span>
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
              Conforme você escolhe suas fotos e escreve o título, o vídeo Motion Design ao lado
              atualiza ao vivo.
            </p>
          </div>

          <div className="mt-10 grid items-start gap-8 lg:grid-cols-12">
            {/* Left: Clean Studio Form */}
            <form
              onSubmit={handleSubmit}
              className="space-y-5 rounded-[30px] border border-stone-200/90 bg-white p-5 shadow-2xl shadow-stone-900/[0.06] sm:p-8 lg:col-span-7"
            >
              {/* Step 1: Mode */}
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
                      className={`rounded-xl border px-3 py-3 text-xs font-extrabold transition ${
                        mode === m.id
                          ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                          : "border-stone-200 bg-stone-50 text-slate-700 hover:bg-stone-100"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 2: Up to 8 Photos */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                    2. Suas fotos ({photos.length}/{MAX_PHOTOS})
                  </label>
                  <span className="text-[11px] font-semibold text-rose-600">
                    Ideal: 4 a 8 fotos
                  </span>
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
                  <div className="mt-2.5 grid grid-cols-4 gap-2.5">
                    {photos.map((src, idx) => (
                      <div
                        key={idx}
                        className="relative aspect-square overflow-hidden rounded-xl border border-stone-200 shadow-xs"
                      >
                        <img src={src} alt="" className="h-full w-full object-cover" />
                        <span className="absolute bottom-1 left-1 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPhotos((p) => p.filter((_, i) => i !== idx))}
                          className="absolute right-1 top-1 rounded-full bg-slate-900/85 p-1 text-white hover:bg-rose-600"
                          aria-label="Remover foto"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {photos.length < MAX_PHOTOS && (
                  <button
                    type="button"
                    disabled={compressing}
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50/80 px-4 py-4 text-sm font-extrabold text-slate-800 transition hover:border-rose-500 hover:bg-rose-50/40"
                  >
                    {compressing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-rose-600" />
                        Otimizando fotos...
                      </>
                    ) : (
                      <>
                        <Camera className="h-4 w-4 text-rose-600" />
                        {photos.length === 0
                          ? "Escolher até 8 fotos da galeria"
                          : `Adicionar mais fotos (faltam ${MAX_PHOTOS - photos.length})`}
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Step 3: Names */}
              <div>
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
                    className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-3 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#16A34A] px-6 py-4 text-base font-black text-white shadow-xl shadow-emerald-600/20 transition hover:bg-[#15803d] disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Montando no seu navegador...
                  </>
                ) : (
                  <>
                    Ver minha prévia grátis agora
                    <ArrowRight className="h-5 w-5" />
                  </>
                )}
              </button>

              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Lock className="h-3 w-3 text-emerald-600" />
                  Pronto em 10s • Suas fotos ficam só no seu celular
                </span>
                <span>•</span>
                <span>Só {priceLabel} no Pix para liberar em HD</span>
              </div>

              {/* Optional customizations (all pre-filled with ready-to-use defaults!) */}
              <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <div>
                    <p className="text-xs font-extrabold text-slate-800">
                      ✨ Dedicatória, carta secreta, data, música e cores já estão prontos!
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {showAdvanced
                        ? "Clique para ocultar as opções extras"
                        : "Toque aqui se quiser personalizar textos, data, trilha ou paleta"}
                    </p>
                  </div>
                  <span className="ml-2 shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold text-slate-700 shadow-sm">
                    {showAdvanced ? "Ocultar" : "Editar"}
                  </span>
                </button>

                {showAdvanced && (
                  <div className="mt-4 space-y-4 border-t border-stone-200 pt-4">
                    <div>
                      <label className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                        Data especial (contador ao vivo)
                      </label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-3 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                        Frase / Dedicatória
                      </label>
                      <textarea
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        rows={2}
                        maxLength={280}
                        className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                        Carta secreta / Desejo para 2027
                      </label>
                      <textarea
                        value={secretNote}
                        onChange={(e) => setSecretNote(e.target.value)}
                        rows={2}
                        maxLength={400}
                        className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                        Paleta de cores
                      </label>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {THEMES.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setTheme(t.id)}
                            className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-extrabold transition ${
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

                    <div>
                      <label className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                        Trilha sonora da página e do vídeo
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
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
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

                    <div>
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                          Estilo de animação (sorteado automático)
                        </label>
                        <button
                          type="button"
                          onClick={handleShuffleBuilderMotion}
                          className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-extrabold text-rose-600 transition hover:bg-rose-100"
                        >
                          <Shuffle className="h-3 w-3" />
                          Sortear outro estilo
                        </button>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {MOTION_STYLES.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              setMotionStyle(st.id);
                              setMotionSeed(Math.floor(Math.random() * 8999) + 1000);
                            }}
                            className={`rounded-xl border px-3 py-2 text-[11px] font-extrabold transition ${
                              motionStyle === st.id
                                ? "border-slate-900 bg-slate-900 text-white"
                                : "border-stone-200 bg-white text-slate-700 hover:bg-stone-100"
                            }`}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        Cada geração sorteia combinações únicas ({activeMotionMeta.desc}).
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </form>

            {/* Right: Sticky REAL-TIME REMOTION PLAYER reacting to User's Uploads! */}
            <div className="flex flex-col items-center lg:sticky lg:top-24 lg:col-span-5">
              <div className="w-full max-w-[325px]">
                <div className="mb-2.5 flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-slate-600">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                    {activeMotionMeta.label}
                  </span>
                  <button
                    type="button"
                    onClick={handleShuffleBuilderMotion}
                    className="inline-flex items-center gap-1 rounded-full bg-stone-200/80 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-800 hover:bg-stone-300"
                  >
                    <Shuffle className="h-3 w-3" />
                    Sortear
                  </button>
                </div>

                <div className="overflow-hidden rounded-[40px] border-[8px] border-slate-900 bg-slate-950 shadow-2xl shadow-slate-900/20">
                  <div className="aspect-[9/16] w-full">
                    {mounted && builderVisible ? (
                      <Player
                        key={`builder-${theme}-${mode}-${motionStyle}-${motionSeed}-${photos.length}`}
                        component={CustomerMotionReel}
                        inputProps={{
                          mode,
                          theme,
                          title: title.trim() || "Gabriel & Carol",
                          subtitle: activeMode.defaultSub,
                          quote:
                            message.trim() ||
                            "Obrigado por fazer 2026 ser o melhor ano da minha vida.",
                          startDate: startDate || "2024-08-12",
                          musicFilename: activeTrack.filename,
                          musicLabel: activeTrack.label,
                          motionStyle,
                          motionSeed,
                          photos: builderPhotos,
                          disableInternalAudio: true,
                        }}
                        durationInFrames={360}
                        compositionWidth={720}
                        compositionHeight={1280}
                        fps={24}
                        autoPlay
                        loop
                        controls
                        style={{ width: "100%", height: "100%" }}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#FCFAF7]">
                        <Loader2 className="h-6 w-6 animate-spin text-rose-500" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Offer Mini-Card under Builder Phone */}
                <div className="mt-4 rounded-2xl border border-stone-200 bg-white p-4 text-center shadow-sm">
                  <div className="flex items-baseline justify-center gap-2">
                    <span className="text-xs font-semibold text-slate-400 line-through">
                      {PRODUCT_ORIGINAL_PRICE_LABEL}
                    </span>
                    <span className="text-3xl font-black text-emerald-600">{priceLabel}</span>
                    <span className="text-[11px] font-bold text-slate-500">único</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600">
                    Link permanente + Vídeo Motion Design HD + QR Code
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ + FINAL CONVERSION BANNER */}
      <section className="bg-[#0B090F] py-16 text-white">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="text-center text-2xl font-black sm:text-3xl">Dúvidas rápidas</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              {
                q: "Consigo ver pronto antes de pagar?",
                a: "Sim! Você sobe suas fotos, assiste à página e ao vídeo Motion Design ao vivo grátis e só paga R$ 10 se gostar.",
              },
              {
                q: "Quanto tempo leva para liberar?",
                a: "Na mesma hora! Assim que o Pix ou Cartão confirma na Stripe Brasil, o link, QR Code e download em HD liberam imediatamente.",
              },
              {
                q: "Tem mensalidade ou assinatura?",
                a: "Nunca. É pagamento único de R$ 10,00 para ficar com a página e baixar o vídeo HD para sempre.",
              },
            ].map((faq) => (
              <div
                key={faq.q}
                className="rounded-3xl border border-white/10 bg-white/[0.03] p-6"
              >
                <div className="flex items-start gap-2 text-sm font-extrabold text-white">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#25D366]" />
                  {faq.q}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-white/65">{faq.a}</p>
              </div>
            ))}
          </div>

          {/* Final CTA Banner */}
          <div className="mt-12 rounded-[32px] border border-white/15 bg-gradient-to-br from-rose-600/25 via-[#181120] to-emerald-600/20 p-8 text-center sm:p-12">
            <h3 className="font-serif text-3xl font-bold italic text-white sm:text-4xl">
              Pronto para surpreender quem você ama?
            </h3>
            <p className="mx-auto mt-2.5 max-w-lg text-sm text-white/75">
              Leva menos de 1 minuto no celular. Crie grátis agora e libere por apenas{" "}
              <strong className="text-white">{priceLabel} no Pix</strong>.
            </p>
            <a
              href="#criar"
              className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#25D366] px-8 py-4 text-base font-black text-slate-950 shadow-xl shadow-emerald-500/25 transition hover:scale-[1.02] hover:bg-[#20bd5a]"
            >
              Criar minha página agora
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-[#08060B] px-4 py-8 text-center text-xs text-white/55">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-2.5">
          <div className="inline-flex flex-wrap items-center justify-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#25D366]" />
            <span>
              Nosso 2026 • Pagamento oficial Stripe Brasil • Garantia de reembolso em 7 dias (CDC)
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px]">
            <Link href="/suporte" className="font-bold text-white/80 underline underline-offset-4 hover:text-white">
              Suporte &amp; Reembolso
            </Link>
            <span>•</span>
            <a
              href="mailto:gabriel-pontes09@hotmail.com?subject=Suporte%20%2F%20Reembolso%20-%20Nosso%202026"
              className="font-semibold text-white/70 hover:text-white"
            >
              gabriel-pontes09@hotmail.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
