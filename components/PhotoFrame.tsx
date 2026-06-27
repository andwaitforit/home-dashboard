"use client";

import { useEffect, useState } from "react";

/**
 * Inline photo slideshow that fills the bottom of the left rail. Crossfades
 * through the cached Google Photos selection every 6.5s with progress dots —
 * an always-visible photo frame, not a screensaver.
 */
export default function PhotoFrame({ photos }: { photos: { id: string }[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (photos.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % photos.length), 6500);
    return () => clearInterval(id);
  }, [photos.length]);

  // Keep the index valid if the photo set shrinks.
  useEffect(() => {
    if (index >= photos.length) setIndex(0);
  }, [photos.length, index]);

  const frame: React.CSSProperties = {
    position: "relative",
    flex: 1,
    minHeight: 0,
    borderRadius: 30,
    overflow: "hidden",
    boxShadow: "var(--card-shadow)",
    background: "var(--photo-fallback)",
  };

  if (photos.length === 0) {
    return (
      <div style={frame}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            color: "var(--muted)",
            fontSize: 18,
            padding: 24,
          }}
        >
          Add favorite photos in setup to start the slideshow
        </div>
      </div>
    );
  }

  const showDots = photos.length >= 2 && photos.length <= 12;

  return (
    <div style={frame}>
      {photos.map((p, i) => (
        <div
          key={p.id}
          style={{
            position: "absolute",
            inset: 0,
            opacity: i === index ? 1 : 0,
            transition: "opacity 1.3s ease",
          }}
        >
          <img
            src={`/api/photos/image/${encodeURIComponent(p.id)}`}
            alt=""
            draggable={false}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </div>
      ))}

      {showDots && (
        <div
          style={{
            position: "absolute",
            left: 24,
            bottom: 22,
            display: "flex",
            gap: 8,
            zIndex: 5,
          }}
        >
          {photos.map((p, i) => (
            <div
              key={p.id}
              style={{
                width: 9,
                height: 9,
                borderRadius: "50%",
                background: i === index ? "#E8E3DA" : "rgba(255,255,255,0.45)",
                boxShadow: "0 1px 3px rgba(0,0,0,.3)",
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
