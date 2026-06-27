import { NextResponse } from "next/server";
import { clearTokens } from "@/lib/tokenStore";

export const dynamic = "force-dynamic";

/** Forget the connected Google account. */
export async function POST() {
  await clearTokens();
  return NextResponse.json({ ok: true });
}
