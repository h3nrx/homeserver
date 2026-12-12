"""CPU image studio. No public listener, no model code and no persistent request logs."""
import io
import hashlib
import hmac
import json
import os
import re
import secrets
import shutil
import signal
import subprocess
import tempfile
import threading
import time
import urllib.parse as url
import urllib.request as web
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path('/data/store')
TOKEN = os.environ.get('MEDIA_TOKEN', '')
ENGINE = 'https://github.com/leejet/stable-diffusion.cpp/releases/download/master-1236-da52b0f/sd-master-da52b0f-bin-Linux-Ubuntu-24.04-x86_64.zip'
SHA = '01e5920016621c87a19948663b0c3519b3a0dc462062c2b91c044063b85c13f7'
BIN = ROOT / ('engine-' + SHA)
HF = 'https://huggingface.co'
ROLES = ['model', 'diffusion-model', 'vae', 'clip_l', 'clip_g', 't5xxl', 'llm', 'tokenizer']
LOCK = threading.RLock()
STOP = threading.Event()
JOB = dict(busy=False, phase='idle', progress=0, events=[])
LIMIT = 8 * 1024**3


class Problem(Exception):
    pass


def check(ok, message='invalid'):
    if not ok:
        raise Problem(message)


def event(phase, progress=0):
    with LOCK:
        if phase != JOB['phase'] or (phase == 'sampling' and int(progress) != JOB['progress']):
            JOB['events'] = (JOB['events'] + [[int(time.time()), phase, int(progress)]])[-40:]
        JOB.update(phase=phase, progress=min(100, int(progress)))


def abort():
    check(not STOP.is_set(), 'cancelled')


def get_json(path):
    with web.urlopen(HF + '/api/models' + path, timeout=18) as res:
        return json.loads(res.read(12_000_000))


def repo_name(value):
    name = value.strip().removeprefix(HF + '/').rstrip('/')
    match = re.fullmatch(r'([\w.-]+/[\w.-]+)(?:/(?:tree|blob|resolve)/.+)?', name, re.ASCII)
    check(match and not any(s in ('.', '..') for s in match[1].split('/')), 'repo')
    return match[1]


def base_repos(data):
    card = data.get('cardData') or {}
    refs = card.get('base_model') or []
    refs = refs if isinstance(refs, list) else [refs]
    refs = refs + [tag.split(':')[-1] for tag in data.get('tags', []) if tag.startswith('base_model:')]
    names = []
    for ref in refs:
        if not isinstance(ref, str):
            continue
        if ref in ('runwayml/stable-diffusion-v1-5', 'sd-v1-5'):
            ref = 'stable-diffusion-v1-5/stable-diffusion-v1-5'
        try:
            name = repo_name(ref)
        except Problem:
            continue
        if name not in names:
            names.append(name)
    return names[:8]


def classify(repo, file, data=None):
    data = data or {}
    name = file.lower()
    tags = data.get('tags', [])
    if Path(name).name == 'tokenizer.json':
        return 'tokenizer'
    if (re.search(r'(^|[/_.-])lora([/_.-]|$)', name) or 'adapter_model' in name
            or 'pytorch_lora' in name or name.startswith('loras/')):
        return 'lora'
    if name.startswith('vae/') or 'flux2-vae' in name:
        return 'vae'
    if name.startswith(('text_encoder/', 'text_encoder_2/', 'text_encoders/')):
        return 'encoder'
    if name.startswith(('unet/', 'transformer/', 'diffusion_models/')):
        return 'diffusion'
    if name.startswith(('safety_checker/', 'image_encoder/')) or re.search(r'-\d{5}-of-\d{5}', name):
        return 'other'
    if ((data.get('cardData') or {}).get('base_model_relation') == 'adapter'
            or ('lora' in tags and not any(t.startswith('base_model:quantized:') for t in tags))
            or any(t.startswith('base_model:adapter:') for t in tags)
            or re.search(r'(^|[/_.-])lora([/_.-]|$)', repo.lower())):
        return 'lora'
    if repo.lower().endswith('/moss-image-sft-gguf'):
        return 'diffusion'
    if 'qwen3.5-9b' in repo.lower():
        return 'encoder'
    return 'model'


def local(key):
    check(isinstance(key, str) and re.fullmatch('[a-f0-9]{64}', key), 'missing')
    path = ROOT / (key + '.json')
    check(path.is_file(), 'missing')
    info = json.loads(path.read_text())
    info.setdefault('kind', classify(info['repo'], info['file']))
    return info


