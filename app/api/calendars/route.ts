import { NextResponse } from "next/server";
import { listCalendarsWithState } from "@/lib/calendar";

export const dynamic = "force-dynamic";

/** List all visible calendars with their show/hide state (for the settings UI). */
export async function GET() {
  try {
    const calendars = await listCalendarsWithState();
    return NextResponse.json({ calendars });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "calendars_error";
    const status = /not connected|not configured/i.test(msg) ? 401 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
