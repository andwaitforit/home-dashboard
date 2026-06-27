/**
 * Persists Google OAuth tokens to a JSON file on disk.
 *
 * Single-household design: one connected Google account. The long-lived
 * refresh token is the important bit; access tokens are cached alongside it
 * and refreshed on demand.
 */
import { promises as fs } from "node:fs";
import { DATA_DIR, TOKENS_PATH } from "./config";

export interface StoredTokens {
  refresh_token: string;
  access_token?: string;
  /** Epoch ms when the access_token expires. */
  expires_at?: number;
  scope?: string;
  email?: string;
}

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

export async function readTokens(): Promise<StoredTokens | null> {
  try {
    const raw = await fs.readFile(TOKENS_PATH, "utf8");
    return JSON.parse(raw) as StoredTokens;
  } catch {
    return null;
  }
}

export async function writeTokens(tokens: StoredTokens): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(TOKENS_PATH, JSON.stringify(tokens, null, 2), "utf8");
}

/** Merge a partial update into the stored tokens, preserving the refresh token. */
export async function updateTokens(
  patch: Partial<StoredTokens>,
): Promise<StoredTokens> {
  const existing = (await readTokens()) ?? ({} as StoredTokens);
  const merged: StoredTokens = {
    ...existing,
    ...patch,
    // Never clobber an existing refresh_token with an empty value — Google
    // only returns it on the first consent.
    refresh_token: patch.refresh_token || existing.refresh_token,
  };
  await writeTokens(merged);
  return merged;
}

export async function clearTokens(): Promise<void> {
  try {
    await fs.unlink(TOKENS_PATH);
  } catch {
    /* nothing to clear */
  }
}
