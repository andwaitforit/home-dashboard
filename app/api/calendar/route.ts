import { NextResponse } from "next/server";
import { getCalendarWeek } from "@/lib/calendar";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getCalendarWeek();
    return NextResponse.json(data);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "calendar_error";
    const status = /not connected|not configured/i.test(msg) ? 401 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
