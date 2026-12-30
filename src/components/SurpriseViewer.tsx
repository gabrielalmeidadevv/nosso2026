"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toJpeg } from "html-to-image";
import QRCode from "qrcode";
import confetti from "canvas-confetti";
import {
  Check,
  Copy,
  Download,
  Film,
  Gift,
  Heart,
  Loader2,
  Lock,
  MessageCircle,
  Music,
  Share2,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { SurprisePageData, SurpriseTheme } from "@/lib/surprise-store";
import { AmbientHearts } from "@/components/AmbientHearts";
import { PageDecorations } from "@/components/PageDecorations";
import { getMusicTrack } from "@/lib/music-tracks";
import { formatPriceBRL, PRODUCT_ORIGINAL_PRICE_LABEL, PRODUCT_PRICE_CENTS } from "@/lib/stripe";
import { trackMetaEvent } from "@/lib/meta-pixel";

interface SurpriseViewerProps {
  initialPage: SurprisePageData;
  justUnlocked?: boolean;
}

const THEME_STYLES: Record<
  SurpriseTheme,
  { bg: string; glow: string; accent: string; chip: string }
> = {
  romance: {
    bg: "from-[#1c0812] via-[#2b0c1d] to-[#11060d]",
    glow: "bg-rose-500/25",
    accent: "text-rose-300",
    chip: "bg-rose-500/20 text-rose-200 border-rose-400/30",
  },
  aurora: {
    bg: "from-[#071511] via-[#0c241d] to-[#071014]",
    glow: "bg-emerald-500/25",
    accent: "text-emerald-300",
    chip: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
  },
  dourado: {
    bg: "from-[#181106] via-[#291e0a] to-[#0e0b06]",
    glow: "bg-amber-400/25",
    accent: "text-amber-200",
    chip: "bg-amber-400/20 text-amber-200 border-amber-300/30",
  },
  noite: {
    bg: "from-[#0a0b1a] via-[#171936] to-[#080914]",
    glow: "bg-indigo-500/25",
    accent: "text-indigo-200",
    chip: "bg-indigo-400/20 text-indigo-200 border-indigo-300/30",
  },
};

function computeElapsed(dateStr: string, now: Date) {
  if (!dateStr) return null;
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3) return null;
  const start = new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0);
  if (isNaN(start.getTime()) || start > now) return null;

  let years = now.getFullYear() - start.getFullYear();
  let months = now.getMonth() - start.getMonth();
  let days = now.getDate() - start.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  return {
    years,
    months,
    days,
    hours: now.getHours(),
    minutes: now.getMinutes(),
    seconds: now.getSeconds(),
  };
}

