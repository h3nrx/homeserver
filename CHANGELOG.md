# Changelog

Every version of Homeserver, newest first.

## 1.10.1 - Litecoin links open Blockchair · 27 Dec 2026

In the **Wallet**, the Litecoin address and transactions now open on Blockchair instead of litecoinspace. The balance is still read from litecoinspace.

<details><summary>Deutsch</summary>

Im **Wallet** öffnen sich die Litecoin-Adresse und die Transaktionen jetzt bei Blockchair statt bei litecoinspace. Das Guthaben wird weiterhin von litecoinspace gelesen.

</details>

## 1.10.0 - Clean and minimal · 27 Dec 2026

- **Calmer look on every page:** big numbers, thin lines and plain icons. Color only shows the state of something or marks an area.
- **The menu folds:** Game Servers, Discord, Files and Tools open with the arrow next to them. A dot still shows when a game server is running.
- **New overview:** one card per game server with its state, the players and Start or Stop. Your services are below.
- **More in German:** hints in text fields and a few leftover English texts are translated.
- **Fixed on phones:** the link field in the downloader and the icons in upload areas are no longer squashed.

<details><summary>Deutsch</summary>

- **Ruhigerer Look auf jeder Seite:** große Zahlen, dünne Linien und schlichte Symbole. Farbe zeigt nur noch einen Zustand oder kennzeichnet einen Bereich.
- **Das Menü lässt sich zuklappen:** Spielserver, Discord, Dateien und Tools öffnest du mit dem Pfeil daneben. Ein Punkt zeigt trotzdem, wenn ein Spielserver läuft.
- **Neue Übersicht:** eine Karte pro Spielserver mit Zustand, Spielern und Starten oder Stoppen. Darunter stehen deine Dienste.
- **Mehr auf Deutsch:** Hinweise in Textfeldern und einige übrig gebliebene englische Texte sind übersetzt.
- **Am Handy behoben:** Das Link-Feld im Downloader und die Symbole in den Upload-Feldern sind nicht mehr zusammengequetscht.

</details>

## 1.9.0 - A tidy dashboard · 26 Dec 2026

- **New layout:** a menu with names on the left, one calm page next to it. On a phone, the menu opens at the top left.
- **New overview:** CPU, memory and disk at a glance. Start and stop Minecraft and BeamMP right there.
- **Fewer things in the way:** Radio, Training, Grade calculator and Wallet moved to **More**. Choose what is always in the menu under **Settings → Design**.
- **You stay signed in** when the panel restarts, for example after an update. You sign in once more after this update. A sign-in still ends after 12 hours or when you change your password or passkey.
- Background pictures and the old tile home page are gone.

<details><summary>Deutsch</summary>

- **Neuer Aufbau:** links ein Menü mit Namen, daneben eine ruhige Seite. Am Handy öffnest du das Menü oben links.
- **Neue Übersicht:** CPU, Arbeitsspeicher und Festplatte auf einen Blick. Minecraft und BeamMP startest und stoppst du direkt dort.
- **Weniger im Weg:** Radio, Training, Notenrechner und Wallet liegen jetzt unter **Mehr**. Was immer im Menü steht, wählst du unter **Einstellungen → Design**.
- **Du bleibst angemeldet**, wenn das Panel neu startet, zum Beispiel nach einem Update. Nach diesem Update meldest du dich noch einmal an. Eine Anmeldung endet weiterhin nach 12 Stunden oder wenn du Passwort oder Passkey änderst.
- Die Hintergrundbilder und die alte Kachel-Startseite sind weg.

</details>

## 1.8.1 - BeamMP lets players in · 26 Dec 2026

Players can join the **BeamMP server** now. In 1.8.0 it closed every connection right away. After the update, restart the BeamMP server once in the panel.

<details><summary>Deutsch</summary>

Spieler können dem **BeamMP-Server** jetzt beitreten. In 1.8.0 hat er jede Verbindung sofort getrennt. Starte den BeamMP-Server nach dem Update einmal im Panel neu.

