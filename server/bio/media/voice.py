"""Voice to Text: recordings become text while they are still running.

The browser sends 16 kHz mono PCM in small pieces. They are appended to
<files>/voice/<id>.pcm, and one worker cuts that file at pauses and runs each
piece through Parakeet TDT 0.6b v3 (NVIDIA, CC-BY-4.0, 25 languages, detects
the language by itself) with onnxruntime. When a recording is stopped only the
last few seconds are left to do. The audio is deleted as soon as the text is
finished; the text stays in <id>.json until somebody deletes it.
"""
import hashlib
import json
import os
import re
import secrets
import subprocess
import threading
import time
from pathlib import Path

RATE = 16000
MAX_SECONDS = 12 * 3600
MAX_ITEMS = 500
MAX_CHUNK = 900 * 1024
WINDOW = 24                    # longest piece the model gets at once, in seconds
IDLE = 300                     # unload the model after this many seconds without work
GONE = 180                     # no audio for this long: the browser is gone, finish what's there
KEEP_PCM = 24 * 3600           # … but it may come back until then
ID_RE = re.compile(r"^[A-Za-z0-9_-]{10}$")
SOURCE = "https://huggingface.co/istupakov/parakeet-tdt-0.6b-v3-onnx/resolve/8f23f0c03c8761650bdb5b40aaf3e40d2c15f1ce/"
MODEL_FILES = {
    "config.json": "666903c76b9798caf2c210afd4f6cd60b08a8dbf9800ec8d7a3bc0d2148ac466",
    "vocab.txt": "d58544679ea4bc6ac563d1f545eb7d474bd6cfa467f0a6e2c1dc1c7d37e3c35d",
    "nemo128.onnx": "a9fde1486ebfcc08f328d75ad4610c67835fea58c73ba57e3209a6f6cf019e9f",
    "decoder_joint-model.int8.onnx": "eea7483ee3d1a30375daedc8ed83e3960c91b098812127a0d99d1c8977667a70",
    "encoder-model.int8.onnx": "6139d2fa7e1b086097b277c7149725edbab89cc7c7ae64b23c741be4055aff09",
}
MODEL_BYTES = 671_000_000

DIR = Path()
MODEL_DIR = Path()
_fetch = None
_log = print
_items: dict[str, dict] = {}
_wake = threading.Condition(threading.RLock())     # guards _items and _want
_want = False                                      # somebody is recording: have the model ready
_model = None
_model_used = 0.0
_getting: Path | None = None                       # model file being downloaded right now
_turn = 0


def init(files: Path, models: Path, fetch, log) -> None:
    global DIR, MODEL_DIR, _fetch, _log
    DIR, MODEL_DIR, _fetch, _log = files / "voice", models / "parakeet-v3", fetch, log
    DIR.mkdir(parents=True, exist_ok=True)
    for f in DIR.glob("*.json"):
        try:
            it = json.loads(f.read_text(encoding="utf-8"))
            if ID_RE.match(it["id"]):
                _items[it["id"]] = it
        except (OSError, ValueError, KeyError, TypeError):
            continue
    for it in list(_items.values()):
        if _samples(it["id"]):
            it["samples"] = _samples(it["id"])
        if it["state"] == "reading":               # an upload that was cut off by a restart
            it.update(state="failed", error="That was interrupted. Please upload it again.")
            _save(it)
    for f in DIR.glob("*.pcm"):
        if f.stem not in _items:
            f.unlink(missing_ok=True)
    threading.Thread(target=_worker, daemon=True).start()


# ------------------------------- storage -------------------------------
def _pcm(vid: str) -> Path:
    return DIR / f"{vid}.pcm"


def _samples(vid: str) -> int:
    try:
        return _pcm(vid).stat().st_size // 2
    except OSError:
        return 0


def _save(it: dict) -> None:
    f = DIR / f"{it['id']}.json"
    tmp = f.with_suffix(".tmp")
    tmp.write_text(json.dumps(it, ensure_ascii=False), encoding="utf-8")
    tmp.replace(f)


def _get(vid: str) -> dict:
    it = _items.get(vid)
    if not it:
        raise LookupError("Recording not found.")
    return it


