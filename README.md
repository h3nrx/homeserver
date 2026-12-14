# Homeserver

Put an old laptop back to work. Host a website, share files, and manage Minecraft servers and Discord bots from one admin panel.

[![Latest release](https://img.shields.io/github/v/release/h3nrx/homeserver?style=flat-square&labelColor=42464d&color=161b22&label=release)](https://github.com/h3nrx/homeserver/releases/latest) [![License MIT](https://img.shields.io/badge/license-MIT-161b22?style=flat-square&labelColor=42464d)](LICENSE) [![Ubuntu Server 26.04 LTS](https://img.shields.io/badge/Ubuntu_Server-26.04_LTS-161b22?style=flat-square&labelColor=42464d&logo=ubuntu&logoColor=white)](https://ubuntu.com/download/server) [![Docker](https://img.shields.io/badge/Docker-161b22?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com/) [![Tailscale Funnel](https://img.shields.io/badge/Tailscale_Funnel-161b22?style=flat-square&logo=tailscale&logoColor=white)](https://tailscale.com/kb/1223/funnel) &nbsp; **English** · [Deutsch](README.de.md)

**[Set up Homeserver](#install)**

![Homeserver admin panel in tile view with system stats, Minecraft and file tools](.github/assets/admin.jpg)

*The admin panel in tile view. The Twilight layout is available under Design.*

## Install

Start with a fresh Ubuntu Server 26.04 LTS install, about 20 GB of free space and a Tailscale account. Run the following on the server as your regular user.

```bash
curl -fsSL https://github.com/h3nrx/homeserver/archive/refs/heads/main.tar.gz | tar -xz
cd homeserver-main
bash install.sh
```

The installer asks you to sign in to Tailscale and prints the addresses for your site and admin panel.

[Guide](docs/guide.md) · [Full setup](docs/guide.md#install) · [Configuration](docs/guide.md#your-own-settings) · [Changelog](CHANGELOG.md)
