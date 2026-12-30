"use client";

import { SurprisePageData } from "@/lib/surprise-store";

const DB_NAME = "nosso2026_vault_v1";
const DB_VERSION = 1;
const STORE_PAGES = "pages";
const STORE_VIDEOS = "videos";

export interface LocalVaultPage extends SurprisePageData {
  unlockToken?: string;
  sharedId?: string;
}

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB indisponível neste navegador."));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PAGES)) {
        db.createObjectStore(STORE_PAGES, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_VIDEOS)) {
        db.createObjectStore(STORE_VIDEOS, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Erro ao abrir banco local."));
  });
}

export async function saveLocalPage(page: LocalVaultPage): Promise<void> {
  const db = await openVaultDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PAGES, "readwrite");
    tx.objectStore(STORE_PAGES).put(page);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getLocalPage(id: string): Promise<LocalVaultPage | null> {
  try {
    const db = await openVaultDb();
    return await new Promise<LocalVaultPage | null>((resolve, reject) => {
      const tx = db.transaction(STORE_PAGES, "readonly");
      const req = tx.objectStore(STORE_PAGES).get(id);
      req.onsuccess = () => resolve((req.result as LocalVaultPage | undefined) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveRenderedVideoBlob(id: string, blob: Blob): Promise<void> {
  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, "readwrite");
      tx.objectStore(STORE_VIDEOS).put({ id, blob, savedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Non-fatal if browser quota restricts blob storage
  }
}

export async function getRenderedVideoBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openVaultDb();
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, "readonly");
      const req = tx.objectStore(STORE_VIDEOS).get(id);
      req.onsuccess = () => {
        const rec = req.result as { blob?: Blob } | undefined;
        resolve(rec?.blob || null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export function generateLocalPageId(): string {
  const bytes = new Uint8Array(6);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `local_${hex}`;
}
