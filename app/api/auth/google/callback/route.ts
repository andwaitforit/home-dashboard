import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { exchangeCode } from "@/lib/google";
import { APP_URL } from "@/lib/config";

export const dynamic = "force-dynamic";

/** OAuth redirect target: validate state, exchange the code, store tokens. */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  const jar = await cookies();
  const expectedState = jar.get("oauth_state")?.value;
  jar.delete("oauth_state");

  if (error) {
    return NextResponse.redirect(`${APP_URL}/setup?error=${encodeURIComponent(error)}`);
  }
  if (!code || !state || state !== expectedState) {
    return NextResponse.redirect(`${APP_URL}/setup?error=invalid_state`);
  }

  try {
    await exchangeCode(code);
    return NextResponse.redirect(`${APP_URL}/setup?connected=1`);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "exchange_failed";
    return NextResponse.redirect(`${APP_URL}/setup?error=${encodeURIComponent(msg)}`);
  }
}
