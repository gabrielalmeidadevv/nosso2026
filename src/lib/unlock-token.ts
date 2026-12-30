import crypto from "node:crypto";

function getSecret(): string {
  return (
    process.env.STRIPE_SECRET_KEY ||
    process.env.UNLOCK_TOKEN_SECRET ||
    "nosso2026-local-dev-secret"
  );
}

export function signUnlockToken(pageId: string): string {
  const cleanId = pageId.replace(/[^a-zA-Z0-9_-]/g, "");
  const issuedAt = Date.now().toString(36);
  const payload = `${cleanId}.${issuedAt}`;
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyUnlockToken(token: string | undefined, expectedPageId?: string): boolean {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [cleanId, issuedAt, sig] = parts;
  if (!cleanId || !issuedAt || !sig) return false;

  if (expectedPageId) {
    const cleanExpected = expectedPageId.replace(/[^a-zA-Z0-9_-]/g, "");
    if (cleanId !== cleanExpected) return false;
  }

  const payload = `${cleanId}.${issuedAt}`;
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");

  try {
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig));
  } catch {
    return false;
  }
}