</details>

## 1.8.0 - Game Servers & BeamMP · 26 Dec 2026

The new **Game Servers** panel holds all game servers in one place: Minecraft moved there, and a **BeamMP server** for BeamNG.drive is new. Start and stop it, see who is playing, kick players, use the console, upload mods and change the map, name and player limit. It needs a free BeamMP key, see the [guide](https://github.com/h3nrx/homeserver/blob/main/docs/guide.md#beammp-server).

<details><summary>Deutsch</summary>

Das neue Panel **Spielserver** sammelt alle Spielserver an einem Ort: Minecraft ist dorthin umgezogen, und ein **BeamMP-Server** für BeamNG.drive ist neu. Du kannst ihn starten und stoppen, sehen, wer spielt, Spieler kicken, die Konsole benutzen, Mods hochladen und Map, Namen und Spielerzahl ändern. Er braucht einen kostenlosen BeamMP-Schlüssel, siehe [Anleitung](https://github.com/h3nrx/homeserver/blob/main/docs/guide.de.md#beammp-server).

</details>

## 1.7.2 - Clarping runs on its own · 25 Dec 2026

The sessions in the **Clarping** design now send their prompts and answer questions by themselves, so nobody has to type. They also use tokens much faster. On the laptop only Ctrl+X still does something: it brings the previous design back.

<details><summary>Deutsch</summary>

Die Sessions im Design **Clarping** schicken ihre Prompts jetzt selbst ab und beantworten Rückfragen allein, niemand muss tippen. Außerdem verbrauchen sie viel schneller Tokens. Am Laptop reagiert nur noch Strg+X: Es holt das vorherige Design zurück.

</details>

## 1.7.1 - Clarping looks real · 25 Dec 2026

The sessions in the **Clarping** design now behave like real ones. They ask before some commands, suggest the next prompt and show tips, and only the pane you use has a cursor. Every start looks different. The green bar at the bottom is gone.

<details><summary>Deutsch</summary>

Die Sessions im Design **Clarping** verhalten sich jetzt wie echte. Sie fragen vor manchen Befehlen nach, schlagen den nächsten Prompt vor und zeigen Tipps. Nur das Feld, das du benutzt, hat einen Cursor. Jeder Start sieht anders aus. Der grüne Balken unten ist weg.

</details>

## 1.7.0 - Clarping · 25 Dec 2026

The laptop screen has a third design: **Clarping**. It shows four Claude Code sessions side by side, as if in tmux. They are made up and only there for videos: nothing is sent to Claude and no command is run. Pick it under **System** or type `/clarping` on the laptop. Ctrl+X brings the previous design back.

<details><summary>Deutsch</summary>

Der Laptop-Bildschirm hat ein drittes Design: **Clarping**. Es zeigt vier Claude-Code-Sessions nebeneinander, wie in tmux. Sie sind erfunden und nur für Videos gedacht: Es wird nichts an Claude geschickt und kein Befehl ausgeführt. Du wählst es unter **System** oder tippst am Laptop `/clarping`. Strg+X holt das vorherige Design zurück.

</details>

## 1.6.0 - Admin security · 17 Dec 2026

Change the admin password under **Security** and optionally require a passkey alongside it. Save the single-use recovery code before pairing. Password changes from the panel or the terminal revoke existing sessions without restarting the server. Existing passwords remain valid after the update.

<details><summary>Deutsch</summary>

Unter **Sicherheit** kannst du das Admin-Passwort ändern und optional einen Passkey als zweiten Faktor einrichten. Sichere vorher den einmaligen Wiederherstellungscode. Passwortänderungen im Panel und im Terminal melden alle Geräte ohne Neustart ab. Das Update selbst behält dein bisheriges Passwort bei.

</details>

## 1.5.1 - Twilight throughout the dashboard · 16 Dec 2026

Twilight now covers sign-in and every admin page. Opening a service keeps its background and folds the launcher into a compact switcher. Nested tools keep their parent service selected. The Design tab still offers automatic backgrounds, a fixed picture and the classic layout.

<details><summary>Deutsch</summary>

Twilight gilt jetzt für die Anmeldung und alle Admin-Seiten. Beim Öffnen eines Dienstes bleibt der Hintergrund erhalten und die Dienstleiste wird kompakter. Auch im Bildstudio bleibt zum Beispiel „Tools“ markiert. Im Design-Tab kannst du weiterhin zwischen automatischen Hintergründen, einem festen Bild und der klassischen Ansicht wählen.

</details>

## 1.5.0 - Twilight · 14 Dec 2026

Twilight adds a horizontal launcher to the admin home screen. Choose a service with the arrow keys, mouse or touch. Under Design, switch between automatic backgrounds, a fixed image and the original tile layout.

<details><summary>Deutsch</summary>

Mit Twilight wählst du auf der Admin-Startseite deine Dienste per Pfeiltasten, Maus oder Touch aus. Unter Design kannst du zwischen wechselnden Hintergründen, einem festen Bild und der bisherigen Kachelansicht wählen.

</details>

## 1.4.1 - Image Studio sampling defaults · 13 Dec 2026

Image Studio now starts standard checkpoints such as LazyMix at 20 steps and CFG 7. Switching models resets the sampler and settings. SD Turbo and MOSS keep their own presets. The active values appear next to Advanced. A warning offers to restore the LazyMix defaults if steps or guidance are very low.

Reload the panel after updating. Existing images are unchanged.

<details><summary>Deutsch</summary>

Das Bildstudio startet Standardmodelle wie LazyMix mit 20 Schritten und CFG 7. Beim Modellwechsel werden Sampler und Werte neu gesetzt. SD Turbo und MOSS behalten ihre eigenen Vorgaben. Die aktiven Werte stehen neben Erweitert. Bei sehr wenigen Schritten oder sehr niedrigem CFG kannst du die LazyMix-Vorgaben direkt wiederherstellen.

Lade das Panel nach dem Update neu. Vorhandene Bilder bleiben unverändert.

</details>

## 1.4.0 - Simpler Image Studio · 13 Dec 2026

- **Create** keeps the prompt, model, format and preview together. Switch to **Models** to search Hugging Face or manage local files without losing your prompt.
- Choose square, portrait or landscape in one click. Exact dimensions, sampling and model components live under **Advanced**. LoRA controls appear when an adapter is installed.
- Start with SD Turbo directly from the empty studio. Confirm the file and size before installation. Recent images sit under the preview and live logs open on demand.

<details><summary>Deutsch</summary>

- Unter **Erstellen** findest du Bildbeschreibung, Modell, Format und Vorschau. Unter **Modelle** kannst du Hugging Face durchsuchen und Dateien verwalten. Deine Bildbeschreibung bleibt beim Wechsel erhalten.
- Quadrat, Hochformat und Querformat wählst du mit einem Klick. Genaue Maße, Sampler und Modellkomponenten findest du unter **Erweitert**. Die LoRA-Auswahl erscheint, sobald ein Adapter installiert ist.
- Im leeren Studio kannst du direkt mit SD Turbo starten. Vor der Installation bestätigst du Datei und Größe. Die letzten Bilder findest du unter der Vorschau. Das Live-Log kannst du bei Bedarf aufklappen.

</details>

## 1.3.0 - LoRA support in Image Studio · 12 Dec 2026

- Install GGUF or Safetensors LoRAs separately from your base model. Select one adapter and adjust its strength before generating.
- Image Studio looks up declared base models on Hugging Face. Open a suggestion to choose and install a checkpoint. Use **Identify** for older files. Missing or ambiguous metadata may require manual selection.
- For supported MOSS Image SFT adapters, review the base, text encoder, VAE and tokenizer together before installing. The package approaches the 8 GiB worker limit before processing overhead. Generation may exceed it.

Update via **Admin → Updates**. Your saved images and model files stay in place.

<details><summary>Deutsch</summary>

- Installiere GGUF- oder Safetensors-LoRAs separat vom Basismodell. Wähle eine LoRA und stelle ihre Stärke vor der Bilderzeugung ein.
- Das Bildstudio liest die angegebenen Basismodelle auf Hugging Face aus. Öffne einen Vorschlag, um die passende Datei auszuwählen und zu installieren. Für ältere Dateien gibt es **Erkennen**. Bei fehlenden oder mehrdeutigen Angaben kann eine manuelle Auswahl nötig sein.
- Bei unterstützten MOSS-Image-SFT-LoRAs kannst du Basis, Text-Encoder, VAE und Tokenizer gemeinsam prüfen und installieren. Die Dateien allein liegen nahe am 8-GiB-Limit des Bilddienstes. Bei der Berechnung kann der Speicher ausgehen.

Installiere das Update über **Admin → Updates**. Gespeicherte Bilder und Modelldateien bleiben erhalten.

</details>

## 1.2.0 - Image Studio & optional Roblox client · 12 Dec 2026

**Image Studio** lives in Useful Tools. Find public Hugging Face repositories, install verified GGUF or Safetensors files and generate PNGs on your own x86-64 CPU. The model guide covers full checkpoints, separate components and an SD Turbo example. Follow live progress, cancel a job and browse the last 24 images.

- The update builds a separate Docker service with a two-core CPU quota and an 8 GiB memory limit. No model is included. The CPU engine is fetched on first use.
- Check the model license and architecture before installing. Not every Hugging Face model works. Public, ungated repositories only.

**Roblox Client** stays hidden unless enabled. Run `bash ~/panel-agent/roblox.sh enable` as your normal server user and follow the [first sign-in guide](https://github.com/h3nrx/homeserver/blob/v1.2.0/README.md#optional-roblox-client). The optional setup installs a private desktop and Sober. Join games and private servers, check status, set CPU, RAM and FPS limits, and rejoin from local history. Private invitation targets are stored locally until cleared or rotated out.

Install in **Admin → Updates** and sign in again.

<details><summary>Deutsch</summary>

Das **Bildstudio** findest du unter Nützliche Tools. Suche öffentliche Hugging-Face-Repositories, installiere geprüfte GGUF- oder Safetensors-Dateien und erzeuge PNGs auf deiner x86-64-CPU. Die Anleitung erklärt Komplettmodelle, getrennte Komponenten und den Einstieg mit SD Turbo. Verfolge den Fortschritt live, brich Aufträge ab und öffne die letzten 24 Bilder.

- Das Update baut einen separaten Docker-Dienst mit einem Limit von zwei CPU-Kernen und 8 GiB RAM. Es enthält keine Modelle. Die CPU-Software wird beim ersten Einsatz geladen.
- Prüfe Lizenz und Architektur vor der Installation. Nicht jedes Modell auf Hugging Face ist kompatibel. Es funktionieren nur öffentliche Repositories ohne Zugangsbeschränkung.

Der **Roblox-Client** bleibt bis zur Aktivierung verborgen. Führe `bash ~/panel-agent/roblox.sh enable` als normaler Serverbenutzer aus und folge der [Anleitung zur ersten Anmeldung](https://github.com/h3nrx/homeserver/blob/v1.2.0/README.de.md#optionaler-roblox-client). Die optionale Einrichtung installiert einen privaten Desktop und Sober. Du kannst Spielen und Privatservern beitreten, den Status prüfen, CPU, RAM und FPS begrenzen und über den Verlauf erneut beitreten. Private Einladungsziele bleiben lokal gespeichert, bis sie gelöscht oder durch neuere Einträge verdrängt werden.

Über **Admin → Updates** installieren und erneut anmelden.

</details>

## 1.1.0 - Voice to Text · 10 Dec 2026

Two new things and a few fixes: a page for the small tools, and speech to text that runs on your own server.

**Voice to Text (new)**
- Record up to 12 hours. The text appears while you speak, so only the last few seconds are left when you stop.
- Stop, pause, copy the text, rename it or save it as a .txt file.
- Drop voice messages, audio or video files instead; ffmpeg takes the sound out.
- The speech model runs on the server (Parakeet TDT 0.6b v3, 25 languages, picks the language by itself). The first recording downloads it once (about 640 MB); while it transcribes it needs roughly 1.2 GB of memory.
- The audio is deleted as soon as the text is done. Only the text stays, until you delete it.
- Ctrl K finds your transcripts too.

**Useful Tools (new)**
- New tile on the start page and a page of its own: Voice to Text, File Converter, File Downloader, Background Remover and Image Upscaler now live there.
- File Tools keeps File Host, Clips and Pastebin. Tile order and hidden tiles work as before.

**Discord bots**
- Rename and delete bots right from the grid or from the bot's page.
- If a name is already taken when creating a bot, it gets a free id instead of failing.

**Fixed**
- Your own bot names are no longer translated into German.
- The first line of a paste shows up correctly in the list again.

**Update**
Run **Updates → Install** as usual. The first recording downloads the speech model once; after that it stays on the server. Your files, bots, pastes and settings stay as they are.

<details><summary>Deutsch</summary>

Zwei neue Sachen und ein paar Korrekturen: eine Seite für die kleinen Werkzeuge und Sprache zu Text, das auf deinem eigenen Server läuft.

**Sprache zu Text (neu)**
- Nimm bis zu 12 Stunden auf. Der Text erscheint schon während du sprichst, beim Stoppen bleiben nur die letzten Sekunden.
- Stoppen, pausieren, Text kopieren, umbenennen oder als .txt speichern.
- Zieh stattdessen Sprachnachrichten, Audio- oder Videodateien hinein; ffmpeg holt den Ton heraus.
- Das Sprachmodell läuft auf dem Server (Parakeet TDT 0.6b v3, 25 Sprachen, erkennt die Sprache selbst). Die erste Aufnahme lädt es einmal herunter (etwa 640 MB); beim Umwandeln braucht es rund 1,2 GB Arbeitsspeicher.
- Der Ton wird gelöscht, sobald der Text fertig ist. Nur der Text bleibt, bis du ihn löschst.
- Strg K findet deine Transkripte auch.

**Nützliche Tools (neu)**
- Neue Kachel auf der Startseite und eine eigene Seite: Sprache zu Text, Datei-Konverter, Downloader, Hintergrund-Entferner und Bild-Upscaler sind jetzt dort.
- Bei den Datei-Tools bleiben File Host, Clips und Pastebin. Reihenfolge und ausgeblendete Kacheln funktionieren wie vorher.

**Discord-Bots**
- Bots direkt aus der Übersicht oder auf der Bot-Seite umbenennen und löschen.
- Ist ein Name beim Anlegen schon vergeben, bekommt der Bot automatisch eine freie ID, statt dass es fehlschlägt.

**Behoben**
- Eigene Bot-Namen werden nicht mehr ins Deutsche übersetzt.
- Die erste Zeile eines Pastes erscheint in der Liste wieder richtig.

**Update**
Im Admin **Updates → Installieren** wie immer. Die erste Aufnahme lädt das Sprachmodell einmal; danach bleibt es auf dem Server. Dateien, Bots, Pastes und Einstellungen bleiben, wie sie sind.

</details>

## 1.0.1 - New icon · 5 Dec 2026

A new default logo in the h3 look: a silver house on black. It shows as the tab icon, the app icon on the phone and on the start page. A logo you uploaded yourself stays.

<details><summary>Deutsch</summary>

Ein neues Standard-Logo im h3-Look: ein silbernes Haus auf Schwarz. Es erscheint als Tab-Icon, als App-Icon am Handy und auf der Startseite. Ein selbst hochgeladenes Logo bleibt.

</details>

## 1.0.0 - First release · 5 Dec 2026

Homeserver turns an old laptop into your own server: a website, an admin panel, Minecraft, Discord bots and a file host, reachable from anywhere through Tailscale Funnel, set up with one command and kept current with one click.

**What's inside**

**System**
- Live CPU, memory, disk, network and temperature
- Ubuntu updates, restart and shut down with one click
- Status screen on the laptop's own display, with a few fixed commands
- Join a Wi-Fi network or switch to LAN only, right at the laptop (`/wlan`)
- Login lockout after 3 wrong passwords, with the blocked addresses listed

**Minecraft (Paper)**
- Start, stop, live console, players, whitelist
- Plugin shop with Modrinth and CurseForge, with updates for installed plugins
- Play from outside your home through playit.gg (optional)

**Discord**
- Upload Python bots, edit their files, start them and read their logs
- Compress videos to fit Discord's upload limit

**File Host**
- Folders, drag & drop, ZIP download of whole folders, a storage limit you choose
- Every file is private until you create a share link
- Previews for pictures, videos, text and documents; PDFs and Office files page by page
- Uploads straight from iPhone and iPad with a shortcut

**Tools**
- Clips, Pastebin, Music Radio
- File Converter, Downloader, Background Remover, Image Upscaler
- Training log, Grade calculator, watch-only Wallet

**Everywhere**
- Search everything with Ctrl K
- Installable as an app, works on the phone
- English and German, several designs

**Install**
On a fresh Ubuntu Server, one command sets everything up: see [Install](https://github.com/h3nrx/homeserver#install). After that, updates are one click under **Admin → Updates**.

<details><summary>Deutsch</summary>

Homeserver macht aus einem alten Laptop deinen eigenen Server: Website, Admin-Panel, Minecraft, Discord-Bots und ein File Host, über Tailscale Funnel überall erreichbar, mit einem Befehl eingerichtet und mit einem Klick aktuell gehalten.

**Was drin ist**

**System**
- CPU, Arbeitsspeicher, Speicher, Netzwerk und Temperatur live
- Ubuntu-Updates, Neustart und Ausschalten per Klick
- Statusanzeige auf dem Laptop-Bildschirm, mit ein paar festen Befehlen
- WLAN verbinden oder auf nur LAN umschalten, direkt am Laptop (`/wlan`)
- Login-Sperre nach 3 falschen Passwörtern, gesperrte Adressen auf einen Blick

**Minecraft (Paper)**
- Starten, Stoppen, Live-Konsole, Spieler, Whitelist
- Plugin-Shop mit Modrinth und CurseForge, mit Updates für installierte Plugins
- Spielen von unterwegs über playit.gg (optional)

**Discord**
- Python-Bots hochladen, Dateien bearbeiten, starten, Logs lesen
- Videos auf Discords Upload-Grenze komprimieren

**File Host**
- Ordner, Drag & Drop, ganze Ordner als ZIP, Speichergrenze nach Wahl
- Jede Datei ist privat, bis du einen Teilen-Link erstellst
- Vorschau für Bilder, Videos, Text und Dokumente; PDFs und Office-Dateien Seite für Seite
- Hochladen direkt vom iPhone und iPad per Kurzbefehl

**Tools**
- Clips, Pastebin, Musik-Radio
- Datei-Konverter, Downloader, Hintergrund-Entferner, Bild-Upscaler
- Trainings-Log, Notenrechner, Wallet nur zum Ansehen

**Überall**
- Alles durchsuchen mit Strg K
- Als App installierbar, klappt auch am Handy
- Deutsch und Englisch, mehrere Designs

**Installieren**
Auf einem frischen Ubuntu Server richtet ein Befehl alles ein: siehe [Installieren](https://github.com/h3nrx/homeserver/blob/main/README.de.md#installieren). Danach sind Updates ein Klick unter **Admin → Updates**.

</details>