def annotate(item, path):
    """Read bounded Safetensors metadata, never execute repository code."""
    if path.suffix != '.safetensors':
        return
    try:
        with path.open('rb') as fp:
            size = int.from_bytes(fp.read(8), 'little')
            if not 0 < size <= 4 * 1024**2:
                return
            header = json.loads(fp.read(size))
        meta = header.get('__metadata__') or {}
        if any('lora_' in k.lower() or '.lora.' in k.lower() for k in header):
            item['kind'] = 'lora'
        if item['kind'] != 'lora' or item.get('bases'):
            return
        known = {
            'sd_v1-5': 'stable-diffusion-v1-5/stable-diffusion-v1-5',
            'sdxl_base_v1-0': 'stabilityai/stable-diffusion-xl-base-1.0',
            'sdxl_base_v1.0': 'stabilityai/stable-diffusion-xl-base-1.0',
        }
        for field in ('modelspec.base_model', 'ss_base_model_version'):
            hint = meta.get(field, '')
            # Local headers may contain private paths. Only translate known public names.
            if isinstance(hint, str) and hint.lower() in known:
                item['bases'] = [known[hint.lower()]]
                break
    except (ValueError, TypeError, AttributeError, RecursionError):
        return


def inspect_local(key):
    info = local(key)
    remote = catalog(info['repo'])
    match = next((f for f in remote['files'] if f['digest'] == key), None)
    check(match, 'changed')
    with LOCK:
        check(not JOB['busy'], 'busy')
        info = local(key)
        info.update(kind=match['kind'], bases=match['bases'])
        annotate(info, weights(key))
        tmp = ROOT / 'inspect.part'
        tmp.write_text(json.dumps(info))
        tmp.replace(ROOT / (key + '.json'))
    return info


def attach_adapter(data, folder, args):
    prompt = data['prompt']
    check(not re.search(r'<\s*lora\s*:', prompt + data['negative'], re.I), 'tag')
    adapter = data.get('lora')
    if not adapter:
        return prompt
    key = adapter['id']
    strength = adapter['strength']
    check(type(strength) in (float, int) and 0.01 <= strength <= 2)
    item = local(key)
    check(item['kind'] in ('lora', 'model'), 'invalid')
    check(key not in data['parts'].values(), 'adapter')
    path = weights(key)
    directory = folder / 'adapters'
    directory.mkdir()
    (directory / ('active' + path.suffix)).symlink_to(path)
    args.extend(['--lora-model-dir', str(directory), '--lora-apply-mode', 'forward'])
    return prompt + f' <lora:active:{strength:.3f}>'


def bundle(data):
    requests = data['requests']
    check(isinstance(requests, list) and 1 <= len(requests) <= 4)
    for i, request in enumerate(requests):
        abort()
        with LOCK:
            JOB.update(part=i + 1, total=len(requests))
        try:
            install(request)
        except Problem as ex:
            if str(ex) != 'exists':
                raise


def catalog(value):
    repo = repo_name(value)
    data = get_json('/' + repo + '?blobs=true')
    check(not data.get('gated') and not data.get('private'), 'restricted')
    rev = data['sha']
    check(re.fullmatch('[a-f0-9]{40}', rev))
    files = []
    for item in data['siblings']:
        file = item['rfilename']
        digest = (item.get('lfs') or {}).get('sha256', '')
        if ((file.lower().endswith(('.safetensors', '.gguf')) or Path(file).name == 'tokenizer.json') and len(file) <= 300
                and all(part not in ('', '.', '..') for part in file.split('/'))
                and re.fullmatch('[a-f0-9]{64}', digest)):
            kind = classify(repo, file, data)
            files.append(dict(file=file, size=item['size'], digest=digest, kind=kind,
                              bases=base_repos(data) if kind == 'lora' else []))
    return dict(repo=repo, revision=rev, files=files[:2000])


def transfer(src, dest, digest, maximum, phase):
    abort()
    event(phase)
    check(shutil.disk_usage(dest.parent).free > maximum + 1024**3, 'space')
    sha = hashlib.sha256()
    size = 0
    with web.urlopen(src, timeout=45) as res, dest.open('wb') as out:
        total = int(res.headers.get('Content-Length', 0)) or maximum
        while chunk := res.read(1024**2):
            abort()
            size += len(chunk)
            check(size <= maximum, 'size')
            out.write(chunk)
            sha.update(chunk)
            event(phase, size * 100 / total)
    check(sha.hexdigest() == digest, 'checksum')


