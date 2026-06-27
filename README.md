# Home Dashboard

A lightweight, self-hosted family wall calendar — a pared-down clone of the
Skylight Calendar that runs **locally on a Raspberry Pi**. No subscription, no
cloud account, your data stays on your network.

## Modules

- **📅 Calendar** — Google Calendar agenda across *all* calendars the account
  can see, including shared/subscribed ones, color-coded per calendar.
- **🌤️ Weather** — current conditions + 5-day forecast via
  [Open-Meteo](https://open-meteo.com) (free, no API key).
- **🖼️ Photos** — a photo screensaver that activates when the display is idle,
  populated via the **Google Photos Picker** (you pick an album/photos once;
  the Pi caches and cycles them).

Everything refreshes itself; the screen is meant to be left on a wall.

## Architecture

- **Next.js (App Router)** served by `next start` on the Pi.
- **Chromium in kiosk mode** points at `http://localhost:3000`.
- Google OAuth tokens and cached photos live in `./.data` on the Pi — never
  leave the device.
- Pure `fetch` to Google/Open-Meteo (no heavy SDKs) to stay light on the Pi.

```
lib/         google auth, calendar, weather, photos data layers
app/api/     route handlers (auth, calendar, weather, photos)
app/         dashboard page + /setup admin page
components/  Clock, Weather, Calendar, PhotosScreensaver, Dashboard
```

## 1. Google Cloud setup (one time)

1. Create a project at <https://console.cloud.google.com>.
2. **APIs & Services → Enable APIs** → enable:
   - **Google Calendar API**
   - **Google Photos Picker API**
3. **OAuth consent screen** → External → add your Google account as a **Test
   user** (keeps the app in testing; no verification needed for personal use).
4. **Credentials → Create Credentials → OAuth client ID → Web application**:
   - Authorized redirect URI: `http://localhost:3000/api/auth/google/callback`
   - (Add your Pi's LAN URL too if you'll open `/setup` from another device,
     e.g. `http://192.168.1.50:3000/api/auth/google/callback`, and set
     `APP_URL` to match.)
5. Copy the **Client ID** and **Client secret**.

> Note: Since March 2025 Google removed broad Photos read scopes. The Picker
> API is the supported path — you re-pick when you want to change the photo set.

## 2. Configure

```bash
cp .env.example .env.local
# edit .env.local: paste GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET,
# set your WEATHER_LAT / WEATHER_LON / WEATHER_LOCATION_NAME / TIMEZONE
```

## 3. Run

```bash
npm install
npm run build
npm run start        # serves on http://localhost:3000
```

Open <http://localhost:3000/setup>, click **Connect Google**, approve, then
**Choose photos from Google Photos**.

## 4. Run it on the Raspberry Pi

Install Node 20+ and Chromium, then:

```bash
git clone <this-repo> ~/home-dash && cd ~/home-dash
npm install && npm run build
cp .env.example .env.local   # fill in credentials
```

### Keep the server running (systemd)

`/etc/systemd/system/home-dash.service`:

```ini
[Unit]
Description=Home Dashboard
After=network-online.target

[Service]
WorkingDirectory=/home/pi/home-dash
ExecStart=/usr/bin/npm run start
Restart=always
User=pi
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now home-dash
```

### Launch Chromium kiosk on boot

See [`scripts/kiosk.sh`](scripts/kiosk.sh) — point an autostart entry or a
second systemd user service at it. It waits for the server, then opens
Chromium fullscreen with screen-blanking disabled.

## Configuration reference

All via `.env.local` (see `.env.example`): Google credentials, `APP_URL`,
weather location/units/timezone, and `SCREENSAVER_AFTER_MS` (idle delay before
the photo screensaver; `0` disables it).
