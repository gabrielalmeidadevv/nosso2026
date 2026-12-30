"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toJpeg } from "html-to-image";
import QRCode from "qrcode";
import confetti from "canvas-confetti";
import {
  Check,
  Copy,
  Download,
  Film,
  Heart,
  Loader2,
  Lock,
  MessageCircle,
  Music,
  Pause,
  Play,
  QrCode,
  Share2,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { SurprisePageData, SurpriseTheme } from "@/lib/surprise-store";
import { AmbientHearts } from "@/components/AmbientHearts";
import { getMusicTrack } from "@/lib/music-tracks";
import { formatPriceBRL, PRODUCT_ORIGINAL_PRICE_LABEL, PRODUCT_PRICE_CENTS } from "@/lib/stripe";
import { trackMetaEvent } from "@/lib/meta-pixel";

interface SurpriseViewerProps {
  initialPage: SurprisePageData;
  justUnlocked?: boolean;
}

const THEME_STYLES: Record<
  SurpriseTheme,
  { bg: string; glow: string; pill: string; accent: string }
> = {
  aurora: {
    bg: "from-[#071411] via-[#0c241d] to-[#081018]",
    glow: "bg-emerald-500/25",
    pill: "bg-[#25D366] text-slate-950",
    accent: "text-emerald-300",
  },
  romance: {
    bg: "from-[#1a0812] via-[#2d0c1e] to-[#120714]",
    glow: "bg-rose-500/25",
    pill: "bg-rose-400 text-slate-950",
    accent: "text-rose-300",
  },
  dourado: {
    bg: "from-[#171106] via-[#2a1f0a] to-[#0e0b08]",
    glow: "bg-amber-400/25",
    pill: "bg-amber-300 text-slate-950",
    accent: "text-amber-200",
  },
  noite: {
    bg: "from-[#0a0b1a] via-[#171836] to-[#090912]",
    glow: "bg-indigo-500/25",
    pill: "bg-indigo-300 text-slate-950",
    accent: "text-indigo-200",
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
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [renderingVideo, setRenderingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoStageLabel, setVideoStageLabel] = useState("");
  const [videoError, setVideoError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement>(null);
  const storyCardRef = useRef<HTMLDivElement>(null);

  const theme = THEME_STYLES[page.theme || "aurora"];
  const activeTrack = getMusicTrack(page.musicId);
  const isExemplo = page.id === "exemplo";
  const priceLabel = formatPriceBRL(PRODUCT_PRICE_CENTS);
  const elapsed = useMemo(() => computeElapsed(page.startDate, now), [page.startDate, now]);

  const applyDemoPreset = (preset: "casal" | "amigos" | "familia" | "virada") => {
    if (preset === "casal") {
      setPage((p) => ({
        ...p,
        mode: "casal",
        theme: "romance",
        title: "Gabriel & Carol",
        subtitle: "História de Amor",
        message: "Obrigado por fazer 2026 ser o melhor ano da minha vida.",
        photos: ["/demo-couple.jpg", "/demo-friends.jpg"],
      }));
      setPhotoIndex(0);
    } else if (preset === "amigos") {
      setPage((p) => ({
        ...p,
        mode: "amigos",
        theme: "aurora",
        title: "Turma de Milhões",
        subtitle: "Amizade Verdadeira",
        message: "Que 2027 traga ainda mais risadas e histórias juntos!",
        photos: ["/demo-friends.jpg", "/demo-couple.jpg"],
      }));
      setPhotoIndex(0);
    } else if (preset === "familia") {
      setPage((p) => ({
        ...p,
        mode: "familia",
        theme: "dourado",
        title: "Nossa Família",
        subtitle: "Gratidão 2026",
        message: "O melhor lugar do mundo sempre vai ser ao lado de vocês.",
        photos: ["/demo-friends.jpg", "/demo-couple.jpg"],
      }));
      setPhotoIndex(0);
    } else {
      setPage((p) => ({
        ...p,
        mode: "familia",
        theme: "noite",
        title: "Feliz 2027!",
        subtitle: "Virada Inesquecível",
        message: "Brindando tudo o que vivemos juntos neste ano incrível.",
        photos: ["/demo-couple.jpg", "/demo-friends.jpg"],
      }));
      setPhotoIndex(0);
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
    }, 3200);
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
      // Always capture 6 smooth story frames cycling through user's photos
      const frameCount = Math.min(Math.max(totalSlides, 4), 6);
      for (let i = 0; i < frameCount; i++) {
        const targetIdx = i % totalSlides;
        setVideoStageLabel(`Preparando cena ${i + 1}/${frameCount}...`);
        setVideoProgress(Math.round(((i + 1) / frameCount) * 55));
        setPhotoIndex(targetIdx);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        await new Promise((r) => setTimeout(r, 180));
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
      setVideoStageLabel("Gerando vídeo HD com música (Stories/WhatsApp)...");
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
      a.download = "nosso-2026-story.mp4";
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
    <div className={`relative min-h-screen overflow-hidden bg-gradient-to-b ${theme.bg} px-4 py-8 text-white`}>
      <audio ref={audioRef} src={activeTrack.src} loop preload="auto" />

      {/* Full-bleed Immersive Ambilight Backdrop blended with the active photo */}
      {page.photos[photoIndex] && (
        <img
          src={page.photos[photoIndex]}
          alt=""
          className="pointer-events-none fixed inset-0 h-full w-full scale-125 object-cover opacity-45 blur-3xl transition-all duration-1000"
        />
      )}
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-black/55 via-black/40 to-black/80" />
      <div className="pointer-events-none fixed inset-0">
        <AmbientHearts mode={page.mode} theme={page.theme} />
      </div>

      {/* Decorated Side Polaroid Memory Frames on Desktop (zero empty void!) */}
      {page.photos.length > 0 && (
        <div className="pointer-events-none fixed inset-0 hidden items-center justify-between px-10 xl:px-20 lg:flex">
          <div className="space-y-8">
            <div className="w-48 -rotate-6 overflow-hidden rounded-2xl border-4 border-white/85 bg-white p-2 pb-6 shadow-2xl opacity-85">
              <img
                src={page.photos[0]}
                alt=""
                className="aspect-[3/4] w-full rounded-xl object-cover"
              />
            </div>
            {page.photos[1 % page.photos.length] && (
              <div className="ml-10 w-44 rotate-6 overflow-hidden rounded-2xl border-4 border-white/85 bg-white p-2 pb-6 shadow-2xl opacity-75">
                <img
                  src={page.photos[1 % page.photos.length]}
                  alt=""
                  className="aspect-[3/4] w-full rounded-xl object-cover"
                />
              </div>
            )}
          </div>

          <div className="space-y-8">
            <div className="w-48 rotate-6 overflow-hidden rounded-2xl border-4 border-white/85 bg-white p-2 pb-6 shadow-2xl opacity-85">
              <img
                src={page.photos[(page.photos.length > 1 ? 1 : 0)]}
                alt=""
                className="aspect-[3/4] w-full rounded-xl object-cover"
              />
            </div>
            <div className="-ml-8 w-44 -rotate-6 overflow-hidden rounded-2xl border-4 border-white/85 bg-white p-2 pb-6 shadow-2xl opacity-75">
              <img
                src={page.photos[0]}
                alt=""
                className="aspect-[3/4] w-full rounded-xl object-cover"
              />
            </div>
          </div>
        </div>
      )}

      {/* Ambient Glow */}
      <div className={`pointer-events-none fixed left-1/2 top-1/4 h-96 w-96 -translate-x-1/2 rounded-full ${theme.glow} blur-3xl`} />

      <div className="relative z-10 mx-auto flex max-w-md flex-col items-center">
        {/* Live Theme Switcher on /p/exemplo */}
        {isExemplo && (
          <div className="mb-3 flex w-full items-center justify-between gap-1.5 rounded-2xl border border-white/15 bg-white/10 p-1.5 backdrop-blur-md">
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

        {/* Clean Top Bar: Music + Paid-only Share/Download Button */}
        <div className="mb-4 flex w-full items-center justify-between gap-2">
          <button
            type="button"
            onClick={toggleMusic}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/20"
          >
            {musicPlaying ? <Volume2 className="h-4 w-4 text-[#25D366]" /> : <VolumeX className="h-4 w-4 text-white/70" />}
            {musicPlaying ? "Música tocando" : "Tocar música"}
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

        {/* Main 9:16 Interactive Story Card (also captured for HD MP4!) */}
        <div
          ref={storyCardRef}
          className="relative aspect-[9/16] w-full overflow-hidden rounded-[28px] bg-slate-950 shadow-2xl ring-1 ring-white/15"
        >
          {/* Active Photo */}
          {page.photos[photoIndex] && (
            <img
              src={page.photos[photoIndex]}
              alt={page.title}
              className="absolute inset-0 h-full w-full object-cover transition-all duration-700"
            />
          )}

          {/* Editorial Gradient Overlay for sharp legibility */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-black/15 to-black/85" />

          {/* Smooth Floating Rose/Red Hearts (or Golden/Emerald Sparkles for Family/Friends) */}
          {!renderingVideo && <AmbientHearts mode={page.mode} theme={page.theme} />}

          {/* Story Progress Dots */}
          <div className="relative z-10 flex gap-1 px-5 pt-4">
            {page.photos.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Foto ${idx + 1}`}
                onClick={() => setPhotoIndex(idx)}
                className="h-1 flex-1 overflow-hidden rounded-full bg-white/30"
              >
                <div
                  className={`h-full rounded-full transition-all ${
                    idx <= photoIndex ? "bg-white" : "bg-transparent"
                  }`}
                />
              </button>
            ))}
          </div>

          {/* Top Title */}
          <div className="relative z-10 px-5 pt-4">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold ${theme.pill}`}>
              <Heart className="h-3 w-3 fill-current" />
              {page.subtitle || "Nosso 2026"}
            </span>
            <h1 className="mt-2.5 font-serif text-4xl font-bold italic leading-tight tracking-tight text-white drop-shadow-md">
              {page.title}
            </h1>
          </div>

          {/* Tap left/right photo hotspots */}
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

          {/* Bottom Editorial Message + Minimalist Live Counter (no chunky boxes!) */}
          <div className="absolute inset-x-0 bottom-0 z-10 space-y-3 p-6">
            {page.message && (
              <p className="font-serif text-lg italic leading-snug text-white drop-shadow">
                &quot;{page.message}&quot;
              </p>
            )}

            {elapsed && (
              <div className="border-t border-white/25 pt-3">
                <p className={`text-[10px] font-extrabold uppercase tracking-[0.18em] ${theme.accent}`}>
                  Tempo juntos em tempo real
                </p>
                <p className="mt-0.5 text-sm font-extrabold tracking-tight text-white">
                  {elapsed.years > 0 ? `${elapsed.years}a ` : ""}
                  {elapsed.months}m {elapsed.days}d •{" "}
                  {String(elapsed.hours).padStart(2, "0")}h{" "}
                  {String(elapsed.minutes).padStart(2, "0")}m{" "}
                  {String(elapsed.seconds).padStart(2, "0")}s
                </p>
              </div>
            )}

            <div className="flex items-center justify-between pt-1 text-[10px] font-bold uppercase tracking-widest text-white/75">
              <span>Nosso 2026</span>
              {!page.paid ? (
                <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-black text-slate-950">
                  PRÉVIA
                </span>
              ) : (
                <span>nosso2026.timbas.app</span>
              )}
            </div>
          </div>
        </div>

        {/* Actions Below Card */}
        {!page.paid ? (
          <div className="mt-5 w-full rounded-3xl border border-white/15 bg-white/10 p-5 text-center backdrop-blur-md">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#25D366]/20 text-[#25D366]">
              <Lock className="h-5 w-5" />
            </div>
            <h2 className="mt-3 text-xl font-extrabold">
              Gostou da prévia? Libere para enviar!
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-white/80">
              Libere agora o <strong>link permanente com QR Code</strong> pra mandar no WhatsApp +
              baixe o <strong>vídeo HD com música</strong> pros Stories.
            </p>

            <div className="mt-3 flex items-baseline justify-center gap-2">
              <span className="text-xs text-white/50 line-through">
                {PRODUCT_ORIGINAL_PRICE_LABEL}
              </span>
              <span className="text-3xl font-black text-[#25D366]">{priceLabel}</span>
            </div>
            <p className="text-[11px] text-white/65">Pix ou Cartão • Pagamento único • Libera na hora</p>

            <button
              type="button"
              disabled={checkoutLoading}
              onClick={handleUnlockCheckout}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg transition hover:bg-[#20bd5a] disabled:opacity-60"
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
              Pagamento seguro via Stripe • Pix libera em segundos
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
                    className="flex-1 rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-xs font-bold uppercase text-white placeholder:text-white/40 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={couponLoading}
                    className="rounded-lg bg-white px-3 py-2 text-xs font-extrabold text-slate-950"
                  >
                    {couponLoading ? "..." : "Aplicar"}
                  </button>
                </form>
              )}
              {couponError && <p className="mt-1 text-xs text-red-300">{couponError}</p>}
            </div>
          </div>
        ) : null}

        {/* Discreet bottom link */}
        <div className="mt-5 text-center">
          <a
            href="/"
            className="text-xs font-semibold text-white/60 transition hover:text-white"
          >
            Crie a sua em nosso2026.timbas.app
          </a>
        </div>
      </div>

      {/* Paid-only Share & Download Modal (keeps the Surprise Page 100% clean!) */}
      {page.paid && shareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-sm rounded-3xl border border-white/15 bg-[#11131b] p-6 text-white shadow-2xl">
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
              Escolha como enviar a surpresa ou baixe o vídeo pros Stories.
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
                    Baixar Vídeo HD com Música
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
                    `Fiz uma surpresa pra você ❤️ Abre aqui: ${shareUrl}`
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
