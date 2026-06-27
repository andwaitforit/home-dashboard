"use client";

import { useEffect, useState } from "react";

const WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function ClockCard() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const card: React.CSSProperties = {
    background: "var(--card)",
    borderRadius: 30,
    padding: "38px 40px",
    boxShadow: "var(--card-shadow)",
  };

  if (!now) return <div style={card} />;

  const h = now.getHours();
  const m = now.getMinutes();
  let hr = h % 12;
  if (hr === 0) hr = 12;
  const greeting = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const timeStr = `${hr}:${String(m).padStart(2, "0")}`;
  const ampm = h < 12 ? "AM" : "PM";
  const dateStr = `${WD[now.getDay()]}, ${MO[now.getMonth()]} ${now.getDate()}`;

  return (
    <div style={card}>
      <div
        style={{
          fontSize: 15,
          fontWeight: 600,
          letterSpacing: ".04em",
          color: "var(--accent)",
          textTransform: "uppercase",
        }}
      >
        {greeting}
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginTop: 8 }}>
        <div
          className="font-serif"
          style={{ fontWeight: 300, fontSize: 104, lineHeight: 0.92, color: "var(--ink)" }}
        >
          {timeStr}
        </div>
        <div className="font-serif" style={{ fontSize: 30, color: "var(--faint-2)" }}>
          {ampm}
        </div>
      </div>
      <div style={{ fontSize: 21, color: "var(--muted)", marginTop: 10, fontWeight: 500 }}>
        {dateStr}
      </div>
    </div>
  );
}
