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
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Film,
  Gift,
  Heart,
  Link2,
  Loader2,
  Lock,
  Mail,
  MailOpen,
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
import { SurpriseMode, SurprisePageData, SurpriseTheme } from "@/lib/surprise-store";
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
  { bg: string; accent: string; chip: string; ring: string; bar: string; confettiColors: string[] }
> = {
  romance: {
    bg: "bg-[#0D070B]",
    accent: "text-rose-300",
    chip: "bg-rose-500/15 text-rose-200 border-rose-400/25",
    ring: "ring-rose-400/20",
    bar: "bg-rose-400",
    confettiColors: ["#fb7185", "#f43f5e", "#fda4af", "#fde68a", "#ffffff"],
  },
  aurora: {
    bg: "bg-[#060E0C]",
    accent: "text-emerald-300",
    chip: "bg-emerald-500/15 text-emerald-200 border-emerald-400/25",
    ring: "ring-emerald-400/20",
    bar: "bg-emerald-400",
    confettiColors: ["#34d399", "#10b981", "#fde68a", "#38bdf8", "#ffffff"],
  },
  dourado: {
    bg: "bg-[#0E0B06]",
    accent: "text-amber-200",
    chip: "bg-amber-400/15 text-amber-200 border-amber-300/25",
    ring: "ring-amber-300/20",
    bar: "bg-amber-300",
    confettiColors: ["#fbbf24", "#f59e0b", "#fde68a", "#fb7185", "#ffffff"],
  },
  noite: {
    bg: "bg-[#070812]",
    accent: "text-indigo-200",
    chip: "bg-indigo-400/15 text-indigo-200 border-indigo-300/25",
    ring: "ring-indigo-400/20",
    bar: "bg-indigo-400",
    confettiColors: ["#818cf8", "#fbbf24", "#38bdf8", "#f472b6", "#ffffff"],
  },
};

type OccasionNuance = {
  counterLabel: string;
  badges: string[];
  secretTitle: string;
  secretCta: string;
  defaultSecretNote: string;
  reactionCta: string;
  reactionDone: string;
  chapters: string[];
  milestoneText: (totalDays: number) => string[];
};

