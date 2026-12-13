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
- Useful Tools: Image Studio, Voice to Text, File Converter, Downloader, Background Remover, Image Upscaler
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

## Image Studio

Open **Useful Tools → Image Studio → Models**. The first release targets Linux x86-64 CPUs. Leave room for the rest of the server. Generation uses up to two CPU cores and an 8 GiB container limit. A model can fit on disk and still run out of memory.

1. Click **SD Turbo** to open [stabilityai/sd-turbo](https://huggingface.co/stabilityai/sd-turbo). Read the model card and license, then install `sd_turbo.safetensors` (about 5.2 GB). Follow the progress in the status card. The server verifies the selected revision and SHA-256.
2. Select the local file under **Create → Model**. Try 512 × 512, two steps, CFG 1, sampler `euler_a` and an empty negative prompt. Describe a scene, for example *A blue ceramic mug on a wooden table, soft morning light*. Click **Generate image**.
3. The first generation fetches a pinned, checksum-verified [stable-diffusion.cpp](https://github.com/leejet/stable-diffusion.cpp) CPU package from GitHub. Once the files are cached, inference runs locally. Leave the page and return to check progress or cancel. Jobs run one at a time with a two-hour generation limit.
4. Select a thumbnail and click **PNG** to save it. The gallery holds the latest 24 images in the Docker volume `studio-data`. PNG metadata can include your prompt. Check it before sharing. Delete images in the gallery and remove weights in the model manager.

**Other models.** Search by keyword or paste a Hugging Face repository URL or `owner/model`. The catalog uses the default branch and lists up to 2,000 verifiable GGUF and Safetensors files, up to 8 GiB each for installation. Only public, ungated repositories work. Hugging Face receives searches and model requests. The worker does not send prompts to a hosted inference API.

For separate components install each file, choose **Split** under **Advanced → Model components**, then assign the exact VAE and text encoders required by that model (CLIP-L/G, T5XXL or LLM). Start with the settings on its model card. A file extension does not guarantee architecture support. Diffusers folders, individual shards and LoRA adapters alone are unsuitable. Use only trusted weights. Checksums verify integrity, not trustworthiness.

If generation fails, check that you selected matching files, try a smaller model or lower the resolution. For an unavailable service run `cd ~/bio && docker compose ps studio`. Models are loaded on demand and released after each job.

### Using a LoRA

1. Open a public Hugging Face repository under **Image Studio → Models**. Check the file type and the base reference next to each adapter. Install a GGUF or Safetensors LoRA. For a file from an earlier version, click **Identify**.
2. Select the adapter under **Create → Style · LoRA**. Image Studio reads [Hugging Face model card metadata](https://huggingface.co/docs/hub/model-cards) and recognizes some common Safetensors hints. Choose a suggested repository to install a compatible checkpoint. When there are several variants, check the author's instructions. If no base is declared, check the model card and select a base manually.
3. For supported MOSS Image SFT GGUF adapters, **Check MOSS package** lists the missing Q4_K_S diffusion weights, Qwen3.5 9B Q3_K_S, Flux2 VAE and tokenizer. Check the publishers' licenses before confirming. The four files total about 7.6 GiB. Allow additional memory for the adapter and computation. Installation can succeed even if generation exceeds the 8 GiB worker limit. Completed files remain available after cancellation.
4. Choose one adapter at a time, adjust strength (default 0.8), and use the trigger words recommended by the author. Leave the selector empty to disable it. Image Studio inserts the LoRA tag itself. Use a matching architecture. The file format and repository tags alone cannot guarantee compatibility.

## Optional Roblox client

The tile stays hidden until the local helper responds. On the Ubuntu server as the normal Homeserver user run

```bash
bash ~/panel-agent/roblox.sh enable
```

This installs XFCE, TigerVNC, noVNC, [Sober](https://sober.vinegarhq.org/) and Firefox, enables user services at boot and tries to install the matching MangoHud runtime for FPS limits. It needs sudo for system packages and a separate VNC password (6–8 characters). Choose **n** for view-only. Sober is a third-party client. Hardware and Roblox compatibility vary.

1. From your computer open a tunnel with `ssh -N -L 6083:127.0.0.1:6082 USER@SERVER`. Substitute your Ubuntu user and host. Visit [the local viewer](http://localhost:6083/vnc.html) and connect. Keep ports 5902 and 6082 private.
2. In the remote desktop terminal run `flatpak run org.vinegarhq.Sober`. Complete setup, sign in and close Sober. For short private invites also run `flatpak run org.mozilla.firefox` and sign in to Roblox there. Use a dedicated Firefox profile. During a short invite the helper reads local Firefox session recovery data to match the redirect.
3. Open **Useful Tools → Roblox Client**. Paste a game URL or private server invite and click **Join**. The dashboard works after the SSH tunnel closes. Set limits while stopped. CPU is a percentage of the whole machine, RAM uses decimal MB, and zero means no extra limit. Very low RAM can close the game.
4. **Join again** uses server-local history (40 entries, including private invite targets). **Clear history** removes these entries. Browser history is separate. To stop the optional services and hide the tile run `bash ~/panel-agent/roblox.sh disable`. Installed apps, local data and user lingering remain.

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
    panel --> studio[Image Studio · CPU]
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
