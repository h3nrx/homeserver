#!/usr/bin/env python3
"""Optional Roblox controller, run as the homeserver user in a graphical session."""

import ctypes
import fcntl
import json
import socket
import sys
import os
import re
import secrets
import shutil
import signal
import socketserver
import subprocess
import tempfile
import threading
import time
from collections import deque
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlencode, urlsplit

APP = "org.vinegarhq.Sober"
BROWSER = "org.mozilla.firefox"
SOCKET = Path("/var/lib/panel/commands/roblox.sock")


def launch_uri(value):
    if not isinstance(value, str) or len(value) > 2048:
        raise ValueError("Paste a Roblox game or private server link.")
    url = urlsplit(value.strip())
    if url.scheme != "https" or url.netloc.lower() not in ("www.roblox.com", "roblox.com"):
        raise ValueError("Paste a Roblox game or private server link.")
    params = parse_qs(url.query, max_num_fields=40, keep_blank_values=True)
    if url.path.rstrip("/") in ("/share", "/share-links"):
        code = params.get("code", [""])[0]
        if params.get("type") == ["Server"] and len(params.get("code", [])) == 1 and re.fullmatch(r"[a-zA-Z0-9_-]{1,128}", code):
            return "https://www.roblox.com/share?" + urlencode({"code": code, "type": "Server"})
    else:
        game = re.fullmatch(r"/games/([1-9][0-9]{0,19})(?:/[^/]*)?/?", url.path)
        if game:
            args = {"placeId": game[1]}
            if "privateServerLinkCode" in params:
                codes = params["privateServerLinkCode"]
                if len(codes) != 1 or not re.fullmatch(r"[a-zA-Z0-9_-]{1,128}", codes[0]):
                    raise ValueError("Paste a Roblox game or private server link.")
                args["linkCode"] = codes[0]
            return "roblox://experiences/start?" + urlencode(args)
    raise ValueError("Paste a Roblox game or private server link.")


def resolved_firefox_invite(code, since):
    # Firefox stores the active tabs separately from cookies and browsing history.
    # Only use a fresh Roblox tab whose navigation contains this exact invitation.
    directory = Path.home() / ".var/app/org.mozilla.firefox/.mozilla/firefox"
    if not directory.is_dir():
        directory = Path.home() / ".var/app/org.mozilla.firefox/config/mozilla/firefox"
    paths = list(directory.glob("*/sessionstore-backups/recovery.jsonlz4"))
    if not paths:
        paths = list((Path.home() / ".var/app/org.mozilla.firefox").glob("**/sessionstore-backups/recovery.jsonlz4"))
    decompress = ctypes.CDLL("liblz4.so.1").LZ4_decompress_safe
    decompress.argtypes = [ctypes.c_char_p, ctypes.c_char_p, ctypes.c_int, ctypes.c_int]
    for path in paths:
        try:
            if path.stat().st_size > 16_000_000 or path.stat().st_mtime < since:
                continue
            raw = path.read_bytes()
            if not raw.startswith(b"mozLz40\0"):
                continue
            size = int.from_bytes(raw[8:12], "little")
            if not 0 < size < 64_000_000:
                continue
            buf = ctypes.create_string_buffer(size)
            if decompress(raw[12:], buf, len(raw)-12, size) != size:
                continue
            session = json.loads(buf.raw)
        except (OSError, ValueError):
            continue
        for win in session.get("windows", []):
            for tab in win.get("tabs", []):
                if tab.get("lastAccessed", 0) < int(since * 1000):
                    continue
                entries = tab.get("entries") or []
                index = tab.get("index", len(entries))
                if not 1 <= index <= len(entries):
                    continue
                try:
                    current = urlsplit(entries[index - 1].get("url", ""))
                    if current.scheme != "https" or current.netloc not in ("www.roblox.com", "roblox.com"):
                        continue
                    place = re.fullmatch(r"/(?:[a-z]{2}(?:-[a-zA-Z]{2})?/)?games/([1-9][0-9]{0,19})(?:/[^/]*)?/?", current.path)
                    keys = parse_qs(current.query, max_num_fields=40).get("privateServerLinkCode", [])
                    if not place or len(keys) != 1 or not re.fullmatch(r"[a-zA-Z0-9_-]{1,128}", keys[0]):
                        continue
                    for entry in entries[:index]:
                        for key in ("url", "originalURI"):
                            source = urlsplit(entry.get(key, ""))
                            if (source.scheme != "https" or source.netloc not in ("www.roblox.com", "roblox.com")
                                    or source.path.rstrip("/") not in ("/share", "/share-links")):
                                continue
                            params = parse_qs(source.query, max_num_fields=40)
                            if params.get("type") == ["Server"] and params.get("code") == [code]:
                                return "roblox://experiences/start?" + urlencode({"placeId": place[1], "linkCode": keys[0]})
                except (TypeError, ValueError):
                    continue
    return None



