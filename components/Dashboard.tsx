"use client";

import { useCallback, useEffect, useState } from "react";
import ScaleToFit from "./ScaleToFit";
import ClockCard from "./ClockCard";
import WeatherCard from "./WeatherCard";
import PhotoFrame from "./PhotoFrame";
import WeekCalendar from "./WeekCalendar";
import type { WeatherData } from "@/lib/weather";
import type { CalendarEvent, CalendarSource } from "@/lib/calendar";

export interface DashboardConfig {
  calendarRefreshMs: number;
  weatherRefreshMs: number;
}

async function getJson(url: string): Promise<{ ok: boolean; status: number; data: any }> {
  const res = await fetch(url, { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export default function Dashboard({ config }: { config: DashboardConfig }) {
  const [weather, setWeather] = useState<WeatherData | null>(null);

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [calendars, setCalendars] = useState<CalendarSource[]>([]);
  const [weekStart, setWeekStart] = useState<string | null>(null);
  const [calError, setCalError] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(false);

  const [photos, setPhotos] = useState<{ id: string }[]>([]);

  // Cursor is visible by default; add ?kiosk=1 on the wall display to hide it.
  const [hideCursor, setHideCursor] = useState(false);
  useEffect(() => {
    setHideCursor(new URLSearchParams(window.location.search).has("kiosk"));
  }, []);

  const loadWeather = useCallback(async () => {
    const { ok, data } = await getJson("/api/weather");
    if (ok) setWeather(data);
  }, []);

  const loadCalendar = useCallback(async () => {
    const { ok, status, data } = await getJson("/api/calendar");
    if (ok) {
      setEvents(data.events ?? []);
      setCalendars(data.calendars ?? []);
      setWeekStart(data.weekStart ?? null);
      setCalError(null);
      setNeedsAuth(false);
    } else if (status === 401) {
      setNeedsAuth(true);
    } else {
      setCalError(data.error ?? "error");
    }
  }, []);

  const loadPhotos = useCallback(async () => {
    const { ok, data } = await getJson("/api/photos");
    if (ok) setPhotos(data.photos ?? []);
  }, []);

  useEffect(() => {
    loadWeather();
    loadCalendar();
    loadPhotos();
    const w = setInterval(loadWeather, config.weatherRefreshMs);
    const c = setInterval(loadCalendar, config.calendarRefreshMs);
    const p = setInterval(loadPhotos, 30 * 60 * 1000);
    return () => {
      clearInterval(w);
      clearInterval(c);
      clearInterval(p);
    };
  }, [loadWeather, loadCalendar, loadPhotos, config.weatherRefreshMs, config.calendarRefreshMs]);

  return (
    <ScaleToFit>
      <div
        className={`kiosk ${hideCursor ? "hide-cursor" : ""}`}
        style={{
          width: 1920,
          height: 1080,
          padding: 48,
          display: "flex",
          gap: 40,
          position: "relative",
        }}
      >
        {/* Left rail */}
        <div
          style={{
            width: 556,
            display: "flex",
            flexDirection: "column",
            gap: 36,
            minHeight: 0,
          }}
        >
          <ClockCard />
          <WeatherCard weather={weather} />
          <PhotoFrame photos={photos} />
        </div>

        {/* Calendar (dominant) */}
        <WeekCalendar
          events={events}
          calendars={calendars}
          weekStart={weekStart}
          needsAuth={needsAuth}
          error={calError}
        />

        {/* Settings shortcut */}
        <a
          href="/setup"
          aria-label="Settings"
          style={{
            position: "absolute",
            bottom: 18,
            right: 18,
            color: "var(--faint)",
            opacity: 0.4,
            padding: 8,
            borderRadius: 999,
          }}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </a>
      </div>
    </ScaleToFit>
  );
}
