<div align="center">

**English** · [Deutsch](README.de.md)

<img src="server/bio/site/img/default-logo-192.png" width="88" alt="Homeserver logo">

# Homeserver

**Turn an old laptop into your own server.**<br>
Website, admin panel, Minecraft, Discord bots and a file host, all at home and reachable from anywhere.

[![Release](https://img.shields.io/github/v/release/h3nrx/homeserver?style=flat-square&color=111&label=release)](https://github.com/h3nrx/homeserver/releases/latest)
[![License](https://img.shields.io/badge/license-MIT-111?style=flat-square)](LICENSE)
[![Ubuntu](https://img.shields.io/badge/Ubuntu_Server-26.04_LTS-111?style=flat-square&logo=ubuntu&logoColor=white)](https://ubuntu.com/download/server)
[![Docker](https://img.shields.io/badge/Docker-111?style=flat-square&logo=docker&logoColor=white)](#how-it-works)
[![Tailscale](https://img.shields.io/badge/Tailscale_Funnel-111?style=flat-square&logo=tailscale&logoColor=white)](https://tailscale.com/kb/1223/funnel)
[![Languages](https://img.shields.io/badge/English_·_Deutsch-111?style=flat-square)](#features)

[Features](#features) · [Install](#install) · [Updates](#updates) · [How it works](#how-it-works) · [Settings](#your-own-settings) · [Changelog](CHANGELOG.md)

<br>

<img src=".github/assets/admin.jpg" alt="The admin panel" width="100%">

</div>

<br>

## Why

An old laptop in a drawer is a perfectly good server: it has a battery as a backup, a screen and barely makes a sound. Homeserver sets everything up with **one command** and gives you a clean admin panel to run it. No port forwarding on your router, no domain to buy: the public address comes from **Tailscale Funnel**.

<br>

## Features

<table>
<tr>
<td width="50%" valign="top">

**🖥️ System**
- Live CPU, memory, disk, network and temperature
- Ubuntu updates, restart and shut down with one click
- Status screen on the laptop's own display, with commands
- Join a Wi-Fi network or switch to LAN only, right at the laptop (`/wlan`)
- Blocked logins at a glance

**⛏️ Minecraft (Paper)**
- Start, stop, live console, players, whitelist
- Plugin shop with **Modrinth** and **CurseForge**
- Plays from outside your home through playit.gg (optional)

**🤖 Discord**
- Upload Python bots, start them, read their logs
- Compress videos to fit Discord's upload limit

</td>
<td width="50%" valign="top">

**📁 File Host**
- Folders, drag & drop, a storage limit you choose
- Every file is **private** until you create a share link
- Previews for pictures, videos, text and documents, PDFs page by page
- Uploads straight from iPhone and iPad with a shortcut

**🧰 Tools**
- Clips, Pastebin, Music Radio
- Useful Tools: Voice to Text, File Converter, Downloader, Background Remover, Image Upscaler
- Training log, Grade calculator, watch-only Wallet

**✨ Everywhere**
- Installable as an app, works on the phone
- English and German, switch under Design

</td>
</tr>
</table>

<br>

<div align="center">
<img src=".github/assets/start.jpg" alt="The public start page" width="100%">
<sub>The public start page: your server's name, the time and calm contour lines.</sub>
</div>

<br>

## Install

**You need:** a laptop or PC with a fresh **Ubuntu Server 26.04 LTS**, connected to the internet, a free **[Tailscale](https://tailscale.com)** account and about 20 GB of free disk space.

Times on the website, in the panel and on the laptop screen follow the time zone Ubuntu is set to. Check it with `timedatectl` and change it before installing, e.g. `sudo timedatectl set-timezone Europe/Berlin`.

On the server, as your normal user (not with `sudo`):

```bash
curl -fsSL https://github.com/h3nrx/homeserver/archive/refs/heads/main.tar.gz | tar -xz
cd homeserver-main
bash install.sh
```

The installer asks for:

1. your Ubuntu password (for `sudo`; you won't see it while typing),
2. a name for your server (shown on the website and in the panel),
3. a new admin password for the panel (at least 12 characters, not your Ubuntu password),
4. a Tailscale sign-in: open the link it shows and sign in. If it says *Funnel is not enabled*, open that link too and click **Enable**.

At the end it shows the addresses of your website and admin panel. Restart once with `sudo reboot` and you're done.

> [!TIP]
> You can run `install.sh` again at any time. Passwords, data and settings are kept.

<details>
<summary><b>Optional extras</b></summary>

<br>

- **Minecraft from outside your home** (without opening ports): create a free [playit.gg](https://playit.gg) agent, then run `bash ~/playit/set-secret.sh` and paste its secret key.
- **Wallet** (watch-only Bitcoin + Litecoin): run `python3 ~/wallet/new-wallet.py` directly at the laptop. It shows 12 words once: write them on paper. Only the public addresses are saved.
- **Camera tab**: `touch ~/panel-agent/camera.on`, then reload the admin. Off again with `rm ~/panel-agent/camera.on`.

</details>

<br>

## Updates

In the admin panel, open **Updates** and click **Install**.

1. The new version is downloaded from GitHub and checked.
2. Every file that gets replaced is backed up.
3. Only the parts that changed are restarted.
4. If the panel doesn't answer afterwards, everything is **rolled back automatically**.

An update never touches your `.env` files, the admin password, uploaded files, bots, music, the Minecraft world or your own logos.

<details>
<summary><b>Updating by hand, and servers from the old ZIP kit</b></summary>

<br>

By hand (`v1.0.0` stands for the version you want):

```bash
sudo bash /usr/local/lib/homeserver/update.sh v1.0.0
```

The log is at `/var/lib/homeserver/update.log`.

Servers that were set up with the old ZIP kit switch over once, then they get the update button too:

```bash
curl -fsSL https://raw.githubusercontent.com/h3nrx/homeserver/main/bootstrap.sh -o bootstrap.sh
bash bootstrap.sh
```

The script reads name, logo and address from your current files, shows them to you to check and then installs the newest version.

</details>

<br>

<div align="center">
<img src=".github/assets/system.jpg" alt="System overview" width="49%">
<img src=".github/assets/pdf.jpg" alt="PDF preview, page by page" width="49%">
</div>

<br>

## How it works

```mermaid
flowchart LR
  you([Browser / phone]) -->|HTTPS| funnel[Tailscale Funnel]
  funnel --> nginx
  subgraph laptop [Your laptop · Ubuntu Server]
    nginx[nginx · website + files] --> panel[Admin panel · Node.js]
    panel --> media[Media service · Python]
    panel -->|fixed actions only| agent[Panel agent · root]
    agent --> mc[Minecraft · Docker]
    agent --> bots[Discord bots]
    agent --> screen[Laptop screen]
  end
```

- **Everything in containers runs read-only**, without extra Linux capabilities and with `no-new-privileges`.
- The admin panel can't run shell commands. It asks the small **panel agent**, which only knows a fixed list of actions.
- **Login lockout** after 3 wrong passwords, a firewall, hardened SSH and automatic security updates.
- Files are private by default. A share link is only made when you ask for one.

<details>
<summary><b>Folder layout</b></summary>

<br>

```
install.sh       first install
update.sh        updater (copied to /usr/local/lib/homeserver)
bootstrap.sh     switch-over for older kit installs
server/
  bio/           website, admin panel (Node), nginx, media service (Python)
  panel-agent/   small root helper: systemd, stats, updates, the laptop screen
  minecraft/     Paper server (Docker)
  playit/        optional tunnel for Minecraft
  wallet/        offline wallet generator (seed on paper only)
  systemd/       services
```

Placeholders like `__BRAND__` or `__HOME__` in `server/` are filled in from `config.env` during the install and every update.

</details>

<br>

## Your own settings

Everything that belongs only to your server is in `/etc/homeserver/config.env`:

| Key | Meaning |
| --- | --- |
| `BRAND` | Name on the website and in the panel |
| `SLUG` | Short name without special characters (for internal names) |
| `ICON` | Logo prefix: the pictures are called `<ICON>-logo-64.png`, `-192`, `-512`, `<ICON>-app-192.png`, `-512`, `<ICON>-apple-touch.png` |
| `PUBLIC_URL` | Public address (set by the installer) |
| `MC_MEMORY` | RAM for Minecraft, e.g. `4G` |
| `REPO` | Where updates come from |
| `TIMEZONE` | Time zone for the clock and dates, e.g. `Europe/Berlin` (taken from Ubuntu at install) |

**Your own logo:** put PNGs with the names above into `~/bio/site/img/` and change `ICON`. Then run the update once by hand with the current version, so the new names get filled in everywhere. Updates never overwrite your logos.

**Changed another key** (like `TIMEZONE`)? The same: run the update once by hand with the current version.

<br>

<div align="center">
<img src=".github/assets/phone.jpg" alt="The admin panel on a phone" width="260">
<br>
<sub>Works on the phone too, and installs as an app.</sub>
</div>

<br>

## License

[MIT](LICENSE). Use it, change it, share it.