STATE_DIR = Path.home() / ".local/state/homeserver-roblox"
SCOPE_SETTINGS = Path.home() / ".config/systemd/user/app-flatpak-org.vinegarhq.Sober-.scope.d/60-homeserver-limits.conf"
DEFAULT_LIMITS = {"cpu": 0, "ram": 0, "fps": 0}
CPU_COUNT = len(os.sched_getaffinity(0)) if hasattr(os, "sched_getaffinity") else (os.cpu_count() or 1)
LIMITS_FILE = "limits-v2.json"


def save_text(path, text):
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    fd, temp = tempfile.mkstemp(prefix=".roblox-", dir=path.parent, text=True)
    try:
        if path.exists():
            os.fchmod(fd, path.stat().st_mode & 0o777)
        with os.fdopen(fd, "w", encoding="utf-8") as file:
            file.write(text)
        os.replace(temp, path)
    finally:
        Path(temp).unlink(missing_ok=True)


def read_state(name, fallback):
    try:
        return json.loads((STATE_DIR / name).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return fallback


def safe_limits(value):
    maximums = {"cpu": 100, "ram": 65536, "fps": 240}
    if not isinstance(value, dict) or set(value) != maximums.keys():
        raise ValueError("Invalid Roblox limits.")
    if any(type(value[key]) is not int or not 0 <= value[key] <= maximum for key, maximum in maximums.items()):
        raise ValueError("Invalid Roblox limits.")
    return value


def load_limits():
    saved = read_state(LIMITS_FILE, None)
    if saved is not None:
        return safe_limits(saved)
    legacy = read_state("limits.json", DEFAULT_LIMITS)
    if not isinstance(legacy, dict):
        return DEFAULT_LIMITS.copy()
    cpu, ram, fps = (legacy.get(key, 0) for key in ("cpu", "ram", "fps"))
    if any(type(value) is not int for value in (cpu, ram, fps)):
        return DEFAULT_LIMITS.copy()
    return safe_limits({"cpu": min(100, round(cpu / CPU_COUNT)), "ram": round(ram * 2**20 / 1_000_000), "fps": fps})


def update_scope_limits(limits):
    config = "[Scope]\n"
    if limits["cpu"]:
        config += f"CPUQuota={limits['cpu'] * CPU_COUNT}%\n"
    if limits["ram"]:
        config += f"MemoryMax={limits['ram'] * 1_000_000}\n"
    previous = SCOPE_SETTINGS.read_text() if SCOPE_SETTINGS.exists() else None
    if config == previous:
        return
    save_text(SCOPE_SETTINGS, config)
    try:
        subprocess.run(["systemctl", "--user", "daemon-reload"], stdout=subprocess.DEVNULL,
                       stderr=subprocess.DEVNULL, check=True, timeout=5)
    except (OSError, subprocess.SubprocessError):
        if previous is None:
            SCOPE_SETTINGS.unlink(missing_ok=True)
        else:
            save_text(SCOPE_SETTINGS, previous)
        raise ValueError("Unable to apply CPU and memory limits.")


def sober_cgroup():
    uid = os.getuid()
    base = Path(f"/sys/fs/cgroup/user.slice/user-{uid}.slice/user@{uid}.service")
    for folder in (base / "app.slice", base, base / "session.slice"):
        for path in folder.glob("app-flatpak-org.vinegarhq.Sober-*.scope"):
            try:
                if (path / "cgroup.procs").read_text().strip():
                    return path
            except OSError:
                continue
    return None


class Controller:
    def __init__(self):
        self.lock = threading.RLock()
        self.process = None
        self.state = "idle"
        self.started = 0.0
        self.browser_until = 0.0
        self.logs = deque(maxlen=80)
        try:
            self.limits = load_limits()
        except ValueError:
            self.limits = DEFAULT_LIMITS.copy()
        saved = read_state("joins.json", [])
        self.history = [entry for entry in saved[-40:] if isinstance(entry, dict)] if isinstance(saved, list) else []
        for entry in self.history:
            if not entry.get("id"):
                entry["id"] = secrets.token_hex(8)
        self.attempt = None
        self.sample = None
        self.cpu_pct = None
        self.fps_layer = False

    def begin_attempt(self, uri):
        parsed = urlsplit(uri)
        args = parse_qs(parsed.query)
        place = args.get("placeId", [None])[0]
        private = parsed.scheme == "https" or bool(args.get("linkCode"))
        target = uri
        if parsed.scheme != "https":
            target = f"https://www.roblox.com/games/{place}"
            if private:
                target += "?" + urlencode({"privateServerLinkCode": args["linkCode"][0]})
        self.attempt = {"id": secrets.token_hex(8), "at": int(time.time()), "place": place,
                        "private": private, "target": target}

    def join_again(self, entry_id):
        if not isinstance(entry_id, str) or not re.fullmatch(r"[a-f0-9]{16}", entry_id):
            raise ValueError("Join history entry not found.")
        with self.lock:
            for entry in self.history:
                if entry.get("id") != entry_id:
                    continue
                target = self.history_target(entry)
                if target:
                    return self.join(target)
                break
        raise ValueError("Paste the original invitation again to save it for rejoining.")

    def history_target(self, entry):
        if isinstance(entry.get("target"), str):
            return entry["target"]
        place = entry.get("place")
        if not entry.get("private") and isinstance(place, str) and re.fullmatch(r"[1-9][0-9]{0,19}", place):
            return f"https://www.roblox.com/games/{place}"
        return None

    def history_view(self):
        for entry in reversed(self.history):
            public = {key: entry.get(key) for key in ("id", "at", "place", "private", "result", "seconds")}
            yield {**public, "rejoin": bool(self.history_target(entry))}

    def save_history(self):
        save_text(STATE_DIR / "joins.json", json.dumps(self.history))
        (STATE_DIR / "joins.json").chmod(0o600)

    def settings(self, value):
        with self.lock:
            self.status()
            if self.process is not None or self.browser_until:
                raise ValueError("Stop the client before changing its limits.")
            updated = safe_limits(value)
            update_scope_limits(updated)
            save_text(STATE_DIR / LIMITS_FILE, json.dumps(updated))
            self.limits = updated
            return self.status()

    def clear_history(self):
        with self.lock:
            self.history = []
            self.save_history()
            return self.status()

    def metrics(self):
        path = sober_cgroup() if self.process is not None else None
        if not path:
            self.sample = self.cpu_pct = None
            return None
        try:
            counters = dict(line.split() for line in (path / "cpu.stat").read_text().splitlines())
            memory = int((path / "memory.current").read_text())
            max_mem = (path / "memory.max").read_text().strip()
            quota, period = (path / "cpu.max").read_text().split()
            cpu = int(counters["usage_usec"])
        except (OSError, ValueError, KeyError):
            return None
        now = time.monotonic()
        old = self.sample
        if old is None or old[0] != path or cpu < old[2]:
            self.sample = (path, now, cpu)
            self.cpu_pct = None
        elif now - old[1] >= 1:
            self.cpu_pct = round((cpu - old[2]) / ((now - old[1]) * 10_000 * CPU_COUNT), 1)
            self.sample = (path, now, cpu)
        if self.limits["fps"] and not self.fps_layer:
            try:
                pids = (path / "cgroup.procs").read_text().split()
            except OSError:
                pids = []
            for pid in pids:
                try:
                    if "libMangoHud" in Path(f"/proc/{pid}/maps").read_text():
                        self.fps_layer = True
                        break
                except OSError:
                    continue
        return {"cpu": self.cpu_pct, "ram": round(memory / 1_000_000), "fpsCap": self.limits["fps"] if self.fps_layer else None,
                "cpuMax": None if quota == "max" else round(int(quota) / int(period) * 100 / CPU_COUNT, 1),
                "ramMax": None if max_mem == "max" else round(int(max_mem) / 1_000_000)}

    def event(self, state, message):
        self.state = state
        self.logs.append({"time": int(time.time()), "message": message})
        if self.attempt and state in ("in_game", "unconfirmed", "error", "idle", "disconnected"):
            result = {"in_game": "joined", "idle": "stopped"}.get(state, state)
            entry = {**self.attempt, "result": result, "seconds": max(0, int(time.time()) - self.attempt["at"])}
            self.history = self.history[-39:] + [entry]
            self.attempt = None
            try:
                self.save_history()
            except OSError:
                self.logs.append({"time": int(time.time()), "message": "Join history could not be saved."})

    def status(self):
        with self.lock:
            if self.state == "joining" and self.browser_until and time.monotonic() > self.browser_until:
                self.browser_until = 0.0
                self.event("unconfirmed", "Roblox did not hand off the invite. Check Firefox in the remote desktop.")
            if self.state == "joining" and not self.browser_until and time.monotonic() - self.started > 60:
                self.event("unconfirmed", "Join was not confirmed. Check the client for a login prompt or game error.")
            return {"enabled": True, "running": self.process is not None or bool(self.browser_until), "state": self.state, "logs": list(self.logs),
                    "limits": self.limits, "metrics": self.metrics(), "history": list(self.history_view())}

    def join(self, url):
        uri = launch_uri(url)
        with self.lock:
            if self.process is not None or self.browser_until:
                raise ValueError("Stop the current client first.")
            apps = subprocess.run(["flatpak", "ps", "--columns=application"], capture_output=True, text=True, timeout=5, check=True)
            if APP in apps.stdout.splitlines():
                raise ValueError("Close the existing Sober window first.")
            update_scope_limits(self.limits)
            self.logs.clear()
            self.begin_attempt(uri)
            if uri.startswith("https://"):
                since = time.time() - 0.1
                subprocess.Popen(
                    ["flatpak", "run", BROWSER, "--new-tab", uri], stdin=subprocess.DEVNULL,
                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True,
                )
                deadline = self.browser_until = time.monotonic() + 120
                code = parse_qs(urlsplit(uri).query)["code"][0]
                self.event("joining", "Opening the private server invite on Roblox in Firefox…")
                threading.Thread(target=self.wait_for_invite, args=(code, since, deadline), daemon=True).start()
                return self.status()
            return self.start_client(uri)

    def wait_for_invite(self, code, since, deadline):
        while time.monotonic() < deadline:
            with self.lock:
                if self.browser_until != deadline:
                    return
            try:
                uri = resolved_firefox_invite(code, since)
            except (OSError, RuntimeError):
                uri = None
            if uri:
                with self.lock:
                    if self.browser_until == deadline:
                        try:
                            self.logs.append({"time": int(time.time()), "message": "Roblox resolved the private server invite."})
                            self.start_client(uri)
                        except OSError:
                            self.browser_until = 0.0
                            self.event("error", "The Roblox client could not be started or reached.")
                return
            time.sleep(2)

    def start_client(self, uri):
        if self.attempt and not self.attempt["place"]:
            self.attempt["place"] = parse_qs(urlsplit(uri).query).get("placeId", [None])[0]
        fps = self.limits["fps"]
        renderer = ["--env=MANGOHUD=1", f"--env=MANGOHUD_CONFIG=fps_limit={fps},no_display"] if fps else []
        proc = subprocess.Popen(
            ["flatpak", "run", *renderer, "--command=sober", APP, "--", uri],
            stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            start_new_session=True,
        )
        self.started = time.monotonic()
        self.process = proc
        self.fps_layer = False
        self.browser_until = 0.0
        self.event("joining", "Starting Roblox client…")
        threading.Thread(target=self.watch, args=(proc,), daemon=True).start()
        return self.status()

    def browser_launch(self, uri):
        with self.lock:
            if not self.browser_until or time.monotonic() > self.browser_until:
                raise ValueError("The private server request has expired.")
            if not isinstance(uri, str) or len(uri) > 16000 or re.search(r"[\x00-\x20\x7f]", uri):
                raise ValueError("Roblox sent an invalid launch link.")
            if uri.startswith("roblox-player:1+"):
                fields = dict(piece.split(":", 1) for piece in uri.split("+")[1:] if ":" in piece)
                target = urlsplit(unquote(fields.get("placelauncherurl", "")))
                if (fields.get("launchmode") != "play" or target.scheme != "https"
                        or target.netloc.lower() != "assetgame.roblox.com"
                        or target.path.lower() != "/game/placelauncher.ashx"
                        or parse_qs(target.query).get("request") != ["RequestPrivateGame"]):
                    raise ValueError("Roblox sent an unsupported private server launch link.")
            else:
                target = urlsplit(uri)
                q = parse_qs(target.query)
                if (target.scheme != "roblox" or target.netloc != "experiences" or target.path != "/start"
                        or not (q.get("linkCode") or q.get("accessCode"))):
                    return self.status()
            return self.start_client(uri)

    def watch(self, proc):
        with proc.stdout:
            for raw in proc.stdout:
                line = raw.decode("utf-8", "replace")
                with self.lock:
                    if self.process is not proc or self.state == "stopping":
                        continue
                    # Only emit diagnostic events. Client output can contain
                    # private links, session details and player identifiers.
                    event = re.search(r"\[(?:D?FLog)::([^\]]+)\]\s+(.*)", line)
                    if not event:
                        continue
                    topic, message = event.groups()
                    if topic == "Network" and message.startswith("Replicator created:"):
                        self.event("in_game", "Joined the game server.")
                    elif topic == "Network" and message.startswith("Client has been disconnected"):
                        self.event("disconnected", "Disconnected from the game server.")
                    elif topic == "GameJoinLoadTime" and self.state in ("unconfirmed", "disconnected"):
                        self.started = time.monotonic()
                        self.event("joining", "Connecting to Roblox…")
        code = proc.wait()
        with self.lock:
            if self.process is proc:
                self.process = None
                if self.state == "stopping":
                    self.event("idle", "Client stopped.")
                elif code:
                    self.event("error", "The Roblox client exited with an error.")
                else:
                    self.event("idle", "The Roblox client closed.")

    def stop(self):
        with self.lock:
            if self.browser_until:
                self.browser_until = 0.0
                self.event("idle", "Private server request canceled.")
            proc = self.process
            if proc is None or self.state == "stopping":
                return self.status()
            self.event("stopping", "Stopping Roblox client…")
            threading.Thread(target=self.terminate, args=(proc,), daemon=True).start()
            return self.status()

    def terminate(self, proc):
        for sig in (signal.SIGTERM, signal.SIGKILL):
            try:
                os.killpg(proc.pid, sig)
            except ProcessLookupError:
                return
            try:
                proc.wait(timeout=4)
                return
            except subprocess.TimeoutExpired:
                continue


class Request(socketserver.StreamRequestHandler):
    def handle(self):
        self.connection.settimeout(4)
        try:
            request = json.loads(self.rfile.readline(20000))
            action = request.get("action")
            controller = self.server.controller
            if action == "status":
                reply = controller.status()
            elif action == "join":
                reply = controller.join(request.get("url"))
            elif action == "browser_launch":
                reply = controller.browser_launch(request.get("uri"))
            elif action == "settings":
                reply = controller.settings(request.get("limits"))
            elif action == "join_again":
                reply = controller.join_again(request.get("id"))
            elif action == "clear_history":
                reply = controller.clear_history()
            elif action == "stop":
                reply = controller.stop()
            else:
                reply = {"error": "Unknown action."}
        except ValueError as exc:
            reply = {"error": str(exc) if type(exc) is ValueError else "Invalid request."}
        except (OSError, AttributeError, subprocess.SubprocessError):
            reply = {"error": "The Roblox client could not be started or reached."}
        try:
            self.wfile.write(json.dumps(reply).encode() + b"\n")
        except OSError:
            pass


def main():
    if os.getuid() == 0:
        raise SystemExit("Run this as the homeserver user.")
    if not (os.environ.get("WAYLAND_DISPLAY") or os.environ.get("DISPLAY")):
        raise SystemExit("Start this from the graphical session where Sober is signed in.")
    if not shutil.which("flatpak") or subprocess.run(["flatpak", "info", APP], stdout=subprocess.DEVNULL).returncode:
        raise SystemExit("Install Sober and sign in first.")
    os.umask(0o077)
    with SOCKET.with_suffix(".lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise SystemExit("The Roblox panel is already active.")
        SOCKET.unlink(missing_ok=True)
        controller = Controller()
        try:
            with socketserver.ThreadingUnixStreamServer(str(SOCKET), Request) as server:
                server.controller = controller
                def interrupt(*_):
                    raise KeyboardInterrupt

                signal.signal(signal.SIGTERM, interrupt)
                print("Roblox panel active. Press Ctrl+C to stop.")
                server.serve_forever()
        except KeyboardInterrupt:
            pass
        finally:
            controller.stop()
            proc = controller.process
            if proc:
                try:
                    proc.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    pass
            SOCKET.unlink(missing_ok=True)


def forward_browser_launch(uri):
    with socket.socket(socket.AF_UNIX) as client:
        client.settimeout(8)
        client.connect(str(SOCKET))
        client.sendall(json.dumps({"action": "browser_launch", "uri": uri}).encode() + b"\n")
        with client.makefile("rb") as stream:
            reply = json.load(stream)
    if reply.get("error"):
        raise SystemExit("Roblox launch request was rejected.")


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--browser-launch":
        forward_browser_launch(sys.argv[2])
    else:
        main()
