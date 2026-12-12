"""Offline checks for Image Studio and the optional Roblox helper. Run on Linux."""
import hashlib
import importlib.util
import io
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

SERVER = Path(__file__).resolve().parents[1] / "server"


def module(name, file):
    spec = importlib.util.spec_from_file_location(name, SERVER / file)
    obj = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(obj)
    return obj


studio = module("studio", "bio/studio/studio.py")
roblox = module("roblox", "panel-agent/roblox-panel.py")


class StudioTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        change = patch.object(studio, "ROOT", self.root)
        change.start()
        self.addCleanup(change.stop)
        studio.STOP.clear()
        studio.JOB.update(phase="idle", busy=False, events=[], progress=0)

    def test_repo_names(self):
        for value in ("demo/repo", "https://huggingface.co/demo/repo/blob/main/model.gguf"):
            self.assertEqual(studio.repo_name(value), "demo/repo")
        for value in ("../repo", "a/..", "https://example.com/a/b", "a/b?x=3"):
            with self.assertRaises(studio.Problem):
                studio.repo_name(value)

    def test_file_filter(self):
        files = [{"rfilename": name, "size": 20, "lfs": {"sha256": "a" * 64}}
                 for name in ("model.py", "a/b.gguf", "../file.gguf", "model.ckpt", "test.safetensors")]
        with patch.object(studio, "get_json", return_value={"sha": "a"*40, "siblings": files}):
            results = studio.catalog("demo/repo")
            self.assertEqual([x["file"] for x in results["files"]], ["a/b.gguf", "test.safetensors"])

    def test_install_delete(self):
        data = b"example weights"
        key = hashlib.sha256(data).hexdigest()
        info = dict(revision="a"*40, repo="demo/repo", files=[dict(file="test.gguf", size=len(data), digest=key)])
        request = dict(repo="demo/repo", file="test.gguf", revision="a"*40)

        def reply(*args, **kwargs):
            buf = io.BytesIO(data)
            buf.headers = {}
            return buf

        with patch.object(studio, "catalog", return_value=info), patch.object(studio.web, "urlopen", reply):
            with self.assertRaisesRegex(studio.Problem, "changed"):
                studio.install({**request, "revision": "b"*40})
            studio.install(request)
            self.assertEqual(studio.weights(key).read_bytes(), data)
            studio.action(dict(action="remove", id=key))
            info["files"][0]["digest"] = "0"*64
            with self.assertRaisesRegex(studio.Problem, "checksum"):
                studio.install(request)
            self.assertEqual(list(self.root.iterdir()), [])
            studio.STOP.set()
            with self.assertRaisesRegex(studio.Problem, "cancelled"):
                studio.install(request)
            self.assertEqual(list(self.root.iterdir()), [])

    def test_paths_and_busy(self):
        with self.assertRaises(studio.Problem):
            studio.action({"action": "erase", "id": "../image.png"})
        with self.assertRaises(studio.Problem):
            studio.weights("../bad")
        with self.assertRaises(studio.Problem):
            studio.generate({"parts": {"model": "x", "extra-flag": "x"}})
        studio.JOB["busy"] = True
        with self.assertRaisesRegex(studio.Problem, "busy"):
            studio.action({"action": "generate"})
        studio.action({"action": "cancel"})
        self.assertTrue(studio.STOP.is_set())


class ClientTests(unittest.TestCase):
    def test_invite_privacy(self):
        with patch.object(roblox, "read_state", side_effect=lambda name, default: default):
            client = roblox.Controller()
        client.begin_attempt(roblox.launch_uri("https://www.roblox.com/share?type=Server&code=example"))
        client.history = [client.attempt]
        view = next(client.history_view())
        self.assertTrue(view["rejoin"])
        self.assertNotIn("target", view)
        self.assertNotIn("example", str(view))
        with self.assertRaises(ValueError):
            roblox.launch_uri("https://example.com/games/123")

    def test_limits(self):
        limits = dict(cpu=10, ram=200, fps=30)
        self.assertEqual(roblox.safe_limits(limits), limits)
        for cpu in (True, -1, 101, "10%"):
            with self.assertRaises(ValueError):
                roblox.safe_limits(dict(limits, cpu=cpu))


if __name__ == "__main__":
    unittest.main()