def _title(it: dict) -> str:
    if it.get("title"):
        return it["title"]
    t = re.sub(r"\s+", " ", it["text"][:90]).strip()
    return t if len(t) <= 60 else t[:60].rsplit(" ", 1)[0] + "…"


def _view(it: dict, full: bool) -> dict:
    total = it["samples"] or 1
    out = {k: it[k] for k in ("id", "state", "source", "created", "error")}
    out.update(title=_title(it), seconds=round(it["samples"] / RATE, 1), done=round(it["pos"] / RATE, 1),
               progress=round(min(1, it["pos"] / total), 3), words=len(it["text"].split()),
               retry=it["state"] == "failed" and _samples(it["id"]) > 0)
    if full:
        out["text"] = it["text"]
    else:
        out["preview"] = it["text"][:240]
    return out


def model_view() -> dict:
    if _model is not None:
        return {"state": "ready"}
    part = _getting
    if part is None:
        return {"state": "idle"}
    try:
        return {"state": "downloading", "progress": round(min(1, part.stat().st_size / MODEL_BYTES), 3)}
    except OSError:
        return {"state": "downloading", "progress": 0}


# --------------------------------- API ---------------------------------
def listing() -> dict:
    with _wake:
        items = sorted(_items.values(), key=lambda i: i["created"], reverse=True)
        return {"items": [_view(i, False) for i in items], "model": model_view()}


def read(vid: str) -> dict:
    with _wake:
        return {**_view(_get(vid), True), "model": model_view()}


def create(source: str = "mic", title: str = "", state: str = "rec") -> dict:
    global _want
    with _wake:
        if len(_items) >= MAX_ITEMS:
            raise ValueError(f"There are already {MAX_ITEMS} transcripts. Delete some first.")
        vid = secrets.token_urlsafe(8)[:10]
        it = {"id": vid, "state": state, "source": source, "title": title[:120], "created": int(time.time() * 1000),
              "samples": 0, "pos": 0, "quiet": 0.0, "text": "", "error": "", "tries": 0, "retry": 0, "heard": time.time()}
        _items[vid] = it
        _pcm(vid).touch()
        _save(it)
        _want = True
        _wake.notify_all()
        return _view(it, True)


def append(vid: str, at: int, data: bytes) -> dict:
    """Adds audio. `at` is the sample the piece starts with, so a piece that is
    sent twice after a network error doesn't end up in the recording twice."""
    if len(data) > MAX_CHUNK or len(data) % 2:
        raise ValueError("Bad audio piece.")
    with _wake:
        it = _get(vid)
        if it["source"] != "mic" or it.get("closed") or not _pcm(vid).exists():
            raise ValueError("This recording is already finished.")
        have = _samples(vid)
        if at < 0 or at > have:
            raise ValueError("A piece of the recording is missing.")
        data = data[(have - at) * 2:]
        if (have + len(data) // 2) > MAX_SECONDS * RATE:
            raise ValueError("That's the limit: 12 hours in one recording.")
        if data:
            with open(_pcm(vid), "ab") as f:
                f.write(data)
            it["samples"] = have + len(data) // 2
        it["heard"] = time.time()
        if it["state"] != "rec":                   # the browser was offline and is back
            it.update(state="rec", error="", tries=0)
        _wake.notify_all()
        return {**_view(it, True), "have": it["samples"], "model": model_view()}


def finish(vid: str) -> dict:
    with _wake:
        it = _get(vid)
        if it["state"] in ("rec", "failed") and _pcm(vid).exists():
            it.update(state="work", error="", tries=0, retry=0, closed=True)
            _save(it)
            _wake.notify_all()
        return {**_view(it, True), "model": model_view()}


def rename(vid: str, raw) -> dict:
    title = re.sub(r"[\x00-\x1f\x7f]", "", str(raw or "")).strip()[:120]
    if not title:
        raise ValueError("Give it a title.")
    with _wake:
        it = _get(vid)
        it["title"] = title
        _save(it)
        return _view(it, False)


def delete(vid: str) -> None:
    with _wake:
        _get(vid)
        del _items[vid]
        (DIR / f"{vid}.json").unlink(missing_ok=True)
        _pcm(vid).unlink(missing_ok=True)


def from_file(src: Path, name: str, done) -> dict:
    """Any audio or video file; done() is called when src isn't needed anymore."""
    v = create("file", name.rsplit(".", 1)[0], "reading")
    vid = v["id"]

    def run() -> None:
        err = ""
        try:
            r = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-i", str(src), "-vn", "-t", str(MAX_SECONDS),
                                "-ac", "1", "-ar", str(RATE), "-f", "s16le", str(_pcm(vid))], capture_output=True, timeout=3600)
            if r.returncode or not _samples(vid):
                err = "There's no sound in this file."
        except (OSError, subprocess.SubprocessError):
            err = "This file couldn't be read."
        finally:
            done()
        with _wake:
            it = _items.get(vid)
            if not it:                             # deleted meanwhile
                _pcm(vid).unlink(missing_ok=True)
                return
            if err:
                it.update(state="failed", error=err)
                _pcm(vid).unlink(missing_ok=True)
            else:
                it.update(state="work", samples=_samples(vid), closed=True)
            _save(it)
            _wake.notify_all()

    threading.Thread(target=run, daemon=True).start()
    return v


