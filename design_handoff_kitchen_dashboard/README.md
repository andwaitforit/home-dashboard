# Handoff: Kitchen Home Dashboard (Variation A)

## Overview
An always-on **home dashboard** for a wall-mounted display in a light, airy kitchen
(white cabinets, white quartz counters). It shows three modules at a glance:

1. **Local weather** — current conditions + a 5-day forecast
2. **Photo slideshow** — a crossfading family photo frame
3. **Shared family calendar** — a 7-day week view, color-coded per person

Plus a large **clock + date** header. The calendar is the dominant module; weather,
clock, and photos sit in a left rail. Target display is a **large landscape screen
(1920 × 1080, 16:9)**, viewed from across a room — so type is large and contrast is
gentle to suit the bright, neutral room.

## About the Design Files
The files in this bundle are **design references built in HTML** — a prototype showing
the intended look, layout, and behavior. They are **not production code to ship as-is**.
The task is to **recreate this design in the target codebase's existing environment**
(React, Vue, SwiftUI, a smart-display framework, etc.) using its established components,
data layer, and patterns. If no codebase exists yet, choose an appropriate framework and
implement the design there.

The HTML uses a small in-house "Design Component" runtime (`support.js`) — that runtime
is an authoring convenience, **not** something to port. Read the markup and the logic
class for intent (layout, values, behavior) and rebuild with native primitives.

## Fidelity
**High-fidelity.** Colors, typography, spacing, and layout are final and intended to be
matched closely. Real data sources (weather API, calendar feeds, photo album) should
replace the hard-coded sample data.

## Screens / Views

### Single screen: Kitchen Dashboard
Full-bleed, fixed **1920 × 1080**. No scrolling — everything fits one screen.

**Root layout**
- Outer container: `padding: 48px`, `background: #EFEBE3` (warm stone), `display: flex`, `gap: 40px`.
- **Left rail**: fixed `width: 556px`, vertical `flex` column, `gap: 36px`. Contains Clock, Weather, Photo (in that order, top→bottom). Photo card flexes to fill remaining height.
- **Calendar**: `flex: 1` (fills the rest, ~1240px wide), the dominant module.
- All cards: `background: #FCFBF8`, `border-radius: 30px`, shadow `0 1px 2px rgba(60,53,46,.04), 0 14px 36px rgba(60,53,46,.05)`.

#### Component: Clock card
- Padding `38px 40px`.
- Greeting eyebrow: 15px / weight 600 / `letter-spacing .04em` / uppercase / color `#C17A5B` (terracotta). Text switches by time of day: "Good morning" (<12), "Good afternoon" (<17), "Good evening".
- Time: **Newsreader serif, weight 300, 104px**, `line-height .92`, color `#37322B`. 12-hour, no leading zero (e.g. `7:14`).
- AM/PM: Newsreader 30px, color `#A39A8C`, baseline-aligned to the right of the time.
- Date: 21px / weight 500 / color `#7C7464`, e.g. "Saturday, June 27".

#### Component: Weather card
- Padding `32px 36px`.
- Header row (space-between): label "WEATHER" (13px / 700 / `letter-spacing .12em` / uppercase / `#A8A092`) and location (15px / 600 / `#7C7464`, e.g. "Hillside").
- Current block (flex row, `gap: 22px`, `margin: 18px 0 22px`):
  - Weather icon, ~80px (see **Weather icons** below).
  - Temp: Newsreader 300 / 74px / `#37322B`, with a smaller `°` (Newsreader 30px / `#A39A8C`).
  - Condition text: 19px / 600 / `#4A443B` (e.g. "Partly Cloudy"); below it "H:78°  L:61°" 15px / `#9A9183`.
- Forecast row: top border `1px solid rgba(60,53,46,.07)`, `padding-top: 18px`, 5 equal columns (`flex: 1` each, space-between). Each column stacks: day label (13px / 600 / `#9A9183`), icon (~44px), then hi (16px / 700 / `#4A443B`) + lo (14px / `#B3AB9D`) baseline-aligned.

#### Component: Photo slideshow
- Fills remaining rail height (`flex: 1`), `border-radius: 30px`, `overflow: hidden`, fallback bg `#E7E2D8`.
- Three stacked images, absolutely positioned (`inset: 0`), crossfaded via `opacity` with `transition: opacity 1.3s ease`. Advances every **6.5s**, cycling 0→1→2.
- Progress dots: bottom-left (`left: 24px; bottom: 22px`), 3 dots 9px, `gap: 8px`. Active dot `#E8E3DA`, inactive `rgba(255,255,255,0.45)`, each with `box-shadow: 0 1px 3px rgba(0,0,0,.3)`.
- In the prototype these are drag-to-fill placeholders (`<image-slot>`). In production, bind to a real shared photo album / album API.

#### Component: Calendar (dominant)
- Padding `34px 34px 30px`, `flex: 1`.
- Header row (space-between, align-end):
  - Left: "This Week" (Newsreader 34px / `#37322B`) + range subtitle (16px / 500 / `#9A9183`, e.g. "June 22 – 28").
  - Right: people legend — for each person a 11px color dot + name (15px / 600 / `#5C554A`), `gap: 20px`.
