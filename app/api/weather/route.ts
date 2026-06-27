import { NextResponse } from "next/server";
import { getWeather } from "@/lib/weather";

export const revalidate = 600; // cache the weather response for 10 minutes

export async function GET() {
  try {
    return NextResponse.json(await getWeather());
  } catch (e) {
    const msg = e instanceof Error ? e.message : "weather_error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
