import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { buildAuthUrl } from "@/lib/google";
import { googleConfigured } from "@/lib/config";

export const dynamic = "force-dynamic";

/** Kick off the Google OAuth consent flow. */
export async function GET() {
  if (!googleConfigured()) {
    return NextResponse.json(
      { error: "Google OAuth not configured. Set GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET." },
      { status: 500 },
    );
  }
  // CSRF guard: random state echoed back and checked in the callback.
  const state = crypto.randomUUID();
  (await cookies()).set("oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });
  return NextResponse.redirect(buildAuthUrl(state));
}
