import { NextResponse, type NextRequest } from "next/server";
import { createPickerSession, getPickerSession } from "@/lib/photos";

export const dynamic = "force-dynamic";

/** Create a new Picker session (returns the URL the user opens to pick). */
export async function POST() {
  try {
    return NextResponse.json(await createPickerSession());
  } catch (e) {
    return NextResponse.json({ error: errMsg(e) }, { status: statusFor(e) });
  }
}

/** Poll an existing Picker session for completion. ?sessionId=... */
export async function GET(req: NextRequest) {
  const sessionId = new URL(req.url).searchParams.get("sessionId");
  if (!sessionId) {
    return NextResponse.json({ error: "missing sessionId" }, { status: 400 });
  }
  try {
    return NextResponse.json(await getPickerSession(sessionId));
  } catch (e) {
    return NextResponse.json({ error: errMsg(e) }, { status: statusFor(e) });
  }
}

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : "picker_error";
}
function statusFor(e: unknown): number {
  return /not connected|not configured/i.test(errMsg(e)) ? 401 : 500;
}