export function SurpriseViewer({ initialPage, justUnlocked }: SurpriseViewerProps) {
  const [page, setPage] = useState<SurprisePageData>(initialPage);
  const [opened, setOpened] = useState(!initialPage.paid || Boolean(justUnlocked) || initialPage.id === "exemplo");
  const [photoIndex, setPhotoIndex] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [showCoupon, setShowCoupon] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(Boolean(justUnlocked));
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [renderingVideo, setRenderingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoStageLabel, setVideoStageLabel] = useState("");
  const [videoError, setVideoError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement>(null);
  const storyCardRef = useRef<HTMLDivElement>(null);

  const theme = THEME_STYLES[page.theme || "romance"];
  const activeTrack = getMusicTrack(page.musicId);
  const isExemplo = page.id === "exemplo";
  const priceLabel = formatPriceBRL(PRODUCT_PRICE_CENTS);
  const elapsed = useMemo(() => computeElapsed(page.startDate, now), [page.startDate, now]);

  const applyDemoPreset = (preset: "casal" | "amigos" | "familia" | "virada") => {
    const configs = {
      casal: {
        mode: "casal" as const,
        theme: "romance" as const,
        musicId: "romance",
        title: "Gabriel & Carol",
        subtitle: "História de Amor",
        message: "Obrigado por fazer 2026 ser o melhor ano da minha vida.",
        photos: ["/demo-couple.jpg", "/demo-cafe.jpg", "/demo-friends.jpg", "/demo-fireworks.jpg"],
      },
      amigos: {
        mode: "amigos" as const,
        theme: "aurora" as const,
        musicId: "amizade",
        title: "Turma de Milhões",
        subtitle: "Amizade Verdadeira",
        message: "Que 2027 traga ainda mais risadas e histórias juntos.",
        photos: ["/demo-friends.jpg", "/demo-fireworks.jpg", "/demo-cafe.jpg", "/demo-couple.jpg"],
      },
      familia: {
        mode: "familia" as const,
        theme: "dourado" as const,
        musicId: "familia",
        title: "Nossa Família",
        subtitle: "Gratidão 2026",
        message: "O melhor lugar do mundo sempre vai ser ao lado de vocês.",
        photos: ["/demo-friends.jpg", "/demo-couple.jpg", "/demo-cafe.jpg", "/demo-fireworks.jpg"],
      },
      virada: {
        mode: "familia" as const,
        theme: "noite" as const,
        musicId: "virada",
        title: "Feliz 2027!",
        subtitle: "Virada Inesquecível",
        message: "Brindando tudo o que vivemos juntos neste ano incrível.",
        photos: ["/demo-fireworks.jpg", "/demo-couple.jpg", "/demo-friends.jpg", "/demo-cafe.jpg"],
      },
    };
    const next = configs[preset];
    setPage((p) => ({ ...p, ...next }));
    setPhotoIndex(0);
    if (musicPlaying && audioRef.current) {
      const nextTrack = getMusicTrack(next.musicId);
      audioRef.current.src = nextTrack.src;
      audioRef.current.play().catch(() => {});
    }
  };

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (page.photos.length <= 1 || renderingVideo) return;
    const id = setInterval(() => {
      setPhotoIndex((p) => (p + 1) % page.photos.length);
    }, 4400);
    return () => clearInterval(id);
  }, [page.photos.length, renderingVideo]);

  useEffect(() => {
    if (justUnlocked) {
      confetti({ particleCount: 110, spread: 80, origin: { y: 0.6 } });
      trackMetaEvent("Purchase", {
        value: PRODUCT_PRICE_CENTS / 100,
        currency: "BRL",
        content_name: page.title,
        content_type: "product",
      });
    }
  }, [justUnlocked, page.title]);

  useEffect(() => {
    if (!page.paid || typeof window === "undefined") return;
    const url = `${window.location.origin}/p/${page.id}`;
    QRCode.toDataURL(url, {
      width: 480,
      margin: 2,
      color: { dark: "#09090f", light: "#ffffff" },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [page.paid, page.id]);

  const handleOpenGift = () => {
    setOpened(true);
    confetti({
      particleCount: 75,
      spread: 70,
      origin: { y: 0.55 },
      colors: ["#fb7185", "#f43f5e", "#fde68a", "#ffffff"],
    });
    if (audioRef.current) {
      audioRef.current.play().then(() => setMusicPlaying(true)).catch(() => {});
    }
  };

  const toggleMusic = () => {
    if (!audioRef.current) return;
    if (musicPlaying) {
      audioRef.current.pause();
      setMusicPlaying(false);
    } else {
      audioRef.current.play().then(() => setMusicPlaying(true)).catch(() => {});
    }
  };

  const handleUnlockCheckout = async () => {
    setCheckoutLoading(true);
    setCheckoutError(null);
    trackMetaEvent("InitiateCheckout", {
      value: PRODUCT_PRICE_CENTS / 100,
      currency: "BRL",
      content_name: page.title,
      content_type: "product",
    });

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pageId: page.id, title: page.title }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error || "Não foi possível abrir o pagamento.");
        return;
      }
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      setCheckoutError("Erro de conexão ao abrir o Pix/Cartão.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    setCouponError(null);
    try {
      const res = await fetch("/api/redeem-coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode.trim(), pageId: page.id }),
      });
      const data = await res.json();
      if (data.valid) {
        setPage((prev) => ({ ...prev, paid: true }));
        setShareModalOpen(true);
        confetti({ particleCount: 100, spread: 75, origin: { y: 0.6 } });
      } else {
        setCouponError(data.error || "Cupom inválido.");
      }
    } catch {
      setCouponError("Erro ao validar cupom.");
    } finally {
      setCouponLoading(false);
    }
  };

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/p/${page.id}`
      : `https://nosso2026.timbas.app/p/${page.id}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copie o link da sua surpresa:", shareUrl);
    }
  };

  const handleDownloadVideo = async () => {
    if (!page.paid || renderingVideo || !storyCardRef.current) return;
    const originalIndex = photoIndex;
    const totalSlides = Math.max(page.photos.length, 1);
    try {
      setRenderingVideo(true);
      setVideoError(null);
      setVideoProgress(5);

      const formData = new FormData();
      formData.append("musicId", page.musicId || "romance");
      const frameCount = Math.min(Math.max(totalSlides, 3), 6);
      for (let i = 0; i < frameCount; i++) {
        const targetIdx = i % totalSlides;
        setVideoStageLabel(`Capturando cena ${i + 1}/${frameCount}...`);
        setVideoProgress(Math.round(((i + 1) / frameCount) * 55));
        setPhotoIndex(targetIdx);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        await new Promise((r) => setTimeout(r, 200));
        if (storyCardRef.current) {
          const dataUrl = await toJpeg(storyCardRef.current, {
            quality: 0.92,
            pixelRatio: 1.8,
            cacheBust: true,
            style: { borderRadius: "0px" },
          });
          const blob = await (await fetch(dataUrl)).blob();
          formData.append(`slide_${i}`, blob, `slide_${i}.jpg`);
        }
      }

      setPhotoIndex(originalIndex);
      setVideoStageLabel("Finalizando vídeo HD com música...");
      setVideoProgress(80);

      const res = await fetch("/api/render-video", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Não foi possível gerar o vídeo agora.");
      }

      const mp4Blob = await res.blob();
      const url = URL.createObjectURL(mp4Blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "nosso-2026-video.mp4";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      setPhotoIndex(originalIndex);
      setVideoError(err instanceof Error ? err.message : "Erro ao gerar vídeo.");
    } finally {
      setRenderingVideo(false);
      setVideoStageLabel("");
      setVideoProgress(0);
    }
  };

  return (
    <div className={`relative min-h-screen overflow-hidden bg-gradient-to-b ${theme.bg} px-4 py-6 text-white sm:py-8`}>
      <audio ref={audioRef} src={activeTrack.src} loop preload="auto" />

      {/* Full-bleed Immersive Ambilight Backdrop blended with active photo */}
      {page.photos[photoIndex] && (
        <img
          src={page.photos[photoIndex]}
          alt=""
          className="pointer-events-none fixed inset-0 h-full w-full scale-125 object-cover opacity-45 blur-3xl transition-all duration-1000"
        />
      )}
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-black/50 via-black/35 to-black/80" />
      <div className="pointer-events-none fixed inset-0">
        <PageDecorations mode={page.mode} theme={page.theme} />
        <AmbientHearts mode={page.mode} theme={page.theme} />
      </div>

      {/* Gift Envelope Opening Screen (Unlocks Music Autoplay on Mobile!) */}
      <AnimatePresence>
        {!opened && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.04 }}
            transition={{ duration: 0.45 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-6 backdrop-blur-xl"
          >
            <div className="w-full max-w-sm rounded-[32px] border border-white/15 bg-white/10 p-8 text-center shadow-2xl backdrop-blur-md">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300 shadow-lg shadow-rose-500/20">
                <Gift className="h-8 w-8" />
              </div>
              <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.22em] text-rose-200/90">
                Você recebeu uma surpresa
              </p>
              <h2 className="mt-2 font-serif text-3xl font-bold italic text-white">
                {page.title}
              </h2>
              <p className="mt-2 text-xs text-white/75">
                Aumente o som para viver esse momento com música.
              </p>
              <button
                type="button"
                onClick={handleOpenGift}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 text-sm font-extrabold text-slate-950 shadow-xl transition hover:scale-[1.02] hover:bg-rose-50"
              >
                <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                Abrir minha surpresa
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Decorated Polaroid Memory Wall with Ribbon Pins on Desktop Sides */}
      {page.photos.length > 0 && (
        <div className="pointer-events-none fixed inset-0 hidden items-center justify-between px-10 xl:px-20 lg:flex">
          <div className="space-y-8 pt-10">
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="relative w-48 -rotate-6 rounded-2xl bg-[#FCFAF7] p-2.5 pb-7 shadow-2xl"
            >
              <div className="absolute -top-2.5 left-1/2 h-5 w-14 -translate-x-1/2 rotate-2 rounded-sm bg-rose-400/80 shadow-xs" />
              <img src={page.photos[0]} alt="" className="aspect-[3/4] w-full rounded-xl object-cover" />
              <p className="mt-2 text-center font-serif text-xs italic text-slate-700">{page.title}</p>
            </motion.div>
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
              className="relative ml-10 w-44 rotate-6 rounded-2xl bg-[#FCFAF7] p-2.5 pb-7 shadow-2xl opacity-95"
            >
              <div className="absolute -top-2.5 left-1/2 h-5 w-14 -translate-x-1/2 -rotate-3 rounded-sm bg-amber-300/85 shadow-xs" />
              <img
                src={page.photos[1 % page.photos.length]}
                alt=""
                className="aspect-[3/4] w-full rounded-xl object-cover"
              />
              <p className="mt-2 text-center font-serif text-xs italic text-slate-700">2026</p>
            </motion.div>
          </div>

          <div className="space-y-8 pt-10">
            <motion.div
              animate={{ y: [0, 9, 0] }}
              transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
              className="relative w-48 rotate-6 rounded-2xl bg-[#FCFAF7] p-2.5 pb-7 shadow-2xl"
            >
              <div className="absolute -top-2.5 left-1/2 h-5 w-14 -translate-x-1/2 -rotate-2 rounded-sm bg-rose-400/80 shadow-xs" />
              <img
                src={page.photos[2 % page.photos.length]}
                alt=""
                className="aspect-[3/4] w-full rounded-xl object-cover"
              />
              <p className="mt-2 text-center font-serif text-xs italic text-slate-700">Memórias</p>
            </motion.div>
            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 7.5, repeat: Infinity, ease: "easeInOut" }}
              className="relative -ml-8 w-44 -rotate-6 rounded-2xl bg-[#FCFAF7] p-2.5 pb-7 shadow-2xl opacity-95"
            >
              <div className="absolute -top-2.5 left-1/2 h-5 w-14 -translate-x-1/2 rotate-3 rounded-sm bg-emerald-400/80 shadow-xs" />
              <img
                src={page.photos[3 % page.photos.length]}
                alt=""
                className="aspect-[3/4] w-full rounded-xl object-cover"
              />
              <p className="mt-2 text-center font-serif text-xs italic text-slate-700">Para sempre</p>
            </motion.div>
          </div>
        </div>
      )}

      {/* Center Cinema & Memory Stage */}
      <div className="relative z-10 mx-auto flex max-w-md flex-col items-center">
        {/* Live Theme Switcher on /p/exemplo */}
        {isExemplo && (
          <div className="mb-3 flex w-full items-center justify-between gap-1.5 rounded-2xl border border-white/15 bg-black/30 p-1.5 backdrop-blur-md">
            {[
              { id: "casal" as const, label: "Amor ❤️" },
              { id: "amigos" as const, label: "Amizade 🥂" },
              { id: "familia" as const, label: "Família 🏡" },
              { id: "virada" as const, label: "Virada ✨" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => applyDemoPreset(item.id)}
                className="flex-1 rounded-xl px-2 py-1.5 text-[11px] font-extrabold text-white/90 transition hover:bg-white/15"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        {/* Clean Top Floating Bar: Music + Paid-only Share/Download Button */}
        <div className="mb-4 flex w-full items-center justify-between gap-2">
          <button
            type="button"
            onClick={toggleMusic}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/30 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/15"
          >
            {musicPlaying ? (
              <Volume2 className="h-4 w-4 text-[#25D366]" />
            ) : (
              <VolumeX className="h-4 w-4 text-white/75" />
            )}
            <span className="max-w-[125px] truncate">
              {musicPlaying ? activeTrack.label : "Ouvir música"}
            </span>
          </button>

          {page.paid ? (
            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-slate-950 shadow-lg transition hover:bg-white/90"
            >
              <Share2 className="h-3.5 w-3.5 text-emerald-600" />
              Compartilhar / Baixar
            </button>
          ) : (
            <button
              type="button"
              onClick={handleUnlockCheckout}
              disabled={checkoutLoading}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-4 py-2 text-xs font-extrabold text-slate-950 shadow-lg transition hover:bg-[#20bd5a]"
            >
              <Lock className="h-3.5 w-3.5" />
              Liberar ({priceLabel})
            </button>
          )}
        </div>

        {/* Main 9:16 Living Cinema Frame (Also captured directly for HD MP4!) */}
        <div
          ref={storyCardRef}
          className="relative aspect-[9/16] w-full overflow-hidden rounded-[32px] bg-slate-950 shadow-2xl ring-1 ring-white/20"
        >
          <AnimatePresence mode="sync">
            {page.photos[photoIndex] && (
              <motion.img
                key={`${photoIndex}-${page.photos[photoIndex].slice(-16)}`}
                src={page.photos[photoIndex]}
                alt={page.title}
                initial={renderingVideo ? false : { opacity: 0, scale: 1.0 }}
                animate={{ opacity: 1, scale: renderingVideo ? 1.0 : 1.09 }}
                exit={{ opacity: 0 }}
                transition={{
                  opacity: { duration: 1.0, ease: "easeInOut" },
                  scale: { duration: 4.8, ease: "linear" },
                }}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
          </AnimatePresence>

          {/* Silky Cinema Vignette */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/80" />

          {/* Floating Hearts/Sparkles inside the cinema stage */}
          {!renderingVideo && <AmbientHearts mode={page.mode} theme={page.theme} />}

          {/* Tap left/right to navigate memories */}
          <div className="absolute inset-0 z-10 flex">
            <button
              type="button"
              aria-label="Foto anterior"
              onClick={() =>
                setPhotoIndex((p) => (p - 1 + page.photos.length) % page.photos.length)
              }
              className="h-full w-1/3 bg-transparent"
            />
            <button
              type="button"
              aria-label="Próxima foto"
              onClick={() => setPhotoIndex((p) => (p + 1) % page.photos.length)}
              className="h-full w-2/3 bg-transparent"
            />
          </div>

          {/* Clean Minimal 2-Line Editorial Typography (Zero bars, zero clutter!) */}
          <div className="absolute inset-x-0 bottom-0 z-10 space-y-2.5 px-7 pb-9 text-center">
            <h1 className="font-serif text-4xl font-bold italic leading-tight tracking-tight text-white drop-shadow-lg">
              {page.title}
            </h1>
            {page.message && (
              <p className="text-sm font-medium leading-relaxed text-white/90 drop-shadow">
                &quot;{page.message}&quot;
              </p>
            )}
          </div>
        </div>

        {/* Live Real-Time Digit Counter Card (Outside photo so photo stays 100% pure!) */}
        {elapsed && (
          <div className="mt-4 w-full rounded-3xl border border-white/15 bg-black/30 p-4 text-center backdrop-blur-md">
            <p className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] ${theme.accent}`}>
              <Heart className="h-3 w-3 animate-pulse fill-current" />
              Juntos há
            </p>
            <div className="mt-2.5 grid grid-cols-6 gap-1.5">
              {[
                { v: elapsed.years, l: "Anos" },
                { v: elapsed.months, l: "Meses" },
                { v: elapsed.days, l: "Dias" },
                { v: elapsed.hours, l: "Horas" },
                { v: elapsed.minutes, l: "Min" },
                { v: elapsed.seconds, l: "Seg" },
              ].map((u) => (
                <div key={u.l} className="rounded-xl border border-white/10 bg-white/10 py-2">
                  <p className="text-base font-extrabold tabular-nums text-white">
                    {String(u.v).padStart(2, "0")}
                  </p>
                  <p className="text-[9px] font-semibold uppercase text-white/65">{u.l}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Mini Memory Strip (Tap any photo thumbnail!) */}
        {page.photos.length > 1 && (
          <div className="mt-3 flex w-full justify-center gap-2 overflow-x-auto py-1">
            {page.photos.map((src, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setPhotoIndex(idx)}
                className={`h-12 w-12 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                  idx === photoIndex
                    ? "scale-105 border-white shadow-lg"
                    : "border-white/25 opacity-60 hover:opacity-100"
                }`}
              >
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        {/* Paywall Card ONLY when unpaid */}
        {!page.paid && (
          <div className="mt-5 w-full rounded-3xl border border-white/15 bg-black/45 p-6 text-center shadow-2xl backdrop-blur-xl">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${theme.chip}`}>
              <Sparkles className="h-3 w-3" />
              Prévia gratuita pronta
            </span>
            <h2 className="mt-3 font-serif text-2xl font-bold italic text-white">
              Libere para enviar sua surpresa
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-white/80">
              Receba o <strong>link permanente com abertura de presente + QR Code</strong> e baixe o{" "}
              <strong>vídeo HD com música</strong> para postar nos Stories.
            </p>

            <div className="mt-3.5 flex items-baseline justify-center gap-2">
              <span className="text-xs text-white/45 line-through">
                {PRODUCT_ORIGINAL_PRICE_LABEL}
              </span>
              <span className="text-4xl font-black text-[#25D366]">{priceLabel}</span>
            </div>
            <p className="text-[11px] text-white/65">Pix ou Cartão • Pagamento único • Libera na hora</p>

            <button
              type="button"
              disabled={checkoutLoading}
              onClick={handleUnlockCheckout}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-5 py-4 text-sm font-extrabold text-slate-950 shadow-lg transition hover:bg-[#20bd5a] disabled:opacity-60"
            >
              {checkoutLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Abrindo Pix / Cartão...
                </>
              ) : (
                <>Liberar Link + Vídeo por {priceLabel}</>
              )}
            </button>

            {checkoutError && (
              <p className="mt-2 rounded-xl bg-red-500/20 px-3 py-2 text-xs text-red-200">
                {checkoutError}
              </p>
            )}

            <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-white/60">
              <ShieldCheck className="h-3.5 w-3.5 text-[#25D366]" />
              Stripe Brasil • Pix libera em segundos
            </div>

            <div className="mt-3">
              {!showCoupon ? (
                <button
                  type="button"
                  onClick={() => setShowCoupon(true)}
                  className="text-[11px] font-semibold text-white/55 underline underline-offset-2 hover:text-white"
                >
                  Tenho um cupom
                </button>
              ) : (
                <form onSubmit={handleCouponSubmit} className="mt-2 flex gap-1.5">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Cupom"
                    className="flex-1 rounded-xl border border-white/20 bg-black/40 px-3 py-2 text-xs font-bold uppercase text-white placeholder:text-white/40 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={couponLoading}
                    className="rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-slate-950"
                  >
                    {couponLoading ? "..." : "Aplicar"}
                  </button>
                </form>
              )}
              {couponError && <p className="mt-1 text-xs text-red-300">{couponError}</p>}
            </div>
          </div>
        )}

        {/* Discreet Viral Footer */}
        <div className="mt-6 text-center">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/25 px-4 py-1.5 text-[11px] font-semibold text-white/75 backdrop-blur-md transition hover:bg-white/15 hover:text-white"
          >
            <Music className="h-3 w-3 text-[#25D366]" />
            Criar uma surpresa como esta
          </a>
        </div>
      </div>

      {/* Paid-only Share & Download Modal */}
      {page.paid && shareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-sm rounded-3xl border border-white/15 bg-[#12141d] p-6 text-white shadow-2xl">
            <button
              type="button"
              onClick={() => setShareModalOpen(false)}
              aria-label="Fechar"
              className="absolute right-4 top-4 rounded-full bg-white/10 p-1.5 text-white/75 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="text-lg font-extrabold">Enviar &amp; Baixar</h3>
            <p className="mt-1 text-xs text-white/65">
              Envie o link da surpresa ou baixe o vídeo HD com sua música escolhida.
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={handleDownloadVideo}
                disabled={renderingVideo}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-sm font-extrabold text-slate-950 transition hover:bg-[#20bd5a] disabled:opacity-75"
              >
                {renderingVideo ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {videoStageLabel || "Gerando vídeo..."} {videoProgress}%
                  </>
                ) : (
                  <>
                    <Film className="h-4 w-4" />
                    Baixar Vídeo HD ({activeTrack.label})
                  </>
                )}
              </button>
              {videoError && (
                <p className="text-center text-xs font-semibold text-red-300">{videoError}</p>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20"
                >
                  {copied ? <Check className="h-4 w-4 text-[#25D366]" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copiado!" : "Copiar link"}
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Fiz uma surpresa especial pra você ❤️ Abre com som: ${shareUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-xs font-extrabold text-slate-950 hover:bg-white/90"
                >
                  <MessageCircle className="h-4 w-4 text-[#128C7E]" />
                  WhatsApp
                </a>
              </div>

              {qrDataUrl && (
                <div className="mt-2 rounded-2xl border border-white/10 bg-white/5 p-3 text-center">
                  <img
                    src={qrDataUrl}
                    alt="QR Code"
                    className="mx-auto h-32 w-32 rounded-xl bg-white p-1.5"
                  />
                  <a
                    href={qrDataUrl}
                    download={`qrcode-${page.id}.png`}
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 hover:underline"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Baixar QR Code
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