- Week grid: `display: grid; grid-template-columns: repeat(7, 1fr); gap: 13px`, fills remaining height (`flex: 1; min-height: 0`). Columns are **Mon → Sun**.
- **Day column**: `border-radius: 18px`, `padding: 14px 11px`.
  - Normal day: bg `#FBFAF7`, border `1px solid rgba(60,53,46,.05)`.
  - **Today**: bg `rgba(193,122,91,0.05)`, border `rgba(193,122,91,0.24)`.
  - Column header (centered, bottom border `1px solid rgba(60,53,46,.07)`): weekday (12px / 700 / `letter-spacing .09em`) + a 42px circle holding the day number (Newsreader 25px). Normal: weekday `#A8A092`, number `#4A443B` on transparent circle. Today: weekday `#C17A5B`, number `#FFFFFF` on a `#C17A5B` filled circle.
  - Events list: vertical flex, `gap: 8px`, clipped (`overflow: hidden`).
- **Event chip**: flex row, `gap: 8px`, `border-radius: 11px`, `padding: 8px 9px`, background = the owner's tint color. A 4px full-height color bar (owner's solid color) on the left, then a column with time (13px / 600 / `#9A9183`) over title (15px / 500 / `#3E382F`, `line-height 1.2`).

## Interactions & Behavior
- **Live clock**: re-renders at least every minute (prototype ticks every 20s). Recompute greeting, time, AM/PM, and date from the device clock.
- **Photo crossfade**: timer every 6.5s advances the active index (mod 3); active image fades to `opacity: 1`, others to `0` over 1.3s; active progress dot updates.
- **No direct user input** is assumed (it's an ambient display). If the target supports touch, candidate interactions: tap calendar event → detail, tap photo → pause/next, tap weather → hourly view. None are in this prototype.
- **Responsive**: designed for a fixed 16:9 canvas. If the real display differs, keep the 556px rail proportional (~29% width) and let the calendar flex. Maintain the one-screen, no-scroll constraint.

## State Management
- `now: Date` — drives clock + date; updated on an interval.
- `slideIndex: 0|1|2` — current photo; advanced on a 6.5s interval (mod number-of-photos).
- **Data to fetch in production:**
  - Weather: current temp, condition, location, today H/L, and a 5-day forecast (per day: label, condition type, hi, lo). Condition type maps to one of four icons: `sun`, `partly`, `cloud`, `rain`.
  - Calendar: events grouped by day for the visible week. Each event: `{ time, title, ownerId }`. Each owner: `{ name, color }`. "Today" is computed from the device date and highlighted.
  - Photos: ordered list of image URLs from a shared album.

## Design Tokens

**Colors**
- Room/background (stone): `#EFEBE3`
- Card surface: `#FCFBF8`; alt/empty surfaces: `#FBFAF7`, `#E7E2D8`
- Text — primary `#37322B`, secondary `#4A443B` / `#5C554A`, muted `#7C7464` / `#9A9183`, faint `#A8A092` / `#A39A8C` / `#B3AB9D`
- **Accent (terracotta)**: `#C17A5B` — used for greeting eyebrow + today highlight. Tints: bg `rgba(193,122,91,0.05)`, border `rgba(193,122,91,0.24)`.
- **People colors** (color-coded calendars):
  - Maya — sage `#7E9472` (tint `rgba(126,148,114,0.12)`)
  - Theo — dusty blue `#6E89A6` (tint `rgba(110,137,166,0.12)`)
  - Iris — oak/amber `#BE8B45` (tint `rgba(190,139,69,0.14)`)
  - Leo — muted mauve `#A8728A` (tint `rgba(168,114,138,0.13)`)
- Weather icon palette: sun `radial-gradient(circle at 35% 35%, #F4D08C, #E3A047)` + glow `rgba(227,160,71,.5)`; cloud `#DEE2DB`; rain `#8FA6BE`.
- Hairlines: `rgba(60,53,46,.05–.07)`; shadow base `rgba(60,53,46,.04/.05)`.

**Typography**
- Display serif: **Newsreader** (weights 300/400/500) — clock, temperature, "This Week", day numbers.
- UI sans: **Hanken Grotesk** (400/500/600/700) — everything else.

**Spacing** — outer padding 48px; rail gap 36px; rail↔calendar gap 40px; card padding ~32–38px; calendar grid gap 13px; event gap 8px.

**Radius** — cards 30px; day columns 18px; event chips 11px; today number circle 50%.

**Shadow** — cards: `0 1px 2px rgba(60,53,46,.04), 0 14px 36px rgba(60,53,46,.05)`.

## Weather icons
Four lightweight icon types, composed from CSS circles/pills (no icon font in the
prototype — substitute your app's icon set if you have one):
- `sun` — single warm gradient circle with a soft glow.
- `partly` — small sun top-left + a cloud (3 stacked light-gray circles on a pill) bottom-right.
- `cloud` — the cloud shape alone.
- `rain` — cloud with three short dusty-blue droplet lines beneath.
Sizes used: ~80px in the current-conditions block, ~44px in the forecast row.

## Assets
- **Fonts**: Newsreader + Hanken Grotesk (Google Fonts) — already linked in the HTML `<head>`. Swap for your app's equivalents if needed.
- **Photos**: user-supplied via the shared album; the prototype uses drag-to-fill placeholders.
- **Icons**: weather glyphs are CSS-drawn in the prototype. No external image/icon assets are required.

## Files
- `Kitchen Dashboard A.dc.html` — the design reference (markup + a logic class holding sample data and behavior). Read the markup for layout/styling and the `renderVals()` method for the data shape and values.
- `image-slot.js`, `support.js` — runtime libs the prototype loads to render in a browser. **Reference only — do not port.** Open `Kitchen Dashboard A.dc.html` in a browser to see it live.