function getOccasionNuance(mode: SurpriseMode, theme: SurpriseTheme): OccasionNuance {
  if (theme === "noite") {
    return {
      counterLabel: "Nossa jornada até 2027",
      badges: ["🎆 Rumo a 2027", "🥂 Brinde da Virada", "✨ Novos Sonhos", "🚀 Ano Incrível"],
      secretTitle: "Cápsula da Virada 2027",
      secretCta: "Abrir desejo secreto de 2027",
      defaultSecretNote:
        "Que 2027 seja o ano mais leve, próspero e inesquecível das nossas vidas. Obrigado por fazer parte de cada capítulo de 2026!",
      reactionCta: "🎆 Soltar fogos de 2027",
      reactionDone: "Fogos celebrando 2027!",
      chapters: [
        "Brinde inesquecível",
        "Último pôr do sol",
        "Noite de celebração",
        "Memórias de 2026",
        "Energia lá em cima",
        "Bem-vindo 2027",
        "Novos caminhos",
        "Sempre juntos",
      ],
      milestoneText: (days) => [
        `${days.toLocaleString("pt-BR")} dias vividos`,
        `${Math.max(1, Math.floor(days / 7)).toLocaleString("pt-BR")} semanas de história`,
        "Prontos para 2027",
      ],
    };
  }

  if (mode === "amigos" || theme === "aurora") {
    return {
      counterLabel: "Amizade firme há",
      badges: ["🥂 Parceria de Milhões", "😂 Risada Garantida", "🤝 Fechamento Real", "✨ 2027 É Nosso"],
      secretTitle: "Brinde Secreto da Amizade",
      secretCta: "Abrir mensagem da turma",
      defaultSecretNote:
        "Amizade de verdade não precisa de filtro nem distância. Que 2027 traga ainda mais rolês lendários, conversas até tarde e risadas sem fim!",
      reactionCta: "🥂 Fazer um brinde",
      reactionDone: "Brinde enviado pra turma!",
      chapters: [
        "Resenha boa",
        "Rolê inesquecível",
        "Risada solta",
        "Parceria fechada",
        "Noite épica",
        "Sempre presentes",
        "História pra contar",
        "Vem 2027",
      ],
      milestoneText: (days) => [
        `${days.toLocaleString("pt-BR")} dias de parceria`,
        `${Math.max(1, Math.floor(days / 7)).toLocaleString("pt-BR")} fins de semana juntos`,
        "∞ risadas garantidas",
      ],
    };
  }

  if (mode === "familia" || theme === "dourado") {
    return {
      counterLabel: "Nosso laço de família há",
      badges: ["🏡 Porto Seguro", "💛 Amor Incondicional", "🙏 Gratidão 2026", "✨ Bênçãos em 2027"],
      secretTitle: "Carta de Gratidão da Família",
      secretCta: "Abrir carta para nossa família",
      defaultSecretNote:
        "Não importa para onde a vida leve cada um, nosso porto seguro sempre será estar reunidos. Obrigado por todo amor, cuidado e apoio em 2026!",
      reactionCta: "💛 Celebrar nossa família",
      reactionDone: "Abraço enviado com carinho!",
      chapters: [
        "Mesa cheia",
        "Abraço de casa",
        "Domingo especial",
        "Nossas raízes",
        "União verdadeira",
        "Gratidão eterna",
        "Sorrisos em família",
        "Bênçãos em 2027",
      ],
      milestoneText: (days) => [
        `${days.toLocaleString("pt-BR")} dias de união`,
        `${Math.max(1, Math.floor(days / 7)).toLocaleString("pt-BR")} domingos em família`,
        "Amor que só cresce",
      ],
    };
  }

  return {
    counterLabel: "Nossa história juntos há",
    badges: ["❤️ Minha Pessoa Favorita", "✨ Alma Gêmea", "💫 Cumplicidade", "🥂 Rumo a 2027"],
    secretTitle: "Carta Secreta para Você",
    secretCta: "Abrir carta secreta de 2027",
    defaultSecretNote:
      "Se eu pudesse escolher de novo, escolheria você em todas as versões deste ano. Que 2027 seja feito dos nossos abraços, planos realizados e muito amor.",
    reactionCta: "❤️ Enviar um carinho",
    reactionDone: "Carinho enviado com amor!",
    chapters: [
      "Nosso olhar",
      "Pôr do sol juntos",
      "Nosso brinde",
      "Pequenos momentos",
      "Alegria compartilhada",
      "Virada ao seu lado",
      "Nosso abrigo",
      "Para sempre nós",
    ],
    milestoneText: (days) => [
      `${days.toLocaleString("pt-BR")} dias ao seu lado`,
      `${(days * 24).toLocaleString("pt-BR")} horas de história`,
      `${Math.max(1, Math.floor(days / 7)).toLocaleString("pt-BR")} fins de semana juntos`,
    ],
  };
}

function computeElapsed(dateStr: string, now: Date) {
  if (!dateStr) return null;
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3) return null;
  const start = new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0);
  if (isNaN(start.getTime()) || start > now) return null;

  const totalDays = Math.max(1, Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));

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
    totalDays,
    years,
    months,
    days,
    hours: now.getHours(),
    minutes: now.getMinutes(),
    seconds: now.getSeconds(),
  };
}

