import { NextResponse } from "next/server";
import { googleConfigured } from "@/lib/config";
import { readTokens } from "@/lib/tokenStore";

export const dynamic = "force-dynamic";

/** Report whether OAuth is configured and an account is connected. */
export async function GET() {
  const tokens = await readTokens();
  return NextResponse.json({
    configured: googleConfigured(),
    connected: Boolean(tokens?.refresh_token),
    email: tokens?.email ?? null,
    scopes: tokens?.scope ?? null,
  });
}
