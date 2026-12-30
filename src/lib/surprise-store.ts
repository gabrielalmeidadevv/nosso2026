import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

export type SurpriseMode = "casal" | "familia" | "amigos";
export type SurpriseTheme = "aurora" | "romance" | "dourado" | "noite";
export type MotionStyleId = "editorial" | "wrapped" | "cinema" | "revista" | "galaxia";

export interface SurprisePageData {
  id: string;
  mode: SurpriseMode;
  theme: SurpriseTheme;
  title: string;
  subtitle: string;
  startDate: string; // YYYY-MM-DD (optional)
  message: string;
  secretNote?: string; // Optional unfolding secret letter / 2027 wish
  photos: string[]; // base64 data URLs (compressed client-side)
  musicId: string;
  motionStyle?: MotionStyleId;
  motionSeed?: number;
  paid: boolean;
  createdAt: string;
  paidAt?: string;
}

const MAX_RETENTION_MS = 14 * 24 * 60 * 60 * 1000; // Auto-cleanup after 14 days

function getDataDir(): string {
  return process.env.PAGES_DATA_DIR || path.join(process.cwd(), "data", "pages");
}

function sanitizeId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, "");
}

async function purgeExpiredFiles(dir: string) {
  try {
    const entries = await fs.readdir(dir);
    const now = Date.now();
    await Promise.all(
      entries
        .filter((f) => f.endsWith(".json"))
        .map(async (file) => {
          const full = path.join(dir, file);
          const stat = await fs.stat(full).catch(() => null);
          if (stat && now - stat.mtimeMs > MAX_RETENTION_MS) {
            await fs.unlink(full).catch(() => {});
          }
        })
    );
  } catch {
    // ignore
  }
}

export async function createSurprisePage(
  input: Omit<SurprisePageData, "id" | "paid" | "createdAt">,
  options?: { paid?: boolean }
): Promise<SurprisePageData> {
  const dir = getDataDir();
  await fs.mkdir(dir, { recursive: true });
  void purgeExpiredFiles(dir);

  const id = crypto.randomBytes(5).toString("hex");
  const isPaid = Boolean(options?.paid);
  const page: SurprisePageData = {
    id,
    mode: input.mode || "casal",
    theme: input.theme || "romance",
    title: (input.title || "Nossa História").slice(0, 60),
    subtitle: (input.subtitle || "2026").slice(0, 60),
    startDate: (input.startDate || "").slice(0, 10),
    message: (input.message || "").slice(0, 500),
    secretNote: input.secretNote ? input.secretNote.slice(0, 500) : undefined,
    photos: Array.isArray(input.photos) ? input.photos.slice(0, 8) : [],
    musicId: input.musicId || "romance",
    motionStyle: input.motionStyle || "editorial",
    motionSeed: typeof input.motionSeed === "number" ? input.motionSeed : Math.floor(Math.random() * 9000) + 1000,
    paid: isPaid,
    createdAt: new Date().toISOString(),
    paidAt: isPaid ? new Date().toISOString() : undefined,
  };

  await fs.writeFile(path.join(dir, `${id}.json`), JSON.stringify(page), "utf8");
  return page;
}

export async function getSurprisePage(id: string): Promise<SurprisePageData | null> {
  const clean = sanitizeId(id);
  if (!clean) return null;
  try {
    const raw = await fs.readFile(path.join(getDataDir(), `${clean}.json`), "utf8");
    return JSON.parse(raw) as SurprisePageData;
  } catch {
    return null;
  }
}

export async function markSurprisePagePaid(id: string): Promise<SurprisePageData | null> {
  const clean = sanitizeId(id);
  if (!clean) return null;
  const page = await getSurprisePage(clean);
  if (!page) return null;
  if (!page.paid) {
    page.paid = true;
    page.paidAt = new Date().toISOString();
    await fs.writeFile(path.join(getDataDir(), `${clean}.json`), JSON.stringify(page), "utf8");
  }
  return page;
}