# -------------------------------- model --------------------------------
def _sha(p: Path) -> str:
    h = hashlib.sha256()
    with open(p, "rb") as f:
        while c := f.read(1 << 20):
            h.update(c)
    return h.hexdigest()


def _load():
    global _model, _model_used, _getting
    _model_used = time.time()
    if _model is not None:
        return _model
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    try:
        for name, want in MODEL_FILES.items():
            f = MODEL_DIR / name
            if f.exists():
                continue
            if _getting is None:
                _log("downloading speech model (first time only)")
            _getting = f.with_suffix(".part")
            _fetch(SOURCE + name, _getting, limit=900 * 1024 * 1024)
            if _sha(_getting) != want:
                _getting.unlink(missing_ok=True)
                raise RuntimeError("The speech model arrived damaged.")
            _getting.replace(f)
    finally:
        _getting = None
    import onnx_asr
    import onnxruntime as ort
    o = ort.SessionOptions()
    o.intra_op_num_threads = 2
    o.inter_op_num_threads = 1
    o.enable_cpu_mem_arena = False
    _model = onnx_asr.load_model("nemo-parakeet-tdt-0.6b-v3", str(MODEL_DIR), quantization="int8",
                                 sess_options=o, providers=["CPUExecutionProvider"])
    _model_used = time.time()
    _log("speech model loaded")
    return _model


def _unload() -> None:
    global _model
    _model = None
    import ctypes
    import gc
    gc.collect()
    try:
        ctypes.CDLL("libc.so.6").malloc_trim(0)
    except Exception:
        pass
    _log("speech model unloaded (idle)")


