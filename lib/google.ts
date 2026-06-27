/**
 * Minimal Google OAuth 2.0 helper using plain fetch (no SDK).
 *
 * Flow:
 *   1. buildAuthUrl()  -> send the user to Google's consent screen
 *   2. exchangeCode()  -> swap the returned code for tokens, store them
 *   3. getAccessToken() -> return a valid access token, refreshing as needed
 */
import { google, googleConfigured } from "./config";
import { readTokens, updateTokens, type StoredTokens } from "./tokenStore";

const AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const USERINFO_ENDPOINT = "https://openidconnect.googleapis.com/v1/userinfo";

/** Build the Google consent URL. `state` is echoed back to the callback. */
export function buildAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: google.clientId,
    redirect_uri: google.redirectUri,
    response_type: "code",
    scope: google.scopes.join(" "),
    access_type: "offline", // request a refresh token
    prompt: "consent", // force refresh_token issuance even on re-auth
    include_granted_scopes: "true",
    state,
  });
  return `${AUTH_ENDPOINT}?${params.toString()}`;
}

interface TokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
  token_type: string;
  id_token?: string;
}

/** Exchange an authorization code for tokens and persist them. */
export async function exchangeCode(code: string): Promise<StoredTokens> {
  const res = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: google.clientId,
      client_secret: google.clientSecret,
      redirect_uri: google.redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) {
    throw new Error(`Token exchange failed: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as TokenResponse;

  let email: string | undefined;
  try {
    const userRes = await fetch(USERINFO_ENDPOINT, {
      headers: { Authorization: `Bearer ${data.access_token}` },
    });
    if (userRes.ok) email = (await userRes.json()).email;
  } catch {
    /* email is best-effort */
  }

  return updateTokens({
    refresh_token: data.refresh_token,
    access_token: data.access_token,
    expires_at: Date.now() + data.expires_in * 1000,
    scope: data.scope,
    email,
  });
}

/** Refresh and persist a new access token using the stored refresh token. */
async function refreshAccessToken(refreshToken: string): Promise<string> {
  const res = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: google.clientId,
      client_secret: google.clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) {
    throw new Error(`Token refresh failed: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as TokenResponse;
  await updateTokens({
    access_token: data.access_token,
    expires_at: Date.now() + data.expires_in * 1000,
    scope: data.scope,
  });
  return data.access_token;
}

/**
 * Return a valid access token, refreshing if it is missing or within 60s of
 * expiry. Throws if the app isn't connected to a Google account yet.
 */
export async function getAccessToken(): Promise<string> {
  if (!googleConfigured()) {
    throw new Error("Google OAuth is not configured (missing client id/secret).");
  }
  const tokens = await readTokens();
  if (!tokens?.refresh_token) {
    throw new Error("Not connected to Google. Visit /setup to connect.");
  }
  const stillValid =
    tokens.access_token && tokens.expires_at && tokens.expires_at - Date.now() > 60_000;
  if (stillValid) return tokens.access_token!;
  return refreshAccessToken(tokens.refresh_token);
}

export async function isConnected(): Promise<boolean> {
  const tokens = await readTokens();
  return Boolean(tokens?.refresh_token);
}
