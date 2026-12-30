"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Player } from "@remotion/player";
import QRCode from "qrcode";
import confetti from "canvas-confetti";
import {
  CustomerMotionReel,
  MOTION_STYLES,
  MotionStyleId,
  pickRandomMotion,
} from "../../remotion/CustomerMotionReel";
import {
  Check,
  Copy,
  Download,
  Film,
  Gift,
  Heart,
  Link2,
  Loader2,
  Lock,
  MessageCircle,
  Music,
  Pause,
  Play,
  Share2,
  ShieldCheck,
  Shuffle,
  Sparkles,
  X,
} from "lucide-react";
import { SurprisePageData, SurpriseTheme } from "@/lib/surprise-store";
import {
  getLocalPage,
  getRenderedVideoBlob,
  LocalVaultPage,
  saveLocalPage,
  saveRenderedVideoBlob,
} from "@/lib/local-vault";
import { PageDecorations } from "@/components/PageDecorations";
import { getMusicTrack } from "@/lib/music-tracks";
import {
  formatPriceBRL,
  PRODUCT_ORIGINAL_PRICE_LABEL,
  PRODUCT_PRICE_CENTS,
} from "@/lib/stripe";
import { trackMetaEvent } from "@/lib/meta-pixel";

interface SurpriseViewerProps {
  initialPage?: SurprisePageData;
  localPageId?: string;
  initialUnlockToken?: string;
  justUnlocked?: boolean;
}

const THEME_STYLES: Record<
  SurpriseTheme,
  { bg: string; accent: string; chip: string; ring: string; bar: string }