# ------------------------------- cutting -------------------------------
def cut(x, final: bool):
    """Where the next piece ends. x starts at the first sample that isn't text
    yet. Returns (end, silent, quiet at the start, quiet at the end) with the
    quiet parts in seconds, or None to wait for more audio."""
    import numpy as np
    step = RATE // 50                              # 20 ms
    n = len(x) // step
    secs = len(x) / RATE
    if n < 10:
        return (len(x), True, secs, secs) if final else None
    rms = np.sqrt((x[:n * step].reshape(n, step) ** 2).mean(axis=1) + 1e-12)
    quiet = rms < min(.02, max(.0025, float(np.percentile(rms, 90)) * .12))
    loud = np.flatnonzero(~quiet)

    def result(end_f: int):
        end = len(x) if end_f >= n else end_f * step
        l = loud[loud < end_f]
        if len(l) < 4:
            return end, True, end / RATE, end / RATE
        return end, False, l[0] / 50, max(0.0, (end_f - 1 - l[-1]) / 50)

    if secs >= WINDOW:                             # a lot is waiting: quietest spot in the second half
        a, b, w = WINDOW * 25, WINDOW * 50, 15
        s = np.convolve(rms[a:b], np.ones(w) / w, "valid")
        return result(a + int(s.argmin()) + w // 2)
    if final:
        return result(n)
    if len(loud) < 4:
        return result(n - 15) if secs > 3 else None
    # live: cut in the middle of the last real pause after at least 5 s
    i = n
    while i > 250:
        if not quiet[i - 1]:
            i -= 1
            continue
        j = i
        while j > 0 and quiet[j - 1]:
            j -= 1
        if i - j >= 25 and (i + j) // 2 >= 250:
            return result((i + j) // 2)
        i = j
    return None


def _join(text: str, new: str, pause: float) -> str:
    if not text:
        return new
    last = text.rsplit("\n\n", 1)[-1]
    para = pause >= 2 or (len(last) > 700 and text[-1:] in ".!?" and pause >= .6)
    return f"{text}\n\n{new}" if para else f"{text} {new}"


# -------------------------------- worker -------------------------------
def _next() -> dict | None:
    """The recording to work on next; live ones before files, in turns."""
    global _turn
    now = time.time()
    ready = [i for i in _items.values() if i["retry"] <= now and (
        i["state"] == "work" or (i["state"] == "rec" and i["samples"] - i["pos"] >= 3 * RATE and i["samples"] != i.get("seen")))]
    if not ready:
        return None
    best = [i for i in ready if i["source"] == "mic"] or ready
    _turn += 1
    return best[_turn % len(best)]


def _step(vid: str, pos: int, final: bool) -> bool:
    """Turns one piece into text. False: more audio is needed first."""
    import numpy as np
    with open(_pcm(vid), "rb") as f:
        f.seek(pos * 2)
        x = np.frombuffer(f.read((WINDOW + 2) * RATE * 2), dtype=np.int16).astype(np.float32) / 32768
    last = final and len(x) < WINDOW * RATE
    c = cut(x, last)
    if c is None:
        return False
    end, silent, lead, trail = c
    new = ""
    if not silent:
        piece = x[:end]
        if len(piece) < RATE:                      # very short words need some room around them
            piece = np.pad(piece, (RATE // 4, RATE - len(piece)))
        new = str(_load().recognize(piece, sample_rate=RATE)).strip()
    with _wake:
        it = _items.get(vid)
        if not it:
            return True
        if new:
            it["text"] = _join(it["text"], new, it["quiet"] + lead)
        it["quiet"] = trail if new else it["quiet"] + end / RATE
        it.update(pos=pos + end, tries=0, error="")
        _save(it)
    return True


def _tidy() -> None:
    now = time.time()
    for it in list(_items.values()):
        away = now - it["heard"]
        if it["state"] == "rec" and away > GONE:
            it.update(state="work", closed=False)
            _save(it)
        elif it["state"] in ("done", "failed") and away > KEEP_PCM:
            _pcm(it["id"]).unlink(missing_ok=True)


def _worker() -> None:
    global _want
    while True:
        with _wake:
            _tidy()
            it = _next()
            if it is None and not _want:
                if _model is not None and time.time() - _model_used > IDLE:
                    _unload()
                _wake.wait(5)
                continue
            job = it and (it["id"], it["pos"], it["state"] == "work", it["samples"])
        try:
            if _want:
                _want = False
                _load()
            if not job:
                continue
            vid, pos, final, have = job
            if final and pos >= have:
                with _wake:
                    it = _items.get(vid)
                    # more may have arrived, or the browser came back, in the meantime
                    if it and it["state"] == "work" and it["samples"] == have:
                        it["state"] = "done"
                        if it.get("closed"):
                            _pcm(vid).unlink(missing_ok=True)
                        _save(it)
                continue
            if not _step(vid, pos, final):
                with _wake:
                    if vid in _items:
                        _items[vid]["seen"] = have     # nothing to cut yet: wait for the next piece
        except Exception as e:
            _log("voice:", type(e).__name__, str(e)[:200])
            with _wake:
                it = job and _items.get(job[0])
                if it:
                    it["tries"] += 1
                    it["retry"] = time.time() + 10
                    if it["tries"] >= 5:
                        it.update(state="failed", error="The text couldn't be made. Try again in a moment.")
                        _save(it)
            time.sleep(1)
