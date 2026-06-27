import { NextResponse, type NextRequest } from "next/server";
import { readSettings, writeSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await readSettings());
}

/** Update settings. Body: { hiddenCalendarIds?: string[] }. */
export async function POST(req: NextRequest) {
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  const patch: Record<string, unknown> = {};
  if (Array.isArray(body.hiddenCalendarIds)) {
    patch.hiddenCalendarIds = body.hiddenCalendarIds.filter(
      (x: unknown) => typeof x === "string",
    );
  }
  const settings = await writeSettings(patch);
  return NextResponse.json(settings);
}
