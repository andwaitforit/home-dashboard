/**
 * Google Photos Picker API integration.
 *
 * Since March 2025 apps can no longer read a user's library or "Favorites"
 * automatically. Instead the user picks photos/albums via the Picker; the app
 * receives access only to that selection. We download the picked items into a
 * local cache so the always-on dashboard can display them without needing a
 * live access token (Picker baseUrls expire after ~60 minutes).
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { getAccessToken } from "./google";
import { PHOTOS_DB_PATH, PHOTO_CACHE_DIR, DATA_DIR } from "./config";

const PICKER_API = "https://photospicker.googleapis.com/v1";

export interface PickerSession {
  sessionId: string;
  pickerUri: string;
  mediaItemsSet: boolean;
  pollIntervalMs: number;
}

export interface CachedPhoto {
  id: string;
  filename: string;
  mimeType: string;
  width?: number;
  height?: number;
  cachedAt: number;
}

interface PhotosDb {
  updatedAt: number;
  photos: CachedPhoto[];
}

// ---- on-disk photo database -------------------------------------------------

async function readDb(): Promise<PhotosDb> {
  try {
    return JSON.parse(await fs.readFile(PHOTOS_DB_PATH, "utf8")) as PhotosDb;
  } catch {
    return { updatedAt: 0, photos: [] };
  }
}

async function writeDb(db: PhotosDb): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(PHOTOS_DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

export async function listCachedPhotos(): Promise<CachedPhoto[]> {
  return (await readDb()).photos;
}

function cacheFileFor(id: string): string {
  // Picker ids are opaque + URL-safe-ish; hash-free sanitise is enough.
  return path.join(PHOTO_CACHE_DIR, encodeURIComponent(id));
}

export async function readCachedPhoto(
  id: string,
): Promise<{ data: Buffer; mimeType: string } | null> {
  const db = await readDb();
  const meta = db.photos.find((p) => p.id === id);
  if (!meta) return null;
  try {
    const data = await fs.readFile(cacheFileFor(id));
    return { data, mimeType: meta.mimeType };
  } catch {
    return null;
  }
}

// ---- Picker session lifecycle ----------------------------------------------

export async function createPickerSession(): Promise<PickerSession> {
  const token = await getAccessToken();
  const res = await fetch(`${PICKER_API}/sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: "{}",
  });
  if (!res.ok) {
    throw new Error(`Create picker session failed: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  return {
    sessionId: data.id,
    pickerUri: data.pickerUri,
    mediaItemsSet: Boolean(data.mediaItemsSet),
    pollIntervalMs: parsePollInterval(data.pollingConfig?.pollInterval),
  };
}

export async function getPickerSession(sessionId: string): Promise<PickerSession> {
  const token = await getAccessToken();
  const res = await fetch(`${PICKER_API}/sessions/${encodeURIComponent(sessionId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`Get picker session failed: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  return {
    sessionId: data.id,
    pickerUri: data.pickerUri,
    mediaItemsSet: Boolean(data.mediaItemsSet),
    pollIntervalMs: parsePollInterval(data.pollingConfig?.pollInterval),
  };
}

async function deletePickerSession(sessionId: string, token: string): Promise<void> {
  try {
    await fetch(`${PICKER_API}/sessions/${encodeURIComponent(sessionId)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    /* best effort */
  }
}

/** Google returns durations like "3s"; convert to ms (default 3000). */
function parsePollInterval(value?: string): number {
  if (!value) return 3000;
  const m = /([\d.]+)s/.exec(value);
  return m ? Math.max(1000, Math.round(parseFloat(m[1]) * 1000)) : 3000;
}

/**
 * After the user finishes picking, list the selected media, download each into
 * the local cache, persist metadata, then tear the session down. Replaces the
 * previous selection. Returns the number of photos now cached.
 */
export async function syncPickedMedia(sessionId: string): Promise<number> {
  const token = await getAccessToken();
  await fs.mkdir(PHOTO_CACHE_DIR, { recursive: true });

  // 1. Page through the picked media items.
  const items: any[] = [];
  let pageToken: string | undefined;
  do {
    const params = new URLSearchParams({ sessionId, pageSize: "100" });
    if (pageToken) params.set("pageToken", pageToken);
    const res = await fetch(`${PICKER_API}/mediaItems?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      throw new Error(`List media failed: ${res.status} ${await res.text()}`);
    }
    const data = await res.json();
    items.push(...(data.mediaItems ?? []));
    pageToken = data.nextPageToken;
  } while (pageToken);

  // 2. Download photos (skip videos) into the cache.
  const photos: CachedPhoto[] = [];
  for (const item of items) {
    const file = item.mediaFile;
    if (!file?.baseUrl) continue;
    if (item.type && item.type !== "PHOTO") continue; // images only for the screensaver

    // "=w1600-h1200" requests a sensibly-sized render rather than the original.
    const dlRes = await fetch(`${file.baseUrl}=w1600-h1200`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!dlRes.ok) continue;
    const buf = Buffer.from(await dlRes.arrayBuffer());
    await fs.writeFile(cacheFileFor(item.id), buf);

    const meta = file.mediaFileMetadata ?? {};
    photos.push({
      id: item.id,
      filename: file.filename || `${item.id}.jpg`,
      mimeType: file.mimeType || "image/jpeg",
      width: meta.width ? Number(meta.width) : undefined,
      height: meta.height ? Number(meta.height) : undefined,
      cachedAt: Date.now(),
    });
  }

  // 3. Prune cache files no longer in the selection.
  const keep = new Set(photos.map((p) => encodeURIComponent(p.id)));
  try {
    for (const f of await fs.readdir(PHOTO_CACHE_DIR)) {
      if (!keep.has(f)) await fs.unlink(path.join(PHOTO_CACHE_DIR, f)).catch(() => {});
    }
  } catch {
    /* cache dir may be empty */
  }

  await writeDb({ updatedAt: Date.now(), photos });
  await deletePickerSession(sessionId, token);
  return photos.length;
}
