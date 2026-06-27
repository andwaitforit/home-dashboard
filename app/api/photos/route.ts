import { NextResponse } from "next/server";
import { listCachedPhotos } from "@/lib/photos";

export const dynamic = "force-dynamic";

/** List the locally-cached photo metadata for the screensaver. */
export async function GET() {
  const photos = await listCachedPhotos();
  return NextResponse.json({ photos });
}