> = {
  romance: {
    bg: "bg-[#0D070B]",
    accent: "text-rose-300",
    chip: "bg-rose-500/15 text-rose-200 border-rose-400/25",
    ring: "ring-rose-400/20",
    bar: "bg-rose-400",
  },
  aurora: {
    bg: "bg-[#060E0C]",
    accent: "text-emerald-300",
    chip: "bg-emerald-500/15 text-emerald-200 border-emerald-400/25",
    ring: "ring-emerald-400/20",
    bar: "bg-emerald-400",
  },
  dourado: {
    bg: "bg-[#0E0B06]",
    accent: "text-amber-200",
    chip: "bg-amber-400/15 text-amber-200 border-amber-300/25",
    ring: "ring-amber-300/20",
    bar: "bg-amber-300",
  },
  noite: {
    bg: "bg-[#070812]",
    accent: "text-indigo-200",
    chip: "bg-indigo-400/15 text-indigo-200 border-indigo-300/25",
    ring: "ring-indigo-400/20",
    bar: "bg-indigo-400",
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

export function SurpriseViewer({
  initialPage,
  localPageId,
  initialUnlockToken,
  justUnlocked,
}: SurpriseViewerProps) {
  const [page, setPage] = useState<LocalVaultPage | null>(
    initialPage ? { ...initialPage, unlockToken: initialUnlockToken } : null
  );
  const [loadingLocal, setLoadingLocal] = useState(Boolean(localPageId && !initialPage));
  const [opened, setOpened] = useState(
    !initialPage?.paid || Boolean(justUnlocked) || initialPage?.id === "exemplo" || Boolean(localPageId)
  );
  const [photoIndex, setPhotoIndex] = useState(0);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);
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
  const [cachedVideoUrl, setCachedVideoUrl] = useState<string | null>(null);
  const [cachedVideoBlob, setCachedVideoBlob] = useState<Blob | null>(null);
  const [publishingLink, setPublishingLink] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Hydrate 100% browser-only local page from IndexedDB
  useEffect(() => {
    if (!localPageId) return;
    let active = true;
    (async () => {
      const local = await getLocalPage(localPageId);
      if (!active) return;
      if (local) {
        let updated = local;
        if (initialUnlockToken && (!local.paid || local.unlockToken !== initialUnlockToken)) {
          updated = { ...local, paid: true, unlockToken: initialUnlockToken };
          await saveLocalPage(updated).catch(() => {});
        }
        setPage(updated);
        if (justUnlocked) {
          setShareModalOpen(true);
        }
        const videoKey = `${updated.id}-${updated.motionStyle || "editorial"}-${updated.motionSeed || 2026}`;
        const existingBlob = await getRenderedVideoBlob(videoKey);
        if (active && existingBlob) {
          setCachedVideoBlob(existingBlob);
          setCachedVideoUrl(URL.createObjectURL(existingBlob));
        }
      }
      setLoadingLocal(false);
    })();
    return () => {
      active = false;
    };
  }, [localPageId, initialUnlockToken, justUnlocked]);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!page || page.photos.length <= 1 || renderingVideo) return;
    const id = setInterval(() => {
      setPhotoIndex((p) => (p + 1) % page.photos.length);
    }, 5200);
    return () => clearInterval(id);
  }, [page?.photos.length, renderingVideo]);

  useEffect(() => {
    if (justUnlocked && page) {
      confetti({ particleCount: 110, spread: 80, origin: { y: 0.6 } });
      trackMetaEvent("Purchase", {
        value: PRODUCT_PRICE_CENTS / 100,
        currency: "BRL",
        content_name: page.title,
        content_type: "product",
      });
    }
  }, [justUnlocked, page?.title]);

  const publicShareId = page?.id.startsWith("local_") ? page.sharedId : page?.id;

  const shareUrl =
    typeof window !== "undefined" && publicShareId
      ? `${window.location.origin}/p/${publicShareId}`
      : publicShareId
      ? `https://nosso2026.timbas.app/p/${publicShareId}`
      : "";

  useEffect(() => {
    if (!page?.paid || !shareUrl || typeof window === "undefined") {
      setQrDataUrl(null);
      return;
    }
    QRCode.toDataURL(shareUrl, {
      width: 480,
      margin: 2,
      color: { dark: "#09090f", light: "#ffffff" },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [page?.paid, shareUrl]);

  const elapsed = useMemo(
    () => (mounted && page ? computeElapsed(page.startDate, now) : null),
    [mounted, page?.startDate, now]
  );

  if (loadingLocal) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B090F] px-4 text-white">
        <Loader2 className="h-8 w-8 animate-spin text-rose-400" />
        <p className="mt-3 text-xs font-bold text-white/70">Carregando sua surpresa do navegador...</p>
      </div>
    );
  }

  if (!page) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#09090f] px-4 text-center text-white">
        <h1 className="text-2xl font-extrabold">Surpresa não encontrada neste navegador</h1>
        <p className="mt-2 max-w-sm text-sm text-white/70">
          Por privacidade, suas fotos ficam salvas apenas no navegador onde foram criadas.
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

  const theme = THEME_STYLES[page.theme || "romance"];
  const activeTrack = getMusicTrack(page.musicId);
  const isExemplo = page.id === "exemplo";
  const isLocalOnly = page.id.startsWith("local_");
  const priceLabel = formatPriceBRL(PRODUCT_PRICE_CENTS);
  const activeMotionMeta =
    MOTION_STYLES.find((s) => s.id === (page.motionStyle || "editorial")) || MOTION_STYLES[0];

  const handleShuffleMotion = async () => {
    const next = pickRandomMotion(page.motionStyle);
    const updated: LocalVaultPage = {
      ...page,
      motionStyle: next.motionStyle,
      motionSeed: next.motionSeed,
    };
    setPage(updated);
    if (cachedVideoUrl) {
      URL.revokeObjectURL(cachedVideoUrl);
      setCachedVideoUrl(null);
      setCachedVideoBlob(null);
    }
    if (isLocalOnly) {
      await saveLocalPage(updated).catch(() => {});
    }
  };

  const applyDemoPreset = (preset: "casal" | "amigos" | "familia" | "virada") => {
    const configs = {
      casal: {
        mode: "casal" as const,
        theme: "romance" as const,
        musicId: "romance",
        motionStyle: "editorial" as MotionStyleId,
        title: "Gabriel & Carol",
        subtitle: "História de Amor",
        message: "Obrigado por fazer 2026 ser o melhor ano da minha vida.",
        photos: [
          "/demo-couple.jpg",
          "/demo-sunset.jpg",
          "/demo-dinner.jpg",
          "/demo-cafe.jpg",
          "/demo-friends.jpg",
          "/demo-fireworks.jpg",
        ],
      },
      amigos: {
        mode: "amigos" as const,
        theme: "aurora" as const,
        musicId: "amizade",
        motionStyle: "wrapped" as MotionStyleId,
        title: "Turma de Milhões",
        subtitle: "Amizade Verdadeira",
        message: "Que 2027 traga ainda mais risadas e histórias juntos.",
        photos: [
          "/demo-friends.jpg",
          "/demo-fireworks.jpg",
          "/demo-sunset.jpg",
          "/demo-dinner.jpg",
          "/demo-cafe.jpg",
          "/demo-couple.jpg",
        ],
      },
      familia: {
        mode: "familia" as const,
        theme: "dourado" as const,
        musicId: "familia",
        motionStyle: "cinema" as MotionStyleId,
        title: "Nossa Família",
        subtitle: "Gratidão 2026",
        message: "O melhor lugar do mundo sempre vai ser ao lado de vocês.",
        photos: [
          "/demo-friends.jpg",
          "/demo-dinner.jpg",
          "/demo-couple.jpg",
          "/demo-sunset.jpg",
          "/demo-cafe.jpg",
          "/demo-fireworks.jpg",
        ],
      },
      virada: {
        mode: "familia" as const,
        theme: "noite" as const,
        musicId: "virada",
        motionStyle: "galaxia" as MotionStyleId,
        title: "Feliz 2027!",
        subtitle: "Virada Inesquecível",
        message: "Brindando tudo o que vivemos juntos neste ano incrível.",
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
    const next = configs[preset];
    setPage((p) => (p ? { ...p, ...next, motionSeed: Math.floor(Math.random() * 8999) + 1000 } : p));
    setPhotoIndex(0);
    if (musicPlaying && audioRef.current) {
      const nextTrack = getMusicTrack(next.musicId);
      audioRef.current.src = nextTrack.src;
      audioRef.current.play().catch(() => {});
    }
  };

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
        const updated: LocalVaultPage = {
          ...page,
          paid: true,
          unlockToken: data.unlockToken || page.unlockToken,
        };
        setPage(updated);
        if (isLocalOnly) {
          await saveLocalPage(updated).catch(() => {});
        }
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

  const triggerBlobDownload = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nosso-2026-motion.mp4";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const handleDownloadVideo = async () => {
    if (!page.paid || renderingVideo) return;

    if (cachedVideoBlob) {
      triggerBlobDownload(cachedVideoBlob);
      return;
    }

    let progressTimer: ReturnType<typeof setInterval> | null = null;
    try {
      setRenderingVideo(true);
      setVideoError(null);
      setVideoProgress(10);
      setVideoStageLabel(`Renderizando estilo ${activeMotionMeta.label}...`);

      progressTimer = setInterval(() => {
        setVideoProgress((p) => (p < 92 ? p + 3 : p));
      }, 1100);

      const res = await fetch("/api/render-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pageId: page.id,
          unlockToken: page.unlockToken,
          override: isExemplo || isLocalOnly ? page : undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Não foi possível gerar o vídeo agora.");
      }

      setVideoProgress(98);
      const mp4Blob = await res.blob();

      const videoKey = `${page.id}-${page.motionStyle || "editorial"}-${page.motionSeed || 2026}`;
      await saveRenderedVideoBlob(videoKey, mp4Blob);
      setCachedVideoBlob(mp4Blob);
      setCachedVideoUrl(URL.createObjectURL(mp4Blob));

      triggerBlobDownload(mp4Blob);
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : "Erro ao gerar vídeo.");
    } finally {
      if (progressTimer) clearInterval(progressTimer);
      setRenderingVideo(false);
      setVideoStageLabel("");
      setVideoProgress(0);
    }
  };

  const handleNativeShareVideo = async () => {
    if (!cachedVideoBlob) return;
    try {
      const file = new File([cachedVideoBlob], "nosso-2026-motion.mp4", { type: "video/mp4" });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: page.title,
          text: `Fiz essa surpresa especial pra você ❤️`,
        });
        return;
      }
      triggerBlobDownload(cachedVideoBlob);
    } catch {
      // User canceled share dialog
    }
  };

  const handlePublishShareLink = async () => {
    if (!page.paid || !page.unlockToken || publishingLink) return;
    setPublishingLink(true);
    setPublishError(null);
    try {
      const res = await fetch("/api/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pageId: page.id,
          unlockToken: page.unlockToken,
          mode: page.mode,
          theme: page.theme,
          title: page.title,
          subtitle: page.subtitle,
          startDate: page.startDate,
          message: page.message,
          photos: page.photos,
          musicId: page.musicId,
          motionStyle: page.motionStyle,
          motionSeed: page.motionSeed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPublishError(data.error || "Erro ao gerar link.");
        return;
      }
      const updated: LocalVaultPage = { ...page, sharedId: data.id };
      setPage(updated);
      if (isLocalOnly) {
        await saveLocalPage(updated).catch(() => {});
      }
    } catch {
      setPublishError("Erro de conexão ao gerar link.");
    } finally {
      setPublishingLink(false);
    }
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copie o link da sua surpresa:", shareUrl);
    }
  };

  return (
    <div className={`relative min-h-screen overflow-x-hidden ${theme.bg} text-white`}>
      <audio ref={audioRef} src={activeTrack.src} loop preload="auto" />

      {/* Subtle Apple-Music style living photo glow + animated aurora mesh */}
      {page.photos[photoIndex] && (
        <img
          src={page.photos[photoIndex]}
          alt=""
          className="pointer-events-none fixed inset-0 h-full w-full scale-125 object-cover opacity-20 blur-[90px] transition-all duration-1000"
        />
      )}
      <PageDecorations mode={page.mode} theme={page.theme} />

      {/* Gift Envelope Opening Screen */}
      <AnimatePresence>
        {!opened && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.04 }}
            transition={{ duration: 0.45 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-2xl"
          >
            <div className="w-full max-w-sm rounded-[32px] border border-white/15 bg-white/[0.06] p-8 text-center shadow-2xl backdrop-blur-xl">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300 shadow-lg shadow-rose-500/20">
                <Gift className="h-8 w-8" />
              </div>
              <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.22em] text-rose-200/90">
                Você recebeu uma surpresa
              </p>
              <h2 className="mt-2 font-serif text-3xl font-bold italic text-white">
                {page.title}
              </h2>
              <p className="mt-2 text-xs text-white/70">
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

      {/* Clean Translucent Top Navigation */}
      <header className="relative z-20 border-b border-white/10 bg-black/20 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <Link href="/" className="font-serif text-lg font-bold italic text-white/95 hover:text-white">
              Nosso 2026
            </Link>
            {isExemplo && (
              <div className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] p-1 sm:flex">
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
                    className="rounded-full px-3 py-1 text-[11px] font-bold text-white/80 transition hover:bg-white/15 hover:text-white"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {page.paid ? (
              <button
                type="button"
                onClick={() => setShareModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-slate-950 shadow-lg transition hover:bg-white/90"
              >
                <Share2 className="h-3.5 w-3.5 text-emerald-600" />
                Baixar / Compartilhar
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
        </div>

        {/* Mobile Demo Theme Switcher */}
        {isExemplo && (
          <div className="flex items-center justify-center gap-1 border-t border-white/5 px-3 py-2 sm:hidden">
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
                className="flex-1 rounded-full bg-white/[0.06] py-1.5 text-[11px] font-bold text-white/85"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* MAIN 2-COLUMN LUXURY EDITORIAL STAGE (Zero kitsch clutter, zero empty void!) */}
      <main className="relative z-10 mx-auto max-w-5xl px-4 pb-16 pt-6 sm:pt-10">
        <div className="grid items-start gap-8 lg:grid-cols-12">
          {/* LEFT COLUMN (5 cols): 9:16 Cinema Motion Design Player + Style Shuffler */}
          <div className="mx-auto w-full max-w-[380px] lg:sticky lg:top-8 lg:col-span-5 lg:max-w-none">
            <div
              className={`relative aspect-[9/16] w-full overflow-hidden rounded-[34px] bg-slate-950 shadow-[0_32px_90px_rgba(0,0,0,0.65)] ring-1 ${theme.ring}`}
            >
              {mounted ? (
                <Player
                  key={`${page.theme}-${page.mode}-${page.title}-${page.motionStyle || "editorial"}-${page.motionSeed || 2026}`}
                  component={CustomerMotionReel}
                  inputProps={{
                    mode: page.mode,
                    theme: page.theme,
                    title: page.title,
                    subtitle: page.subtitle || "Nosso 2026",
                    quote: page.message || "",
                    startDate: page.startDate || "",
                    musicFilename: activeTrack.filename,
                    musicLabel: activeTrack.label,
                    motionStyle: page.motionStyle || "editorial",
                    motionSeed: page.motionSeed || 2026,
                    photos: page.photos,
                    disableInternalAudio: true,
                  }}
                  durationInFrames={540}
                  compositionWidth={720}
                  compositionHeight={1280}
                  fps={30}
                  autoPlay
                  loop
                  controls
                  style={{ width: "100%", height: "100%" }}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#FCFAF7]">
                  <Loader2 className="h-7 w-7 animate-spin text-rose-500" />
                </div>
              )}
            </div>

            {/* Sleek Animation Style Randomizer Pill */}
            {(isExemplo || isLocalOnly || !page.paid) && (
              <div className="mt-3.5 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 backdrop-blur-md">
                <div className="min-w-0 pr-2">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-white/45">
                    Estilo Motion Design
                  </p>
                  <p className="truncate text-xs font-extrabold text-white">
                    {activeMotionMeta.label}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleShuffleMotion}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-[11px] font-extrabold text-white transition hover:bg-white/20"
                >
                  <Shuffle className="h-3.5 w-3.5 text-[#25D366]" />
                  Sortear outro
                </button>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN (7 cols): Living Editorial Sanctuary Bento */}
          <div className="space-y-5 lg:col-span-7">
            {/* 1. Editorial Love Letter Card */}
            <div className="rounded-[30px] border border-white/10 bg-white/[0.04] p-6 shadow-2xl backdrop-blur-xl sm:p-8">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-widest ${theme.chip}`}
              >
                <Heart className="h-3 w-3 fill-current" />
                {page.subtitle || "Nosso 2026"}
              </span>

              <h1 className="mt-4 font-serif text-4xl font-bold italic leading-tight text-white sm:text-5xl">
                {page.title}
              </h1>

              {page.message && (
                <p className="mt-4 border-l-2 border-white/20 pl-4 text-base leading-relaxed text-white/85 sm:text-lg">
                  &ldquo;{page.message}&rdquo;
                </p>
              )}
            </div>

            {/* 2. Spotify / Apple Music Style Interactive Soundtrack Card */}
            <div className="flex items-center justify-between gap-4 rounded-[26px] border border-white/10 bg-white/[0.04] p-4 backdrop-blur-xl">
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl ring-1 ring-white/15">
                  <img
                    src={page.photos[0] || "/demo-couple.jpg"}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-extrabold text-white">{activeTrack.label}</p>
                    {musicPlaying && (
                      <div className="flex h-3.5 items-end gap-0.5">
                        <span className={`w-0.5 animate-pulse rounded-full ${theme.bar} h-full`} />
                        <span className={`w-0.5 animate-bounce rounded-full ${theme.bar} h-2/3`} />
                        <span className={`w-0.5 animate-pulse rounded-full ${theme.bar} h-4/5`} />
                      </div>
                    )}
                  </div>
                  <p className="truncate text-xs text-white/55">{activeTrack.vibe}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleMusic}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-slate-950 shadow-lg transition hover:scale-105"
                aria-label={musicPlaying ? "Pausar música" : "Tocar música"}
              >
                {musicPlaying ? (
                  <Pause className="h-5 w-5 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-5 w-5 fill-current" />
                )}
              </button>
            </div>

            {/* 3. Live Real-Time Counter Card */}
            {elapsed && (
              <div className="rounded-[26px] border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <p
                    className={`inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.2em] ${theme.accent}`}
                  >
                    <span className={`h-2 w-2 animate-ping rounded-full ${theme.bar}`} />
                    Juntos há
                  </p>
                  <span className="text-[11px] font-semibold text-white/45">
                    Contador em tempo real
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {[
                    { v: elapsed.years, l: "Anos" },
                    { v: elapsed.months, l: "Meses" },
                    { v: elapsed.days, l: "Dias" },
                    { v: elapsed.hours, l: "Horas" },
                    { v: elapsed.minutes, l: "Min" },
                    { v: elapsed.seconds, l: "Seg" },
                  ].map((u) => (
                    <div
                      key={u.l}
                      className="rounded-2xl border border-white/10 bg-black/30 py-3 text-center"
                    >
                      <p className="text-xl font-black tabular-nums text-white">
                        {String(u.v).padStart(2, "0")}
                      </p>
                      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-white/50">
                        {u.l}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. Interactive Photo Album Mosaic (Click any photo for full-screen Lightbox!) */}
            {page.photos.length > 0 && (
              <div className="rounded-[26px] border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
                <div className="mb-3.5 flex items-center justify-between">
                  <h2 className="text-xs font-extrabold uppercase tracking-[0.18em] text-white/75">
                    Galeria de Memórias ({page.photos.length})
                  </h2>
                  <span className="text-[11px] text-white/45">Toque para ampliar</span>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {page.photos.map((src, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setPhotoIndex(idx);
                        setLightboxPhoto(src);
                      }}
                      className="group relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/10 bg-black/30"
                    >
                      <img
                        src={src}
                        alt=""
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 5. Paywall Conversion Card ONLY when unpaid */}
            {!page.paid && (
              <div className="rounded-[30px] border border-emerald-400/25 bg-gradient-to-br from-emerald-500/15 via-white/[0.05] to-rose-500/10 p-6 text-center shadow-2xl backdrop-blur-xl sm:p-7">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-200">
                  <Sparkles className="h-3 w-3" />
                  Prévia pronta no seu navegador
                </span>
                <h2 className="mt-3 font-serif text-2xl font-bold italic text-white sm:text-3xl">
                  Libere para baixar e enviar
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-white/80">
                  Baixe o <strong>vídeo Motion Design 2D em HD com música</strong> direto no seu
                  aparelho (nada fica guardado no nosso servidor) e libere o envio com{" "}
                  <strong>QR Code</strong>.
                </p>

                <div className="mt-4 flex items-baseline justify-center gap-2">
                  <span className="text-xs text-white/45 line-through">
                    {PRODUCT_ORIGINAL_PRICE_LABEL}
                  </span>
                  <span className="text-4xl font-black text-[#25D366]">{priceLabel}</span>
                </div>
                <p className="text-[11px] text-white/60">
                  Pix ou Cartão • Pagamento único • Libera na hora
                </p>

                <button
                  type="button"
                  disabled={checkoutLoading}
                  onClick={handleUnlockCheckout}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-5 py-4 text-sm font-black text-slate-950 shadow-xl shadow-emerald-500/20 transition hover:bg-[#20bd5a] disabled:opacity-60"
                >
                  {checkoutLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Abrindo Pix / Cartão...
                    </>
                  ) : (
                    <>Liberar Vídeo HD + Link por {priceLabel}</>
                  )}
                </button>

                {checkoutError && (
                  <p className="mt-2 rounded-xl bg-red-500/20 px-3 py-2 text-xs text-red-200">
                    {checkoutError}
                  </p>
                )}

                <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-white/60">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#25D366]" />
                  Stripe Brasil • Privacidade total nas suas fotos
                </div>

                <div className="mt-3">
                  {!showCoupon ? (
                    <button
                      type="button"
                      onClick={() => setShowCoupon(true)}
                      className="text-[11px] font-semibold text-white/50 underline underline-offset-2 hover:text-white"
                    >
                      Tenho um cupom
                    </button>
                  ) : (
                    <form onSubmit={handleCouponSubmit} className="mx-auto mt-2 flex max-w-xs gap-1.5">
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
          </div>
        </div>

        {/* Clean Viral Footer */}
        <div className="mt-12 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-5 py-2 text-xs font-bold text-white/75 backdrop-blur-md transition hover:bg-white/10 hover:text-white"
          >
            <Music className="h-3.5 w-3.5 text-[#25D366]" />
            Criar uma surpresa como esta
          </Link>
        </div>
      </main>

      {/* Fullscreen Photo Lightbox */}
      {lightboxPhoto && (
        <div
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-xl"
        >
          <button
            type="button"
            onClick={() => setLightboxPhoto(null)}
            aria-label="Fechar foto"
            className="absolute right-5 top-5 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxPhoto}
            alt=""
            className="max-h-[88vh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}

      {/* Paid-only Share & Download Modal */}
      {page.paid && shareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="relative max-h-[92vh] w-full max-w-sm overflow-y-auto rounded-3xl border border-white/15 bg-[#12141d] p-6 text-white shadow-2xl">
            <button
              type="button"
              onClick={() => setShareModalOpen(false)}
              aria-label="Fechar"
              className="absolute right-4 top-4 rounded-full bg-white/10 p-1.5 text-white/75 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="text-lg font-extrabold">Seu Vídeo &amp; Surpresa</h3>
            <p className="mt-1 text-xs text-white/65">
              O vídeo é gerado na hora, devolvido direto pro seu navegador e apagado do servidor.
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
                ) : cachedVideoBlob ? (
                  <>
                    <Download className="h-4 w-4" />
                    Baixar Vídeo HD salvo ({activeMotionMeta.label})
                  </>
                ) : (
                  <>
                    <Film className="h-4 w-4" />
                    Gerar &amp; Baixar Vídeo HD ({activeTrack.label})
                  </>
                )}
              </button>

              {cachedVideoUrl && (
                <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3">
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                    <Check className="h-3.5 w-3.5" />
                    Vídeo montado no seu navegador (0 bytes no servidor)
                  </p>
                  <video
                    src={cachedVideoUrl}
                    controls
                    playsInline
                    className="mx-auto max-h-52 rounded-xl bg-black"
                  />
                  <button
                    type="button"
                    onClick={handleNativeShareVideo}
                    className="mt-2.5 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-white text-xs font-extrabold text-slate-950 hover:bg-white/90"
                  >
                    <MessageCircle className="h-4 w-4 text-[#128C7E]" />
                    Mandar Vídeo direto no WhatsApp
                  </button>
                </div>
              )}

              {videoError && (
                <p className="text-center text-xs font-semibold text-red-300">{videoError}</p>
              )}

              {shareUrl ? (
                <>
                  <div className="grid grid-cols-2 gap-2 pt-1">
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
                      Enviar link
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
                        download={`qrcode-${publicShareId}.png`}
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 hover:underline"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Baixar QR Code
                      </a>
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-center">
                  <p className="text-[11px] text-white/70">
                    Quer enviar também o link da página + QR Code para outra pessoa abrir no celular dela?
                  </p>
                  <button
                    type="button"
                    onClick={handlePublishShareLink}
                    disabled={publishingLink}
                    className="mt-2.5 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 text-xs font-extrabold text-white transition hover:bg-white/20 disabled:opacity-60"
                  >
                    {publishingLink ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Gerando link + QR Code...
                      </>
                    ) : (
                      <>
                        <Link2 className="h-3.5 w-3.5 text-emerald-300" />
                        Gerar Link + QR Code temporário
                      </>
                    )}
                  </button>
                  {publishError && (
                    <p className="mt-1.5 text-[11px] font-semibold text-red-300">{publishError}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
