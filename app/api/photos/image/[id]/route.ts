import { NextResponse, type NextRequest } from "next/server";
import { readCachedPhoto } from "@/lib/photos";

export const dynamic = "force-dynamic";

/** Serve a cached photo's bytes from disk. */
export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const photo = await readCachedPhoto(decodeURIComponent(id));
  if (!photo) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  return new NextResponse(new Uint8Array(photo.data), {
    headers: {
      "Content-Type": photo.mimeType,
      "Cache-Control": "public, max-age=86400",
    },
  });
}
