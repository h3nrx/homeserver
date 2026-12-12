#!/usr/bin/env bash
# Optional user services. Run as the normal Homeserver user over SSH.
set -euo pipefail
umask 077
if (( EUID == 0 )); then echo 'Run this command as your Homeserver user, without sudo.' >&2; exit 1; fi
unit="$HOME/.config/systemd/user"
lib="$HOME/.local/lib/homeserver-roblox"
desktop=homeserver-roblox-desktop.service
viewer=homeserver-roblox-novnc.service
case "${1:-}" in
  disable)
    systemctl --user disable --now "$viewer" "$desktop"
    echo 'Roblox disabled. Applications and local data retained.'
    exit ;;
  enable) ;;
  *) echo 'Usage: bash ~/panel-agent/roblox.sh enable|disable'; exit 2 ;;
esac
[[ -f "$HOME/panel-agent/roblox-panel.py" && -w /var/lib/panel/commands ]] || { echo 'Check Homeserver installation and user.'; exit 1; }
[[ "$(uname -m)" == x86_64 ]] || { echo 'Requires x86-64.'; exit 1; }
if systemctl --user is-active --quiet "$desktop" && systemctl --user is-active --quiet "$viewer"; then
  echo 'Already running.'; exit
fi
sudo apt-get update
sudo apt-get install --no-install-recommends -y flatpak xfce4 xfce4-terminal dbus-x11 xdg-desktop-portal-gtk xauth liblz4-1 tigervnc-standalone-server tigervnc-tools novnc websockify
flatpak remote-add --user --if-not-exists flathub https://flathub.org/repo/flathub.flatpakrepo
flatpak install --user --noninteractive -y flathub org.vinegarhq.Sober org.mozilla.firefox
runtime=$(flatpak info --user --show-runtime org.vinegarhq.Sober)
base=$(flatpak info --user --show-metadata "$runtime" | tr -d " " | sed -n 's/^runtime=org.freedesktop.Platform\/[^/]*\///p' | head -n1)
if [[ -z "$base" ]]; then
  base=$(flatpak info --user --show-metadata "$runtime" | tr -d " " | sed -n '/^\[Extensionorg.freedesktop.Platform.GL\]/,/^\[/s/^versions\?=\([0-9][0-9]\.[0-9][0-9]\).*/\1/p' | head -n1)
fi
if [[ "$base" =~ ^[0-9]{2}\.[0-9]{2}$ ]]; then
  flatpak install --user --noninteractive -y flathub "org.freedesktop.Platform.VulkanLayer.MangoHud//$base" || echo 'FPS cap unavailable.'
else
  echo 'Check the MangoHud runtime branch before using the FPS cap.'
fi
mkdir -p "$unit" "$lib" "$HOME/.config/tigervnc"
if [[ ! -s "$HOME/.config/tigervnc/passwd" ]]; then
  echo 'Choose a separate VNC password (6–8 characters). Answer n for view-only.'
  tigervncpasswd "$HOME/.config/tigervnc/passwd"
fi
cat > "$lib/desktop-session.sh" <<'SESSION'
#!/usr/bin/env bash
set -eu
unset SESSION_MANAGER DBUS_SESSION_BUS_ADDRESS
exec /usr/bin/dbus-run-session -- /bin/bash -c '
    /usr/bin/startxfce4 &
    desktop=$!
    /usr/bin/python3 "$HOME/panel-agent/roblox-panel.py" &
    helper=$!
    trap "kill $helper $desktop 2>/dev/null || true" EXIT
    wait -n "$desktop" "$helper"
'
SESSION
chmod 700 "$lib/desktop-session.sh"
cat > "$unit/$desktop" <<'UNIT'
[Unit]
Description=Homeserver Roblox private desktop
After=graphical-session-pre.target
[Service]
Type=simple
ExecStart=/usr/bin/tigervncserver :2 -fg -localhost yes -SecurityTypes VncAuth -geometry 1280x720 -depth 24 -xstartup %h/.local/lib/homeserver-roblox/desktop-session.sh
Restart=always
RestartSec=5s
TimeoutStopSec=15s
[Install]
WantedBy=default.target
UNIT
cat > "$unit/$viewer" <<'UNIT'
[Unit]
Description=Homeserver Roblox localhost desktop viewer
After=homeserver-roblox-desktop.service
[Service]
Type=simple
ExecStart=/usr/bin/websockify --web /usr/share/novnc 127.0.0.1:6082 127.0.0.1:5902
Restart=on-failure
RestartSec=5s
[Install]
WantedBy=default.target
UNIT
sudo loginctl enable-linger "$(id -un)"
systemctl --user daemon-reload
systemctl --user enable --now "$desktop" "$viewer"
for i in {1..35}; do
  if [[ -S /var/lib/panel/commands/roblox.sock ]] && curl -fsS -o /dev/null http://127.0.0.1:6082/vnc.html; then
    echo 'Open the SSH tunnel described in README, then sign in to Sober and Firefox.'
    exit 0
  fi
  sleep 1
done
echo 'Startup incomplete. Check systemctl --user status homeserver-roblox-desktop.service' >&2
exit 1
