"use client";

import type { CSSProperties } from "react";
import type { CalendarEvent, CalendarSource } from "@/lib/calendar";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "#7E9472" -> "rgba(126,148,114,0.13)" for the event-chip background tint. */
function tint(hex: string, alpha = 0.13): string {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex);
  if (!m) return `rgba(193,122,91,${alpha})`;
  const [r, g, b] = [m[1], m[2], m[3]].map((h) => parseInt(h, 16));
  return `rgba(${r},${g},${b},${alpha})`;
}

function eventTime(ev: CalendarEvent): string {
  if (ev.allDay) return "All day";
  const d = new Date(ev.start);
  let hr = d.getHours() % 12;
  if (hr === 0) hr = 12;
  return `${hr}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function weekRange(days: Date[]): string {
  const first = days[0];
  const last = days[days.length - 1];
  if (first.getMonth() === last.getMonth()) {
    return `${MONTHS[first.getMonth()]} ${first.getDate()} – ${last.getDate()}`;
  }
  return `${MONTHS[first.getMonth()]} ${first.getDate()} – ${MONTHS[last.getMonth()]} ${last.getDate()}`;
}

const card: CSSProperties = {
  flex: 1,
  display: "flex",
  flexDirection: "column",
  background: "var(--card)",
  borderRadius: 30,
  padding: "34px 34px 30px",
  boxShadow: "var(--card-shadow)",
  minWidth: 0,
};

export default function WeekCalendar({
  events,
  calendars,
  weekStart,
  needsAuth,
  error,
}: {
  events: CalendarEvent[];
  calendars: CalendarSource[];
  weekStart: string | null;
  needsAuth?: boolean;
  error?: string | null;
}) {
  if (needsAuth || error) {
    return (
      <div style={{ ...card, alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontSize: 22, color: "var(--muted-2)", marginBottom: 16 }}>
          {needsAuth ? "Calendar not connected" : "Calendar unavailable"}
        </div>
        {needsAuth && (
          <a
            href="/setup"
            style={{
              background: "var(--accent)",
              color: "#fff",
              borderRadius: 14,
              padding: "10px 22px",
              fontSize: 18,
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            Open setup
          </a>
        )}
      </div>
    );
  }

  const start = weekStart ? new Date(weekStart) : startOfThisWeekMonday();
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return d;
  });

  return (
    <div style={card}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          marginBottom: 24,
        }}
      >
        <div>
          <div className="font-serif" style={{ fontSize: 34, color: "var(--ink)" }}>
            This Week
          </div>
          <div style={{ fontSize: 16, color: "var(--muted-2)", marginTop: 2, fontWeight: 500 }}>
            {weekRange(days)}
          </div>
        </div>
        <div style={{ display: "flex", gap: 20, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {calendars.map((c) => (
            <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 11, height: 11, borderRadius: "50%", background: c.color }} />
              <div style={{ fontSize: 15, color: "var(--ink-3)", fontWeight: 600 }}>
                {c.summary}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 7-day grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gap: 13,
          flex: 1,
          minHeight: 0,
        }}
      >
        {days.map((day) => {
          const isToday = sameDay(day, today);
          const dayEvents = events.filter((e) => sameDay(new Date(e.start), day));
          return (
            <div
              key={day.toISOString()}
              style={{
                display: "flex",
                flexDirection: "column",
                minHeight: 0,
                borderRadius: 18,
                padding: "14px 11px",
                background: isToday ? "var(--accent-tint)" : "var(--card-alt)",
                border: `1px solid ${isToday ? "var(--accent-border)" : "var(--hairline-soft)"}`,
              }}
            >
              {/* Column header */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 5,
                  paddingBottom: 12,
                  marginBottom: 10,
                  borderBottom: "1px solid var(--hairline)",
                }}
              >
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: ".09em",
                    color: isToday ? "var(--accent)" : "var(--faint)",
                  }}
                >
                  {day.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase()}
                </div>
                <div
                  className="font-serif"
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: isToday ? "var(--accent)" : "transparent",
                    fontSize: 25,
                    color: isToday ? "#fff" : "var(--ink-2)",
                  }}
                >
                  {day.getDate()}
                </div>
              </div>

              {/* Events */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  flex: 1,
                  minHeight: 0,
                  overflow: "hidden",
                }}
              >
                {dayEvents.map((ev) => (
                  <div
                    key={`${ev.calendarId}:${ev.id}`}
                    style={{
                      display: "flex",
                      gap: 8,
                      alignItems: "stretch",
                      background: tint(ev.color),
                      borderRadius: 11,
                      padding: "8px 9px",
                    }}
                  >
                    <div
                      style={{
                        width: 4,
                        borderRadius: 2,
                        background: ev.color,
                        flex: "none",
                      }}
                    />
                    <div style={{ display: "flex", flexDirection: "column", gap: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "var(--muted-2)" }}>
                        {eventTime(ev)}
                      </div>
                      <div
                        style={{
                          fontSize: 15,
                          fontWeight: 500,
                          color: "var(--ink-4)",
                          lineHeight: 1.2,
                        }}
                      >
                        {ev.title}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function startOfThisWeekMonday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const diff = (d.getDay() - 1 + 7) % 7;
  d.setDate(d.getDate() - diff);
  return d;
}
