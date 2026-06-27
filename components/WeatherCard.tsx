"use client";

import type { WeatherData } from "@/lib/weather";
import WeatherIcon from "./WeatherIcon";

export default function WeatherCard({
  weather,
}: {
  weather: WeatherData | null;
}) {
  const card: React.CSSProperties = {
    background: "var(--card)",
    borderRadius: 30,
    padding: "32px 36px",
    boxShadow: "var(--card-shadow)",
  };

  if (!weather) {
    return (
      <div style={card}>
        <div style={{ color: "var(--muted-2)", fontSize: 18 }}>Loading weather…</div>
      </div>
    );
  }

  const { current, daily, locationName } = weather;
  const today = daily[0];
  // Five forecast columns: today + next four, today labelled "Today".
  const forecast = daily.slice(0, 5).map((d, i) => ({ ...d, label: i === 0 ? "Today" : d.weekday }));

  return (
    <div style={card}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div
          style={{
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: ".12em",
            color: "var(--faint)",
            textTransform: "uppercase",
          }}
        >
          Weather
        </div>
        <div style={{ fontSize: 15, fontWeight: 600, color: "var(--muted)" }}>
          {locationName}
        </div>
      </div>

      {/* Current conditions */}
      <div style={{ display: "flex", alignItems: "center", gap: 22, margin: "18px 0 22px" }}>
        <div style={{ flex: "none" }}>
          <WeatherIcon type={current.iconType} size={80} />
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
          <div
            className="font-serif"
            style={{ fontWeight: 300, fontSize: 74, lineHeight: 0.9, color: "var(--ink)" }}
          >
            {current.temperature}
          </div>
          <div className="font-serif" style={{ fontSize: 30, color: "var(--faint-2)" }}>
            °
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <div style={{ fontSize: 19, fontWeight: 600, color: "var(--ink-2)" }}>
            {current.description}
          </div>
          <div style={{ fontSize: 15, color: "var(--muted-2)" }}>
            H:{today?.high}°&nbsp;&nbsp;L:{today?.low}°
          </div>
        </div>
      </div>

      {/* 5-day forecast */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          borderTop: "1px solid var(--hairline)",
          paddingTop: 18,
        }}
      >
        {forecast.map((f) => (
          <div
            key={f.date}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
              flex: 1,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--muted-2)" }}>
              {f.label}
            </div>
            <WeatherIcon type={f.iconType} size={44} />
            <div style={{ display: "flex", alignItems: "baseline", gap: 5 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: "var(--ink-2)" }}>
                {f.high}°
              </div>
              <div style={{ fontSize: 14, color: "var(--faint-3)" }}>{f.low}°</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
