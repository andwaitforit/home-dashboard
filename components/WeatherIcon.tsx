import type { CSSProperties } from "react";
import type { IconType } from "@/lib/weather";

/**
 * CSS-drawn weather glyphs (sun / partly / cloud / rain), ported faithfully
 * from the design prototype's mkIcon(). `size` is the icon box width in px.
 */
const CLOUD = "#DEE2DB";

function Sun({ size, style }: { size: number; style?: CSSProperties }) {
  return (
    <div
      style={{
        position: "absolute",
        width: size,
        height: size,
        borderRadius: "50%",
        background: "radial-gradient(circle at 35% 35%, #F4D08C, #E3A047)",
        boxShadow: `0 0 ${size * 0.42}px rgba(227,160,71,.5)`,
        ...style,
      }}
    />
  );
}

function Cloud({ sc, style }: { sc: number; style?: CSSProperties }) {
  return (
    <div style={{ position: "absolute", width: 34 * sc, height: 22 * sc, ...style }}>
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          width: 34 * sc,
          height: 13 * sc,
          borderRadius: 99,
          background: CLOUD,
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: 5 * sc,
          left: 3 * sc,
          width: 15 * sc,
          height: 15 * sc,
          borderRadius: "50%",
          background: CLOUD,
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: 6 * sc,
          left: 12 * sc,
          width: 20 * sc,
          height: 20 * sc,
          borderRadius: "50%",
          background: CLOUD,
        }}
      />
    </div>
  );
}

function Rain({ u, style }: { u: number; style?: CSSProperties }) {
  return (
    <div style={{ position: "absolute", display: "flex", gap: 4 * u, ...style }}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            width: 2.5 * u,
            height: 8 * u,
            borderRadius: 99,
            background: "#8FA6BE",
          }}
        />
      ))}
    </div>
  );
}

export default function WeatherIcon({
  type,
  size,
}: {
  type: IconType;
  size: number;
}) {
  const px = size;
  const u = px / 48;
  const box: CSSProperties = { position: "relative", width: px, height: px * 0.86 };

  let kids: React.ReactNode;
  if (type === "sun") {
    kids = <Sun size={28 * u} style={{ top: 8 * u, left: px / 2 - 14 * u }} />;
  } else if (type === "cloud") {
    kids = <Cloud sc={1.05 * u} style={{ bottom: 6 * u, left: px / 2 - 18 * u }} />;
  } else if (type === "rain") {
    kids = (
      <>
        <Cloud sc={1 * u} style={{ top: 0, left: px / 2 - 17 * u }} />
        <Rain u={u} style={{ bottom: 0, left: px / 2 - 9 * u }} />
      </>
    );
  } else {
    // partly
    kids = (
      <>
        <Sun size={22 * u} style={{ top: 0, left: 6 * u }} />
        <Cloud sc={1 * u} style={{ bottom: 2 * u, left: px / 2 - 9 * u }} />
      </>
    );
  }

  return <div style={box}>{kids}</div>;
}
