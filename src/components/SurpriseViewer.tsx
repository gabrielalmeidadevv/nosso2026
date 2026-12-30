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
  Share2,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Volume2,
  VolumeX,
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
import { AmbientHearts } from "@/components/AmbientHearts";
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
        // Check if this browser already has the rendered MP4 video mounted locally!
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
    }, 4400);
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
    // Clear cached MP4 blob since animation style changed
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

    // Already mounted in user's browser? Download instantaneously with ZERO server load!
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

      // Store locally inside user's browser (server already deleted temp file!)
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

      {/* Gift Envelope Opening Screen */}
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

        {/* Top Floating Bar: Music + Paid-only Share/Download Button */}
        <div className="mb-3 flex w-full items-center justify-between gap-2">
          <button
            type="button"
            onClick={toggleMusic}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/35 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/15"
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

        {/* Randomized Animation Switcher Bar (Available on preview, local, and /p/exemplo!) */}
        {(isExemplo || isLocalOnly || !page.paid) && (
          <div className="mb-3 flex w-full items-center justify-between rounded-2xl border border-white/15 bg-black/35 px-3.5 py-2 backdrop-blur-md">
            <div className="min-w-0 pr-2">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/55">
                Estilo da animação
              </p>
              <p className="truncate text-xs font-extrabold text-white">
                {activeMotionMeta.label}
              </p>
            </div>
            <button
              type="button"
              onClick={handleShuffleMotion}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-white/25"
            >
              <Shuffle className="h-3.5 w-3.5 text-[#25D366]" />
              Sortear outro
            </button>
          </div>
        )}

        {/* Main 9:16 LIVE REMOTION 2D MOTION DESIGN PLAYER */}
        <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[32px] bg-slate-950 shadow-2xl ring-1 ring-white/20">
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

        {/* Live Real-Time Digit Counter Card */}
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

        {/* Mini Memory Strip */}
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
              Prévia gratuita pronta no seu navegador
            </span>
            <h2 className="mt-3 font-serif text-2xl font-bold italic text-white">
              Libere para baixar e enviar
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-white/80">
              Baixe o <strong>vídeo Motion Design 2D em HD com música</strong> direto no seu aparelho
              (nada fica guardado no nosso servidor) e libere o envio com <strong>QR Code</strong>.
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
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/25 px-4 py-1.5 text-[11px] font-semibold text-white/75 backdrop-blur-md transition hover:bg-white/15 hover:text-white"
          >
            <Music className="h-3 w-3 text-[#25D366]" />
            Criar uma surpresa como esta
          </Link>
        </div>
      </div>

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
              {/* Primary: Render/Download MP4 kept mounted in browser */}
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

              {/* Optional: On-Demand Shareable Link + QR Code for sending to another phone */}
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
