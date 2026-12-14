# Homeserver

Mach aus einem alten Laptop deinen Server. Im Admin-Panel verwaltest du deine Website, Dateien, Minecraft und Discord-Bots.

[![Neueste Version](https://img.shields.io/github/v/release/h3nrx/homeserver?style=flat-square&labelColor=42464d&color=161b22&label=version)](https://github.com/h3nrx/homeserver/releases/latest) [![Lizenz MIT](https://img.shields.io/badge/lizenz-MIT-161b22?style=flat-square&labelColor=42464d)](LICENSE) [![Ubuntu Server 26.04 LTS](https://img.shields.io/badge/Ubuntu_Server-26.04_LTS-161b22?style=flat-square&labelColor=42464d&logo=ubuntu&logoColor=white)](https://ubuntu.com/download/server) [![Docker](https://img.shields.io/badge/Docker-161b22?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com/) [![Tailscale Funnel](https://img.shields.io/badge/Tailscale_Funnel-161b22?style=flat-square&logo=tailscale&logoColor=white)](https://tailscale.com/kb/1223/funnel) &nbsp; [English](README.md) · **Deutsch**

**[Homeserver einrichten](#installieren)**

![Homeserver-Admin-Panel in der Kachelansicht mit Systemwerten, Minecraft und Dateiwerkzeugen](.github/assets/admin.jpg)

*Das Admin-Panel in der Kachelansicht. Das Twilight-Layout findest du unter Design.*

## Installieren

Du brauchst ein frisch installiertes Ubuntu Server 26.04 LTS, etwa 20 GB freien Speicher und ein Tailscale-Konto. Führe die Befehle auf dem Server als normaler Benutzer aus.

```bash
curl -fsSL https://github.com/h3nrx/homeserver/archive/refs/heads/main.tar.gz | tar -xz
cd homeserver-main
bash install.sh
```

Der Installer führt dich durch die Tailscale-Anmeldung und zeigt dir die Adressen für Website und Admin-Panel.

[Handbuch](docs/guide.de.md) · [Vollständige Einrichtung](docs/guide.de.md#installieren) · [Konfiguration](docs/guide.de.md#eigene-einstellungen) · [Changelog](CHANGELOG.md)
