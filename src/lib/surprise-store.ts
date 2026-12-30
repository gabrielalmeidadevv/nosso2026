import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

export type SurpriseMode = "casal" | "familia" | "amigos";
export type SurpriseTheme = "aurora" | "romance" | "dourado" | "noite";

export interface SurprisePageData {
  id: string;
  mode: SurpriseMode;
  theme: SurpriseTheme;
  title: string;
  subtitle: string;
  startDate: string; // YYYY-MM-DD (optional)
  message: string;
  photos: string[]; // base64 data URLs (compressed client-side)
  musicId: string;
  paid: boolean;
  createdAt: string;
  paidAt?: string;
}

function getDataDir(): string {
  return process.env.PAGES_DATA_DIR || path.join(process.cwd(), "data", "pages");
}

function sanitizeId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, "");
}

export async function createSurprisePage(
  input: Omit<SurprisePageData, "id" | "paid" | "createdAt">
): Promise<SurprisePageData> {
  const dir = getDataDir();
  await fs.mkdir(dir, { recursive: true });

  const id = crypto.randomBytes(5).toString("hex");
  const page: SurprisePageData = {
    id,
    mode: input.mode || "casal",
    theme: input.theme || "aurora",
    title: (input.title || "Nossa História").slice(0, 60),
    subtitle: (input.subtitle || "2026").slice(0, 60),
    startDate: (input.startDate || "").slice(0, 10),
    message: (input.message || "").slice(0, 500),
    photos: Array.isArray(input.photos) ? input.photos.slice(0, 8) : [],
    musicId: input.musicId || "tropical",
    paid: false,
    createdAt: new Date().toISOString(),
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
