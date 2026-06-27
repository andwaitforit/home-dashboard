"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface Status {
  configured: boolean;
  connected: boolean;
  email: string | null;
}

interface CalendarItem {
  id: string;
  summary: string;
  color: string;
  hidden: boolean;
}

type PhotoPhase = "idle" | "creating" | "picking" | "syncing" | "done" | "error";

export default function SetupPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [photoCount, setPhotoCount] = useState<number | null>(null);
  const [calendars, setCalendars] = useState<CalendarItem[] | null>(null);

  const [phase, setPhase] = useState<PhotoPhase>("idle");
  const [pickerUri, setPickerUri] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refresh = useCallback(async () => {
    const s = await fetch("/api/auth/status").then((r) => r.json());
    setStatus(s);
    const p = await fetch("/api/photos").then((r) => r.json());
    setPhotoCount(p.photos?.length ?? 0);

    if (s.connected) {
      const c = await fetch("/api/calendars");
      setCalendars(c.ok ? (await c.json()).calendars : null);
    } else {
      setCalendars(null);
    }
  }, []);

  async function toggleCalendar(id: string, visible: boolean) {
    if (!calendars) return;
    const next = calendars.map((c) =>
      c.id === id ? { ...c, hidden: !visible } : c,
    );
    setCalendars(next); // optimistic
    await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        hiddenCalendarIds: next.filter((c) => c.hidden).map((c) => c.id),
      }),
    });
  }

  useEffect(() => {
    refresh();
    // Surface OAuth callback results from the query string.
    const params = new URLSearchParams(window.location.search);
    if (params.get("connected")) setMessage("Google account connected ✓");
    if (params.get("error")) setMessage(`Error: ${params.get("error")}`);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [refresh]);

  async function disconnect() {
    await fetch("/api/auth/disconnect", { method: "POST" });
    setMessage("Disconnected.");
    refresh();
  }

  async function startPicker() {
    setPhase("creating");
    setMessage(null);
    setPickerUri(null);
    try {
      const res = await fetch("/api/photos/picker", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start picker");
      setPickerUri(data.pickerUri);
      setPhase("picking");
      pollSession(data.sessionId, data.pollIntervalMs || 3000);
    } catch (e) {
      setPhase("error");
      setMessage(e instanceof Error ? e.message : "Failed to start picker");
    }
  }

  function pollSession(sessionId: string, intervalMs: number) {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/photos/picker?sessionId=${encodeURIComponent(sessionId)}`);
        const data = await res.json();
        if (data.mediaItemsSet) {
          if (pollRef.current) clearInterval(pollRef.current);
          await syncSelection(sessionId);
        }
      } catch {
        /* keep polling */
      }
    }, intervalMs);
  }

  async function syncSelection(sessionId: string) {
    setPhase("syncing");
    try {
      const res = await fetch("/api/photos/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sync failed");
      setPhase("done");
      setMessage(`Cached ${data.count} photo${data.count === 1 ? "" : "s"} ✓`);
      setPickerUri(null);
      refresh();
    } catch (e) {
      setPhase("error");
      setMessage(e instanceof Error ? e.message : "Sync failed");
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-3xl font-semibold">Home Dashboard · Setup</h1>
      <p className="mt-2 text-text-dim">
        Connect a Google account and choose photos for the screensaver.
      </p>

      {message && (
        <div className="mt-6 rounded-xl border border-panel-border bg-panel px-4 py-3">
          {message}
        </div>
      )}

      {/* --- Google connection --- */}
      <section className="mt-8 rounded-2xl border border-panel-border bg-panel p-6">
        <h2 className="text-xl font-semibold">Google account</h2>
        {!status ? (
          <p className="mt-3 text-text-dim">Checking…</p>
        ) : !status.configured ? (
          <p className="mt-3 text-text-dim">
            OAuth credentials are missing. Set <code>GOOGLE_CLIENT_ID</code> and{" "}
            <code>GOOGLE_CLIENT_SECRET</code> in <code>.env.local</code>, then
            restart.
          </p>
        ) : status.connected ? (
          <div className="mt-3 flex items-center justify-between">
            <span>
              Connected{status.email ? ` as ${status.email}` : ""} ✓
            </span>
            <button
              onClick={disconnect}
              className="rounded-lg border border-panel-border px-4 py-2 text-sm hover:bg-bg-soft"
            >
              Disconnect
            </button>
          </div>
        ) : (
          <a
            href="/api/auth/google"
            className="mt-3 inline-block rounded-xl bg-accent px-5 py-2.5 font-medium text-bg"
          >
            Connect Google
          </a>
        )}
      </section>

      {/* --- Calendars --- */}
      {status?.connected && (
        <section className="mt-6 rounded-2xl border border-panel-border bg-panel p-6">
          <h2 className="text-xl font-semibold">Calendars</h2>
          <p className="mt-1 text-sm text-text-dim">
            Choose which calendars appear on the dashboard.
          </p>
          {calendars === null ? (
            <p className="mt-3 text-text-dim">Loading…</p>
          ) : calendars.length === 0 ? (
            <p className="mt-3 text-text-dim">No calendars found.</p>
          ) : (
            <div className="mt-3 flex flex-col divide-y divide-panel-border">
              {calendars.map((c) => (
                <label
                  key={c.id}
                  className="flex cursor-pointer items-center gap-3 py-2.5"
                >
                  <input
                    type="checkbox"
                    checked={!c.hidden}
                    onChange={(e) => toggleCalendar(c.id, e.target.checked)}
                    className="h-5 w-5 accent-[var(--accent)]"
                  />
                  <span
                    className="inline-block h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: c.color }}
                  />
                  <span className={c.hidden ? "text-text-dim line-through" : ""}>
                    {c.summary}
                  </span>
                </label>
              ))}
            </div>
          )}
          <p className="mt-3 text-xs text-text-dim">
            The dashboard refreshes every few minutes, or reload it to see
            changes immediately.
          </p>
        </section>
      )}

      {/* --- Photos --- */}
      <section className="mt-6 rounded-2xl border border-panel-border bg-panel p-6">
        <h2 className="text-xl font-semibold">Screensaver photos</h2>
        <p className="mt-1 text-sm text-text-dim">
          {photoCount === null
            ? "…"
            : `${photoCount} photo${photoCount === 1 ? "" : "s"} cached.`}
        </p>

        {status?.connected ? (
          <>
            <button
              onClick={startPicker}
              disabled={phase === "creating" || phase === "syncing" || phase === "picking"}
              className="mt-4 rounded-xl bg-accent px-5 py-2.5 font-medium text-bg disabled:opacity-50"
            >
              {phase === "creating"
                ? "Opening picker…"
                : phase === "syncing"
                  ? "Downloading photos…"
                  : "Choose photos from Google Photos"}
            </button>

            {phase === "picking" && pickerUri && (
              <div className="mt-4 rounded-xl border border-panel-border bg-bg-soft p-4">
                <p className="text-sm text-text-dim">
                  Open this link (here or on your phone), pick your photos, then
                  tap <strong>Done</strong> in Google Photos. This page updates
                  automatically.
                </p>
                <a
                  href={pickerUri}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block break-all text-accent underline"
                >
                  {pickerUri}
                </a>
              </div>
            )}
          </>
        ) : (
          <p className="mt-3 text-text-dim">Connect a Google account first.</p>
        )}
      </section>

      <div className="mt-8">
        <a href="/" className="text-accent underline">
          ← Back to dashboard
        </a>
      </div>
    </div>
  );
}
