/**
 * Central configuration for the home dashboard.
 *
 * Secrets and machine-specific values come from environment variables
 * (see .env.example). Everything has a sensible default so the app boots
 * even before it has been fully configured.
 */
import path from "node:path";

const env = process.env;

/** Where runtime state (OAuth tokens, cached photos) is persisted on disk. */
export const DATA_DIR = env.DATA_DIR
  ? path.resolve(env.DATA_DIR)
  : path.join(process.cwd(), ".data");

export const TOKENS_PATH = path.join(DATA_DIR, "tokens.json");
export const PHOTOS_DB_PATH = path.join(DATA_DIR, "photos.json");
export const PHOTO_CACHE_DIR = path.join(DATA_DIR, "photo-cache");

/** Base URL the app is served from (used to build the OAuth redirect URI). */
export const APP_URL = (env.APP_URL || "http://localhost:3000").replace(/\/$/, "");

export const google = {
  clientId: env.GOOGLE_CLIENT_ID || "",
  clientSecret: env.GOOGLE_CLIENT_SECRET || "",
  redirectUri: `${APP_URL}/api/auth/google/callback`,
  /**
   * calendar.readonly  -> all calendars the user can see, including shared ones
   * photospicker...    -> read media the user selects via the Photos Picker
   * openid/email       -> identify which account is connected
   */
  scopes: [
    "https://www.googleapis.com/auth/calendar.readonly",
    "https://www.googleapis.com/auth/photospicker.mediaitems.readonly",
    "openid",
    "email",
  ],
};

export function googleConfigured(): boolean {
  return Boolean(google.clientId && google.clientSecret);
}

/** Weather location + units for the Open-Meteo module (no API key required). */
export const weather = {
  latitude: Number(env.WEATHER_LAT ?? "43.2081"),
  longitude: Number(env.WEATHER_LON ?? "-71.5376"),
  /** Friendly label shown in the UI. */
  locationName: env.WEATHER_LOCATION_NAME || "Concord, NH",
  /** "fahrenheit" | "celsius" */
  temperatureUnit: (env.WEATHER_UNIT || "fahrenheit") as "fahrenheit" | "celsius",
  timezone: env.TIMEZONE || "auto",
};

/** UI behaviour. */
export const ui = {
  timezone: env.TIMEZONE || undefined, // undefined => browser/system local time
  /** How often the dashboard refetches calendar/weather data (ms). */
  calendarRefreshMs: 5 * 60 * 1000,
  weatherRefreshMs: 15 * 60 * 1000,
  /** Day the week grid starts on: 0 = Sunday, 1 = Monday. */
  weekStartsOn: Number(env.WEEK_STARTS_ON ?? "1"),
};