function computeNyeCountdown(now: Date) {
  const target = new Date(2027, 0, 1, 0, 0, 0);
  const diff = target.getTime() - now.getTime();
  if (diff <= 0) {
    return { arrived: true, text: "🥂 Feliz 2027!" };
  }
  const totalSec = Math.floor(diff / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const prefix = d > 0 ? `${d}d ` : "";
  return {
    arrived: false,
    text: `${prefix}${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s para 2027`,
  };
}

function formatAudioTime(sec: number) {
  if (!isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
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
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [secretOpen, setSecretOpen] = useState(false);
  const [reactionCount, setReactionCount] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [audioCurrent, setAudioCurrent] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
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
        // Automatically publish a universal shareable link + QR Code for PAID pages
        // (unpaid previews remain 100% browser-local with 0 bytes on server!)
        if (updated.paid && updated.unlockToken && !updated.sharedId) {
          setPublishingLink(true);
          try {
            const res = await fetch("/api/pages", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                pageId: updated.id,
                unlockToken: updated.unlockToken,
                mode: updated.mode,
                theme: updated.theme,
                title: updated.title,
                subtitle: updated.subtitle,
                startDate: updated.startDate,
                message: updated.message,
                secretNote: updated.secretNote,
                photos: updated.photos,
                musicId: updated.musicId,
                motionStyle: updated.motionStyle,
                motionSeed: updated.motionSeed,
              }),
            });
            const data = await res.json().catch(() => ({}));
            if (active && res.ok && data.id) {
              const withShare: LocalVaultPage = { ...updated, sharedId: data.id };
              await saveLocalPage(withShare).catch(() => {});
              setPage(withShare);
              if (typeof window !== "undefined") {
                window.history.replaceState(null, "", `/p/${data.id}`);
              }
            }
          } catch {
            // Non-fatal: manual fallback button remains available in modal
          } finally {
            if (active) setPublishingLink(false);
          }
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

  const nyeCountdown = useMemo(
    () => (mounted ? computeNyeCountdown(now) : null),
    [mounted, now]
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
  const nuance = getOccasionNuance(page.mode || "casal", page.theme || "romance");
  const activeTrack = getMusicTrack(page.musicId);
  const isExemplo = page.id === "exemplo";
  const isLocalOnly = page.id.startsWith("local_");
  const priceLabel = formatPriceBRL(PRODUCT_PRICE_CENTS);
  const activeMotionMeta =
    MOTION_STYLES.find((s) => s.id === (page.motionStyle || "editorial")) || MOTION_STYLES[0];
  const audioPercent = audioDuration > 0 ? Math.min(100, (audioCurrent / audioDuration) * 100) : 0;

  const handleTriggerReaction = () => {
    setReactionCount((c) => c + 1);
    confetti({
      particleCount: page.theme === "noite" ? 80 : 48,
      spread: page.theme === "noite" ? 95 : 65,
      origin: { y: 0.65 },
      colors: theme.confettiColors,
    });
  };

  const handleToggleSecret = () => {
    const next = !secretOpen;
    setSecretOpen(next);
    if (next) {
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.58 },
        colors: theme.confettiColors,
      });
    }
  };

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
        secretNote:
          "Cada risada, cada viagem e cada abraço nosso em 2026 me fez ter certeza de que meu lugar favorito no mundo é do seu lado. Feliz 2027, meu amor!",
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
        secretNote:
          "Se 2026 já rendeu histórias que a gente nem pode contar em voz alta, imagina o que 2027 reserva pra gente. Obrigado por fecharem comigo sempre!",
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
        secretNote:
          "Obrigado por serem a base, o abrigo e a alegria de todos os nossos dias. Que 2027 multiplique nossa saúde, paz e domingos de mesa cheia!",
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
        secretNote:
          "Que os fogos da meia-noite levem tudo o que foi pesado e iluminem um 2027 cheio de conquistas, viagens e pessoas que fazem a vida valer a pena!",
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
    setSecretOpen(false);
    setReactionCount(0);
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
      colors: theme.confettiColors,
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

  const handleSeekAudio = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || !audioDuration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audioRef.current.currentTime = ratio * audioDuration;
    setAudioCurrent(ratio * audioDuration);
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
        let updated: LocalVaultPage = {
          ...page,
          paid: true,
          unlockToken: data.unlockToken || page.unlockToken,
        };
        if (isLocalOnly && updated.unlockToken && !updated.sharedId) {
          try {
            const pubRes = await fetch("/api/pages", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                pageId: updated.id,
                unlockToken: updated.unlockToken,
                mode: updated.mode,
                theme: updated.theme,
                title: updated.title,
                subtitle: updated.subtitle,
                startDate: updated.startDate,
                message: updated.message,
                secretNote: updated.secretNote,
                photos: updated.photos,
                musicId: updated.musicId,
                motionStyle: updated.motionStyle,
                motionSeed: updated.motionSeed,
              }),
            });
            const pubData = await pubRes.json().catch(() => ({}));
            if (pubRes.ok && pubData.id) {
              updated = { ...updated, sharedId: pubData.id };
              if (typeof window !== "undefined") {
                window.history.replaceState(null, "", `/p/${pubData.id}`);
              }
            }
          } catch {
            // Non-fatal
          }
        }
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

    try {
      setRenderingVideo(true);
      setVideoError(null);
      setVideoProgress(4);
      setVideoStageLabel(`Preparando ${activeMotionMeta.label}...`);

      // Step 1: Start ephemeral job (<100ms, never hits Cloudflare 524 timeout!)
      const startRes = await fetch("/api/render-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pageId: page.id,
          unlockToken: page.unlockToken,
          override: isExemplo || isLocalOnly ? page : undefined,
        }),
      });
      const startData = await startRes.json().catch(() => ({}));
      if (!startRes.ok || !startData.jobId) {
        throw new Error(startData.error || "Não foi possível iniciar a geração do vídeo.");
      }

      const jobId = startData.jobId as string;

      // Step 2: Poll real live progress every 1.8s until ready
      for (let attempt = 0; attempt < 120; attempt++) {
        await new Promise((r) => setTimeout(r, 1800));
        const pollRes = await fetch(`/api/render-video?jobId=${encodeURIComponent(jobId)}`, {
          cache: "no-store",
        });
        const pollData = await pollRes.json().catch(() => ({}));
        if (!pollRes.ok || pollData.status === "error") {
          throw new Error(pollData.error || "Erro durante a renderização do vídeo.");
        }
        if (typeof pollData.progress === "number") {
          setVideoProgress(pollData.progress);
        }
        if (pollData.status === "queued") {
          setVideoStageLabel("Na fila de renderização...");
        } else if (pollData.status === "rendering") {
          setVideoStageLabel(`Renderizando ${activeMotionMeta.label}...`);
        } else if (pollData.status === "ready") {
          break;
        }
        if (attempt === 119) {
          throw new Error("A renderização demorou mais que o esperado. Tente novamente.");
        }
      }

      // Step 3: Download final MP4 (server immediately wipes temp file after sending!)
      setVideoStageLabel("Baixando vídeo HD...");
      setVideoProgress(99);
      const dlRes = await fetch(
        `/api/render-video?jobId=${encodeURIComponent(jobId)}&download=1`,
        { cache: "no-store" }
      );
      if (!dlRes.ok) {
        throw new Error("Não foi possível baixar o vídeo gerado.");
      }

      const mp4Blob = await dlRes.blob();
      const videoKey = `${page.id}-${page.motionStyle || "editorial"}-${page.motionSeed || 2026}`;
      await saveRenderedVideoBlob(videoKey, mp4Blob);
      setCachedVideoBlob(mp4Blob);
      setCachedVideoUrl(URL.createObjectURL(mp4Blob));

      triggerBlobDownload(mp4Blob);
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : "Erro ao gerar vídeo.");
    } finally {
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
          secretNote: page.secretNote,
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
      <audio
        ref={audioRef}
        src={activeTrack.src}
        loop
        preload="auto"
        onTimeUpdate={(e) => setAudioCurrent(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setAudioDuration(e.currentTarget.duration || 0)}
      />

      {/* Subtle Apple-Music style living photo glow + animated aurora mesh + delicate theme motes */}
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
                  { id: "casal" as const, label: "Amor ❤️", active: page.theme === "romance" },
                  { id: "amigos" as const, label: "Amizade 🥂", active: page.theme === "aurora" },
                  { id: "familia" as const, label: "Família 🏡", active: page.theme === "dourado" },
                  { id: "virada" as const, label: "Virada ✨", active: page.theme === "noite" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => applyDemoPreset(item.id)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      item.active
                        ? "bg-white text-slate-950 shadow"
                        : "text-white/80 hover:bg-white/15 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {nyeCountdown && (
              <span className="hidden rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-[11px] font-bold text-amber-200/90 md:inline-flex">
                ✨ {nyeCountdown.text}
              </span>
            )}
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
              { id: "casal" as const, label: "Amor ❤️", active: page.theme === "romance" },
              { id: "amigos" as const, label: "Amizade 🥂", active: page.theme === "aurora" },
              { id: "familia" as const, label: "Família 🏡", active: page.theme === "dourado" },
              { id: "virada" as const, label: "Virada ✨", active: page.theme === "noite" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => applyDemoPreset(item.id)}
                className={`flex-1 rounded-full py-1.5 text-[11px] font-bold ${
                  item.active ? "bg-white text-slate-950" : "bg-white/[0.06] text-white/85"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* MAIN 2-COLUMN LUXURY EDITORIAL STAGE */}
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

            {/* Tactile Interactive Reaction Button under Player */}
            <button
              type="button"
              onClick={handleTriggerReaction}
              className="mt-3 flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs font-extrabold text-white backdrop-blur-md transition hover:border-white/25 hover:bg-white/[0.08] active:scale-[0.98]"
            >
              <span>{reactionCount > 0 ? nuance.reactionDone : nuance.reactionCta}</span>
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black ${theme.chip}`}>
                {reactionCount > 0 ? `+${reactionCount}` : "Toque"}
              </span>
            </button>
          </div>

          {/* RIGHT COLUMN (7 cols): Living Editorial Sanctuary Bento */}
          <div className="space-y-5 lg:col-span-7">
            {/* 1. Editorial Love/Friendship/Family Letter Card + Identity Pills */}
            <div className="rounded-[30px] border border-white/10 bg-white/[0.04] p-6 shadow-2xl backdrop-blur-xl sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-widest ${theme.chip}`}
                >
                  <Heart className="h-3 w-3 fill-current" />
                  {page.subtitle || "Nosso 2026"}
                </span>
                {nyeCountdown && (
                  <span className="text-[11px] font-semibold text-white/55 md:hidden">
                    ✨ {nyeCountdown.text}
                  </span>
                )}
              </div>

              <h1 className="mt-4 font-serif text-4xl font-bold italic leading-tight text-white sm:text-5xl">
                {page.title}
              </h1>

              {page.message && (
                <p className="mt-4 border-l-2 border-white/20 pl-4 text-base leading-relaxed text-white/85 sm:text-lg">
                  &ldquo;{page.message}&rdquo;
                </p>
              )}

              {/* Tailored Occasion Nuance Badges */}
              <div className="mt-5 flex flex-wrap gap-2">
                {nuance.badges.map((badge) => (
                  <span
                    key={badge}
                    className="rounded-full border border-white/10 bg-black/25 px-3 py-1 text-[11px] font-semibold text-white/80"
                  >
                    {badge}
                  </span>
                ))}
              </div>
            </div>

            {/* 2. Spotify / Apple Music Style Interactive Soundtrack Card WITH Real Progress Bar */}
            <div
              className={`rounded-[26px] border border-white/10 bg-white/[0.04] p-4 backdrop-blur-xl transition ${
                musicPlaying ? `ring-1 ${theme.ring}` : ""
              }`}
            >
              <div className="flex items-center justify-between gap-4">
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
                          <span className={`h-full w-0.5 animate-pulse rounded-full ${theme.bar}`} />
                          <span className={`h-2/3 w-0.5 animate-bounce rounded-full ${theme.bar}`} />
                          <span className={`h-4/5 w-0.5 animate-pulse rounded-full ${theme.bar}`} />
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

              {/* Real Interactive Seek Bar */}
              <div className="mt-3.5 flex items-center gap-2.5">
                <span className="w-8 text-[10px] font-bold tabular-nums text-white/50">
                  {formatAudioTime(audioCurrent)}
                </span>
                <div
                  onClick={handleSeekAudio}
                  className="h-1.5 flex-1 cursor-pointer overflow-hidden rounded-full bg-white/15"
                >
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${theme.bar}`}
                    style={{ width: `${audioPercent}%` }}
                  />
                </div>
                <span className="w-8 text-right text-[10px] font-bold tabular-nums text-white/50">
                  {audioDuration > 0 ? formatAudioTime(audioDuration) : "0:30"}
                </span>
              </div>
            </div>

            {/* 3. Interactive Unfolding Secret Letter / 2027 Time Capsule */}
            <div className="overflow-hidden rounded-[26px] border border-white/10 bg-white/[0.04] backdrop-blur-xl">
              <button
                type="button"
                onClick={handleToggleSecret}
                className="flex w-full items-center justify-between gap-3 p-5 text-left transition hover:bg-white/[0.03]"
              >
                <div className="flex items-center gap-3.5">
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${theme.chip}`}>
                    {secretOpen ? <MailOpen className="h-5 w-5" /> : <Mail className="h-5 w-5" />}
                  </div>
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-white/50">
                      {nuance.secretTitle}
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-white">
                      {secretOpen ? "Toque para fechar a carta" : nuance.secretCta}
                    </p>
                  </div>
                </div>
                <span className={`rounded-full border px-3 py-1 text-[11px] font-bold ${theme.chip}`}>
                  {secretOpen ? "Aberta" : "Abrir"}
                </span>
              </button>

              <AnimatePresence initial={false}>
                {secretOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                  >
                    <div className="border-t border-white/10 bg-black/25 px-6 py-5">
                      <p className="font-serif text-lg italic leading-relaxed text-white/90">
                        &ldquo;{page.secretNote || nuance.defaultSecretNote}&rdquo;
                      </p>
                      <p className="mt-3 text-right text-xs font-bold uppercase tracking-widest text-white/45">
                        ✦ {page.title} • 2026 → 2027
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 4. Live Real-Time Counter Card + Emotional Milestones */}
            {elapsed && (
              <div className="rounded-[26px] border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <p
                    className={`inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.2em] ${theme.accent}`}
                  >
                    <span className={`h-2 w-2 animate-ping rounded-full ${theme.bar}`} />
                    {nuance.counterLabel}
                  </p>
                  <span className="text-[11px] font-semibold text-white/45">
                    Ao vivo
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

                {/* Computed Emotional Milestone Pills */}
                <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 border-t border-white/10 pt-3.5 text-[11px] font-semibold text-white/65">
                  {nuance.milestoneText(elapsed.totalDays).map((ms, i) => (
                    <span key={i} className="rounded-full bg-white/[0.05] px-3 py-1">
                      ✦ {ms}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* 5. Interactive Photo Album Mosaic with Poetic Chapter Captions */}
            {page.photos.length > 0 && (
              <div className="rounded-[26px] border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
                <div className="mb-3.5 flex items-center justify-between">
                  <h2 className="text-xs font-extrabold uppercase tracking-[0.18em] text-white/75">
                    Capítulos de 2026 ({page.photos.length})
                  </h2>
                  <span className="text-[11px] text-white/45">Toque para ampliar</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {page.photos.map((src, idx) => {
                    const caption = nuance.chapters[idx % nuance.chapters.length];
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setPhotoIndex(idx);
                          setLightboxIdx(idx);
                        }}
                        className="group relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/10 bg-black/30 text-left"
                      >
                        <img
                          src={src}
                          alt={caption}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-2.5 pt-8">
                          <p className="text-[9px] font-extrabold uppercase tracking-widest text-white/60">
                            0{idx + 1}
                          </p>
                          <p className="truncate font-serif text-xs italic text-white/95">
                            {caption}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 6. Paywall Conversion Card ONLY when unpaid */}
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

                <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] text-white/60">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#25D366]" />
                    Stripe Brasil • Garantia 7 dias
                  </span>
                  <span>•</span>
                  <Link href="/suporte" className="underline underline-offset-2 hover:text-white">
                    Suporte &amp; Reembolso
                  </Link>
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

        {/* Clean Viral Footer + Support Link */}
        <div className="mt-12 flex flex-col items-center gap-3 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-5 py-2 text-xs font-bold text-white/75 backdrop-blur-md transition hover:bg-white/10 hover:text-white"
          >
            <Music className="h-3.5 w-3.5 text-[#25D366]" />
            Criar uma surpresa como esta
          </Link>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-white/50">
            <Link href="/suporte" className="underline underline-offset-2 hover:text-white">
              Suporte &amp; Reembolso (7 dias)
            </Link>
            <span>•</span>
            <a
              href="mailto:gabriel-pontes09@hotmail.com?subject=Suporte%20%2F%20Reembolso%20-%20Nosso%202026"
              className="hover:text-white"
            >
              gabriel-pontes09@hotmail.com
            </a>
          </div>
        </div>
      </main>

      {/* Fullscreen Photo Lightbox with Prev / Next Navigation + Caption */}
      {lightboxIdx !== null && page.photos[lightboxIdx] && (
        <div
          onClick={() => setLightboxIdx(null)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/92 p-4 backdrop-blur-xl"
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Fechar foto"
            className="absolute right-5 top-5 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>

          {page.photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((i) => (i === null ? 0 : (i - 1 + page.photos.length) % page.photos.length));
                }}
                aria-label="Foto anterior"
                className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((i) => (i === null ? 0 : (i + 1) % page.photos.length));
                }}
                aria-label="Próxima foto"
                className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <img
            src={page.photos[lightboxIdx]}
            alt=""
            onClick={(e) => e.stopPropagation()}
            className="max-h-[80vh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
          <p className="mt-4 font-serif text-lg italic text-white/90">
            0{lightboxIdx + 1} • {nuance.chapters[lightboxIdx % nuance.chapters.length]}
          </p>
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

              <div className="border-t border-white/10 pt-3 text-center text-[11px] text-white/55">
                Precisa de ajuda ou reembolso (7 dias)?{" "}
                <Link href="/suporte" className="font-bold text-emerald-300 underline">
                  Suporte
                </Link>{" "}
                •{" "}
                <a
                  href="mailto:gabriel-pontes09@hotmail.com?subject=Suporte%20%2F%20Reembolso%20-%20Nosso%202026"
                  className="hover:text-white"
                >
                  gabriel-pontes09@hotmail.com
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