def install(data):
    event('checking')
    info = catalog(data['repo'])
    item = next((f for f in info['files'] if f['file'] == data['file']), None)
    check(item and data['revision'] == info['revision'], 'changed')
    check(0 < item['size'] <= LIMIT, 'size')
    key = item['digest']
    check(not (ROOT / (key + '.json')).exists(), 'exists')
    suffix = '.tok' if item['file'].endswith('.json') else Path(item['file']).suffix.lower()
    dest = ROOT / (key + suffix)
    src = HF + '/' + info['repo'] + '/resolve/' + info['revision'] + '/' + url.quote(item['file'])
    tmp = ROOT / 'weights.part'
    try:
        transfer(src, tmp, key, item['size'], 'installing')
        abort()
        tmp.replace(dest)
        annotate(item, dest)
        tmp.write_text(json.dumps(dict(id=key, repo=info['repo'], revision=info['revision'], **item)))
        tmp.replace(ROOT / (key + '.json'))
    finally:
        tmp.unlink(missing_ok=True)
        if not (ROOT / (key + '.json')).exists():
            dest.unlink(missing_ok=True)


def engine():
    check(os.uname().machine == 'x86_64', 'arch')
    if not (BIN / 'sd-cli').is_file():
        with tempfile.TemporaryDirectory(dir=ROOT) as d:
            package = Path(d) / 'engine.zip'
            transfer(ENGINE, package, SHA, 256 * 1024**2, 'engine')
            with zipfile.ZipFile(package) as archive:
                archive.extractall(Path(d) / 'bin')
            (Path(d) / 'bin/sd-cli').chmod(0o755)
            (Path(d) / 'bin').rename(BIN)
    return str(BIN / 'sd-cli')


def weights(key):
    check(isinstance(key, str) and re.fullmatch('[a-f0-9]{64}', key), 'missing')
    for ext in ('.gguf', '.safetensors', '.tok'):
        path = ROOT / (key + ext)
        if path.is_file():
            return path
    raise Problem('missing')


def number(data, field, lo, hi):
    val = data.get(field)
    check(type(val) is int and lo <= val <= hi)
    return val


def generate(data):
    parts = data['parts']
    check(isinstance(parts, dict) and set(parts) <= set(ROLES))
    check(('model' in parts) != ('diffusion-model' in parts), 'missing')
    check(0 < len(data['prompt'].strip()) <= 1500 and len(data['negative']) <= 1500)
    args = []
    for role, key in parts.items():
        kind = local(key)['kind']
        check(kind not in ('lora', 'other'), 'adapter')
        check((role == 'tokenizer') == (kind == 'tokenizer'))
        args.extend(['--' + role, str(weights(key))])
    for k in ('width', 'height'):
        check(number(data, k, 256, 1024) % 64 == 0)
    number(data, 'steps', 1, 60)
    seed = number(data, 'seed', -1, 2147483647)
    if seed == -1:
        seed = secrets.randbelow(2147483647)
    cfg = float(data['cfg'])
    check(0 <= cfg <= 25 and data['sampler'] in ('euler', 'euler_a', 'dpm++2m'))
    check(shutil.disk_usage(ROOT).free > 128 * 1024**2, 'space')
    exe = engine()
    abort()
    event('loading')
    with tempfile.TemporaryDirectory(dir=ROOT) as folder:
        wd = Path(folder)
        if 'tokenizer' in parts:
            (wd / 'tokenizer.json').symlink_to(weights(parts['tokenizer']))
            args[args.index('--tokenizer') + 1] = 'tokenizer.json'
        (wd / 'prompt').write_text(attach_adapter(data, wd, args))
        (wd / 'negative').write_text(data['negative'])
        cmd = [exe, *args, '--threads', '2', '--mmap', '--vae-tiling',
               '--prompt-file', 'prompt', '--negative-prompt-file', 'negative',
               '--width', str(data['width']), '--height', str(data['height']),
               '--steps', str(data['steps']), '--cfg-scale', str(cfg),
               '--sampling-method', data['sampler'], '--seed', str(seed), '-o', 'out.png']
        with subprocess.Popen(cmd, cwd=wd, env={'LD_LIBRARY_PATH': str(BIN), 'OMP_NUM_THREADS': '2'},
                              stdout=subprocess.PIPE, stderr=subprocess.STDOUT, start_new_session=True) as proc:
            deadline = time.monotonic() + 7200

            def guard():
                while proc.poll() is None:
                    if STOP.wait(.3) or time.monotonic() >= deadline:
                        proc.kill()
                        return

            threading.Thread(target=guard, daemon=True).start()
            applied = False
            # Forward only known phases and counters, never raw model output or prompts.
            for line in io.TextIOWrapper(proc.stdout, errors='replace'):
                counts = re.search(r'\((\d+)\s*/\s*\d+\) LoRA tensors have been applied', line)
                if counts and int(counts[1]) > 0:
                    applied = True
                    event('adapted')
                    continue
                m = re.search(r'(?<!\d)(\d{1,3})\s*/\s*(\d{1,3})\s*[-|]', line)
                if m and int(m[2]) == data['steps']:
                    event('sampling', int(m[1]) * 100 / data['steps'])
                    if int(m[1]) == data['steps']:
                        event('decoding')
                elif 'sampling using' in line.lower() or 'generating image:' in line.lower():
                    event('sampling')
                elif 'decoding latent' in line.lower() or 'decoding image' in line.lower():
                    event('decoding')
            code = proc.wait()
        abort()
        check(time.monotonic() < deadline, 'timeout')
        check(code != -signal.SIGKILL, 'memory')
        out = wd / 'out.png'
        check(code == 0 and out.is_file() and out.stat().st_size < 12_000_000, 'incompatible')
        check(not data.get('lora') or applied, 'notApplied')
        with out.open('rb') as f:
            check(f.read(8) == b'\x89PNG\r\n\x1a\n', 'incompatible')
        with LOCK:
            abort()
            out.replace(ROOT / (str(time.time_ns()) + '-' + str(seed) + '.png'))
            for old in pictures()[24:]:
                old.unlink()


