import { NextResponse, type NextRequest } from "next/server";
import { syncPickedMedia } from "@/lib/photos";

export const dynamic = "force-dynamic";
// Downloading many photos can take a while.
export const maxDuration = 300;

/** Download the picked media into the local cache. Body: { sessionId }. */
export async function POST(req: NextRequest) {
  let sessionId: string | undefined;
  try {
    sessionId = (await req.json())?.sessionId;
  } catch {
    /* fall through to validation */
  }
  if (!sessionId) {
    return NextResponse.json({ error: "missing sessionId" }, { status: 400 });
  }
  try {
    const count = await syncPickedMedia(sessionId);
    return NextResponse.json({ ok: true, count });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "sync_error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
