<div align="center">

[English](README.md) · **Deutsch**

<img src="server/bio/site/img/default-logo-192.png" width="88" alt="Homeserver-Logo">

# Homeserver

**Mach aus einem alten Laptop deinen eigenen Server.**<br>
Website, Admin-Panel, Minecraft, Discord-Bots und ein File Host, alles zu Hause und trotzdem überall erreichbar.

[![Release](https://img.shields.io/github/v/release/h3nrx/homeserver?style=flat-square&color=111&label=release)](https://github.com/h3nrx/homeserver/releases/latest)
[![License](https://img.shields.io/badge/license-MIT-111?style=flat-square)](LICENSE)
[![Ubuntu](https://img.shields.io/badge/Ubuntu_Server-26.04_LTS-111?style=flat-square&logo=ubuntu&logoColor=white)](https://ubuntu.com/download/server)
[![Docker](https://img.shields.io/badge/Docker-111?style=flat-square&logo=docker&logoColor=white)](#so-funktionierts)
[![Tailscale](https://img.shields.io/badge/Tailscale_Funnel-111?style=flat-square&logo=tailscale&logoColor=white)](https://tailscale.com/kb/1223/funnel)
[![Sprachen](https://img.shields.io/badge/Deutsch_·_English-111?style=flat-square)](#funktionen)

[Funktionen](#funktionen) · [Installieren](#installieren) · [Updates](#updates) · [So funktioniert's](#so-funktionierts) · [Einstellungen](#eigene-einstellungen) · [Changelog](CHANGELOG.md)

<br>

<img src=".github/assets/admin.jpg" alt="Das Admin-Panel" width="100%">

</div>

<br>

## Warum

Ein alter Laptop in der Schublade ist ein richtig guter Server: Er hat einen Akku als Notstrom, einen Bildschirm und ist kaum zu hören. Homeserver richtet alles mit **einem Befehl** ein und gibt dir ein aufgeräumtes Admin-Panel dazu. Keine Portfreigabe am Router, keine Domain kaufen: Die öffentliche Adresse kommt von **Tailscale Funnel**.

<br>

## Funktionen

<table>
<tr>
<td width="50%" valign="top">

**🖥️ System**
- CPU, Arbeitsspeicher, Speicher, Netzwerk und Temperatur live
- Ubuntu-Updates, Neustart und Ausschalten per Klick
- Statusanzeige auf dem Laptop-Bildschirm, mit Befehlen
- WLAN verbinden oder auf nur LAN umschalten, direkt am Laptop (`/wlan`)
- Gesperrte Logins auf einen Blick

**⛏️ Minecraft (Paper)**
- Starten, Stoppen, Live-Konsole, Spieler, Whitelist
- Plugin-Shop mit **Modrinth** und **CurseForge**
- Spielen von unterwegs über playit.gg (optional)

**🤖 Discord**
- Python-Bots hochladen, starten, Logs lesen
- Videos auf Discords Upload-Grenze komprimieren

</td>
<td width="50%" valign="top">

**📁 File Host**
- Ordner, Drag & Drop, Speichergrenze nach Wahl
- Jede Datei ist **privat**, bis du einen Teilen-Link erstellst
- Vorschau für Bilder, Videos, Text und Dokumente, PDFs Seite für Seite
- Hochladen direkt vom iPhone und iPad per Kurzbefehl

**🧰 Tools**
- Clips, Pastebin, Musik-Radio
- Nützliche Tools: Sprache zu Text, Datei-Konverter, Downloader, Hintergrund-Entferner, Bild-Upscaler
- Trainings-Log, Notenrechner, Wallet nur zum Ansehen

**✨ Überall**
- Als App installierbar, klappt auch am Handy
- Deutsch und Englisch, umschaltbar unter Design

</td>
</tr>
</table>

<br>

<div align="center">
<img src=".github/assets/start.jpg" alt="Die öffentliche Startseite" width="100%">
<sub>Die öffentliche Startseite: der Name deines Servers, die Uhrzeit und ruhige Höhenlinien.</sub>
</div>

<br>

## Installieren

**Du brauchst:** einen Laptop oder PC mit frisch installiertem **Ubuntu Server 26.04 LTS** und Internet, ein kostenloses **[Tailscale](https://tailscale.com)**-Konto und etwa 20 GB freien Speicher.

Uhrzeiten auf der Website, im Panel und auf dem Laptop-Bildschirm folgen der Zeitzone von Ubuntu. Prüfen mit `timedatectl` und vor der Installation ändern, z. B. `sudo timedatectl set-timezone Europe/Berlin`.

Auf dem Server, als normaler Benutzer (nicht mit `sudo`):

```bash
curl -fsSL https://github.com/h3nrx/homeserver/archive/refs/heads/main.tar.gz | tar -xz
cd homeserver-main
bash install.sh
```

Der Installer fragt nach:

1. deinem Ubuntu-Passwort (für `sudo`; beim Tippen siehst du nichts),
2. einem Namen für deinen Server (steht auf der Website und im Panel),
3. einem neuen Admin-Passwort fürs Panel (mindestens 12 Zeichen, nicht dein Ubuntu-Passwort),
4. einer Tailscale-Anmeldung: den angezeigten Link öffnen und anmelden. Steht da *Funnel is not enabled*, auch diesen Link öffnen und **Enable** klicken.

Am Ende zeigt er die Adressen von Website und Admin-Panel. Einmal mit `sudo reboot` neu starten, fertig.

> [!TIP]
> `install.sh` kannst du jederzeit nochmal ausführen. Passwörter, Daten und Einstellungen bleiben erhalten.

<details>
<summary><b>Optionale Extras</b></summary>

<br>

- **Minecraft von unterwegs** (ohne Ports zu öffnen): einen kostenlosen [playit.gg](https://playit.gg)-Agent erstellen, dann `bash ~/playit/set-secret.sh` ausführen und den geheimen Schlüssel einfügen.
- **Wallet** (Bitcoin + Litecoin, nur zum Ansehen): `python3 ~/wallet/new-wallet.py` direkt am Laptop ausführen. Es zeigt einmal 12 Wörter: auf Papier schreiben. Gespeichert werden nur die öffentlichen Adressen.
- **Kamera-Tab**: `touch ~/panel-agent/camera.on`, dann den Admin neu laden. Wieder aus mit `rm ~/panel-agent/camera.on`.

</details>

<br>

## Updates

Im Admin-Panel **Updates** öffnen und **Installieren** klicken.

1. Die neue Version wird von GitHub geladen und geprüft.
2. Jede Datei, die ersetzt wird, wird vorher gesichert.
3. Nur die Teile, die sich geändert haben, werden neu gestartet.
4. Antwortet das Panel danach nicht, wird alles **automatisch zurückgesetzt**.

Ein Update fasst nie an: deine `.env`-Dateien, das Admin-Passwort, hochgeladene Dateien, Bots, Musik, die Minecraft-Welt und deine eigenen Logos.

<details>
<summary><b>Update von Hand, und Server vom alten ZIP-Kit</b></summary>

<br>

Von Hand (`v1.0.0` steht für die gewünschte Version):

```bash
sudo bash /usr/local/lib/homeserver/update.sh v1.0.0
```

Das Log liegt unter `/var/lib/homeserver/update.log`.

Server, die mit dem alten ZIP-Kit eingerichtet wurden, wechseln einmal um und bekommen dann auch den Update-Knopf:

```bash
curl -fsSL https://raw.githubusercontent.com/h3nrx/homeserver/main/bootstrap.sh -o bootstrap.sh
bash bootstrap.sh
```

Das Skript liest Name, Logo und Adresse aus deinen bisherigen Dateien, zeigt sie dir zum Prüfen und installiert dann die neueste Version.

</details>

<br>

<div align="center">
<img src=".github/assets/system.jpg" alt="Systemübersicht" width="49%">
<img src=".github/assets/pdf.jpg" alt="PDF-Vorschau, Seite für Seite" width="49%">
</div>

<br>

## So funktioniert's

```mermaid
flowchart LR
  you([Browser / Handy]) -->|HTTPS| funnel[Tailscale Funnel]
  funnel --> nginx
  subgraph laptop [Dein Laptop · Ubuntu Server]
    nginx[nginx · Website + Dateien] --> panel[Admin-Panel · Node.js]
    panel --> media[Media-Dienst · Python]
    panel -->|nur feste Aktionen| agent[Panel-Agent · root]
    agent --> mc[Minecraft · Docker]
    agent --> bots[Discord-Bots]
    agent --> screen[Laptop-Bildschirm]
  end
```

- **Alle Container laufen schreibgeschützt**, ohne zusätzliche Linux-Rechte und mit `no-new-privileges`.
- Das Admin-Panel kann keine Shell-Befehle ausführen. Es fragt den kleinen **Panel-Agent**, der nur eine feste Liste von Aktionen kennt.
- **Login-Sperre** nach 3 falschen Passwörtern, Firewall, gehärtetes SSH und automatische Sicherheitsupdates.
- Dateien sind standardmäßig privat. Ein Teilen-Link entsteht nur, wenn du einen erstellst.

<details>
<summary><b>Ordnerstruktur</b></summary>

<br>

```
install.sh       Erstinstallation
update.sh        Updater (wird nach /usr/local/lib/homeserver kopiert)
bootstrap.sh     Umstieg für ältere Kit-Installationen
server/
  bio/           Website, Admin-Panel (Node), nginx, Media-Dienst (Python)
  panel-agent/   kleiner root-Helfer: systemd, Werte, Updates, Laptop-Bildschirm
  minecraft/     Paper-Server (Docker)
  playit/        optionaler Tunnel für Minecraft
  wallet/        Offline-Wallet-Generator (Seed nur auf Papier)
  systemd/       Dienste
```

Platzhalter wie `__BRAND__` oder `__HOME__` in `server/` werden bei der Installation und bei jedem Update aus `config.env` ausgefüllt.

</details>

<br>

## Eigene Einstellungen

Alles, was nur zu deinem Server gehört, steht in `/etc/homeserver/config.env`:

| Schlüssel | Bedeutung |
| --- | --- |
| `BRAND` | Name auf der Website und im Panel |
| `SLUG` | Kurzname ohne Sonderzeichen (für interne Namen) |
| `ICON` | Logo-Präfix: die Bilder heißen `<ICON>-logo-64.png`, `-192`, `-512`, `<ICON>-app-192.png`, `-512`, `<ICON>-apple-touch.png` |
| `PUBLIC_URL` | Öffentliche Adresse (setzt der Installer) |
| `MC_MEMORY` | Arbeitsspeicher für Minecraft, z. B. `4G` |
| `REPO` | Woher die Updates kommen |
| `TIMEZONE` | Zeitzone für Uhr und Datum, z. B. `Europe/Berlin` (wird bei der Installation von Ubuntu übernommen) |

**Eigenes Logo:** PNGs mit den Namen oben nach `~/bio/site/img/` legen und `ICON` ändern. Dann das Update einmal von Hand mit der aktuellen Version ausführen, damit die neuen Namen überall eingetragen werden. Updates überschreiben deine Logos nie.

**Einen anderen Schlüssel geändert** (z. B. `TIMEZONE`)? Genauso: das Update einmal von Hand mit der aktuellen Version ausführen.

<br>

<div align="center">
<img src=".github/assets/phone.jpg" alt="Das Admin-Panel am Handy" width="260">
<br>
<sub>Klappt auch am Handy und lässt sich als App installieren.</sub>
</div>

<br>

## Lizenz

[MIT](LICENSE). Benutzen, ändern, weitergeben: alles erlaubt.