def pictures():
    return sorted(ROOT.glob('*.png'), reverse=True)


def run(data):
    try:
        {'install': install, 'bundle': bundle, 'generate': generate}[data['action']](data)
        event('done', 100)
    except Problem as ex:
        event(str(ex))
    except (web.URLError, TimeoutError):
        event('cancelled' if STOP.is_set() else 'network')
    except Exception:
        event('failed')
    finally:
        with LOCK:
            JOB.update(busy=False)


def action(data):
    kind = data['action']
    if kind == 'search':
        q = data['query'].strip()
        check(1 <= len(q) <= 100)
        items = get_json('?' + url.urlencode(dict(search=q, limit=30, sort='downloads')))
        return dict(results=[i['id'] for i in items if not i.get('gated') and not i.get('private')])
    if kind == 'inspect':
        return inspect_local(data['id'])
    if kind == 'files':
        return catalog(data['repo'])
    with LOCK:
        if kind == 'cancel':
            if JOB['busy']:
                STOP.set()
                event('stopping')
            return {}
        check(not JOB['busy'], 'busy')
        if kind == 'remove':
            file = weights(data['id'])
            file.unlink()
            file.with_suffix('.json').unlink(missing_ok=True)
        elif kind == 'erase':
            check(re.fullmatch(r'\d+-\d+\.png', data['id']))
            (ROOT / data['id']).unlink(missing_ok=True)
        else:
            check(kind in ('install', 'bundle', 'generate'))
            STOP.clear()
            JOB.update(busy=True, events=[], phase='', part=0, total=0, started=int(time.time()))
            event('starting')
            threading.Thread(target=run, args=(data,), daemon=True).start()
        return {}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, body, code=200, mime='application/json'):
        self.send_response(code)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def serve(self):
        if not TOKEN or not hmac.compare_digest(self.headers.get('X-Media-Token', ''), TOKEN):
            return self.reply(b'{}', 403)
        try:
            if self.command == 'POST' and self.path == '/':
                size = int(self.headers['Content-Length'])
                check(0 < size <= 16384)
                result = action(json.loads(self.rfile.read(size)))
            elif re.fullmatch(r'/\d+-\d+\.png', self.path):
                return self.reply((ROOT / self.path[1:]).read_bytes(), mime='image/png')
            else:
                with LOCK:
                    result = dict(job=JOB.copy(), images=[p.name for p in pictures()],
                                  models=[local(p.stem) for p in sorted(ROOT.glob('*.json')) if len(p.stem) == 64],
                                  free=shutil.disk_usage(ROOT).free)
            self.reply(json.dumps(result).encode())
        except Problem as e:
            self.reply(json.dumps(dict(error=str(e))).encode(), 400)
        except (web.URLError, TimeoutError):
            self.reply(b'{"error":"network"}', 400)
        except Exception:
            self.reply(b'{"error":"invalid"}', 400)

    do_GET = do_POST = serve


if __name__ == '__main__':
    os.umask(0o077)
    (ROOT / 'weights.part').unlink(missing_ok=True)
    for path in ROOT.glob('tmp*'):
        if path.is_dir():
            shutil.rmtree(path)
    ThreadingHTTPServer(('0.0.0.0', 8012), Handler).serve_forever()
