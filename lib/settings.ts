/**
 * User-adjustable dashboard settings, persisted to disk on the Pi.
 * Currently: which calendars to hide from the week grid.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { DATA_DIR } from "./config";

const SETTINGS_PATH = path.join(DATA_DIR, "settings.json");

export interface Settings {
  /** Calendar ids the user has chosen NOT to display. */
  hiddenCalendarIds: string[];
}

const DEFAULTS: Settings = { hiddenCalendarIds: [] };

export async function readSettings(): Promise<Settings> {
  try {
    const raw = JSON.parse(await fs.readFile(SETTINGS_PATH, "utf8"));
    return { ...DEFAULTS, ...raw };
  } catch {
    return { ...DEFAULTS };
  }
}

export async function writeSettings(patch: Partial<Settings>): Promise<Settings> {
  const merged = { ...(await readSettings()), ...patch };
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(SETTINGS_PATH, JSON.stringify(merged, null, 2), "utf8");
  return merged;
}
