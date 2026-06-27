"use client";

import { useEffect, useState } from "react";

const BASE_W = 1920;
const BASE_H = 1080;

/**
 * Renders children inside a fixed 1920×1080 canvas, then uniformly scales it to
 * fill the viewport (letterboxing if the aspect ratio differs). Lets us build
 * the design at its exact spec dimensions and stay pixel-faithful on any
 * display — including the Pi's 1080p output.
 */
export default function ScaleToFit({ children }: { children: React.ReactNode }) {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const fit = () =>
      setScale(Math.min(window.innerWidth / BASE_W, window.innerHeight / BASE_H));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  return (
    <div
      className="flex h-screen w-screen items-center justify-center overflow-hidden"
      style={{ background: "var(--stone)" }}
    >
      <div
        style={{
          width: BASE_W,
          height: BASE_H,
          transform: `scale(${scale})`,
          transformOrigin: "center center",
          flex: "none",
        }}
      >
        {children}
      </div>
    </div>
  );
}
