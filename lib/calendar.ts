/**
 * Google Calendar data layer.
 *
 * Lists every calendar the connected account can see (its own plus any shared
 * or subscribed calendars), then pulls upcoming events from each and merges
 * them into a single sorted, colour-coded agenda.
 */
import { getAccessToken } from "./google";
import { ui } from "./config";
import { readSettings } from "./settings";

const CAL_API = "https://www.googleapis.com/calendar/v3";

export interface CalendarSource {
  id: string;
  summary: string;
  /** Hex colour Google assigns to this calendar, e.g. "#4986e7". */
  color: string;
  primary: boolean;
}

export interface CalendarEvent {
  id: string;
  calendarId: string;
  calendarName: string;
  color: string;
  title: string;
  location?: string;
  /** ISO start; for all-day events this is a date at local midnight. */
  start: string;
  end: string;
  allDay: boolean;
}

async function gfetch(path: string, token: string): Promise<any> {
  const res = await fetch(`${CAL_API}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`Calendar API ${path} -> ${res.status} ${await res.text()}`);
  }
  return res.json();
}

export async function listCalendars(token: string): Promise<CalendarSource[]> {
  const data = await gfetch("/users/me/calendarList?fields=items(id,summary,backgroundColor,primary,selected)", token);
  return (data.items ?? [])
    // Respect the user's "show in list" choice in Google Calendar.
    .filter((c: any) => c.selected !== false)
    .map((c: any) => ({
      id: c.id,
      summary: c.summary,
      color: c.backgroundColor || "#4986e7",
      primary: Boolean(c.primary),
    }));
}

/** Local midnight at the start of the week containing `ref`. */
function startOfWeek(ref: Date, weekStartsOn: number): Date {
  const d = new Date(ref);
  d.setHours(0, 0, 0, 0);
  const diff = (d.getDay() - weekStartsOn + 7) % 7;
  d.setDate(d.getDate() - diff);
  return d;
}

export async function getCalendarWeek(): Promise<{
  calendars: CalendarSource[];
  events: CalendarEvent[];
  weekStart: string; // ISO date of the first column (local midnight)
}> {
  const token = await getAccessToken();
  const { hiddenCalendarIds } = await readSettings();
  const hidden = new Set(hiddenCalendarIds);
  const calendars = (await listCalendars(token)).filter((c) => !hidden.has(c.id));

  const timeMin = startOfWeek(new Date(), ui.weekStartsOn);
  const timeMax = new Date(timeMin);
  timeMax.setDate(timeMax.getDate() + 7);

  const perCalendar = await Promise.all(
    calendars.map(async (cal) => {
      const params = new URLSearchParams({
        timeMin: timeMin.toISOString(),
        timeMax: timeMax.toISOString(),
        singleEvents: "true", // expand recurring events into instances
        orderBy: "startTime",
        maxResults: "100",
        fields:
          "items(id,summary,location,start,end,status,transparency)",
      });
      try {
        const data = await gfetch(
          `/calendars/${encodeURIComponent(cal.id)}/events?${params}`,
          token,
        );
        return (data.items ?? [])
          .filter((e: any) => e.status !== "cancelled")
          .map((e: any): CalendarEvent => {
            const allDay = Boolean(e.start?.date);
            // Parse all-day "YYYY-MM-DD" as LOCAL midnight (appending a time)
            // so events land in the correct day column regardless of the
            // browser's UTC offset.
            const start = allDay ? `${e.start.date}T00:00:00` : e.start.dateTime;
            const end = allDay ? `${e.end.date}T00:00:00` : e.end.dateTime;
            return {
              id: e.id,
              calendarId: cal.id,
              calendarName: cal.summary,
              color: cal.color,
              title: e.summary || "(no title)",
              location: e.location,
              start,
              end,
              allDay,
            };
          });
      } catch {
        // One bad/forbidden calendar shouldn't break the whole agenda.
        return [];
      }
    }),
  );

  const events = perCalendar
    .flat()
    .sort((a, b) => {
      // All-day events sort before timed events on the same day.
      if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
      return new Date(a.start).getTime() - new Date(b.start).getTime();
    });

  return { calendars, events, weekStart: timeMin.toISOString() };
}

/** Every calendar the account can see, with its current show/hide state. */
export async function listCalendarsWithState(): Promise<
  (CalendarSource & { hidden: boolean })[]
> {
  const token = await getAccessToken();
  const { hiddenCalendarIds } = await readSettings();
  const hidden = new Set(hiddenCalendarIds);
  return (await listCalendars(token)).map((c) => ({
    ...c,
    hidden: hidden.has(c.id),
  }));
}
