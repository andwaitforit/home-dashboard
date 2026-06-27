#!/usr/bin/env bash
#
# Launch the Home Dashboard in Chromium kiosk mode on a Raspberry Pi.
# Waits for the local Next.js server, disables screen blanking, then opens
# Chromium fullscreen. Wire this into autostart (LXDE/Wayland) or a systemd
# --user service after a graphical session is available.
#
set -euo pipefail

# ?kiosk=1 hides the mouse cursor via CSS on the wall display.
URL="${DASH_URL:-http://localhost:3000/?kiosk=1}"

# Pick whichever Chromium binary exists on this Pi image.
CHROME="$(command -v chromium-browser || command -v chromium || echo chromium-browser)"

# Disable screen blanking / DPMS so the wall display stays on (X11).
if command -v xset >/dev/null 2>&1; then
  xset s off || true
  xset -dpms || true
  xset s noblank || true
fi

# Hide the mouse cursor when idle (optional; needs `unclutter`).
command -v unclutter >/dev/null 2>&1 && unclutter -idle 0.1 -root &

# Wait until the dashboard server responds.
echo "Waiting for $URL ..."
until curl -sf -o /dev/null "$URL"; do sleep 2; done

exec "$CHROME" \
  --kiosk \
  --noerrdialogs \
  --disable-infobars \
  --disable-session-crashed-bubble \
  --disable-features=Translate \
  --check-for-update-interval=31536000 \
  --autoplay-policy=no-user-gesture-required \
  --app="$URL"
