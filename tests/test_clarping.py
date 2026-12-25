"""The made-up sessions on the laptop screen: layout, running on their own and the patched console font."""
import gzip
import struct
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "server" / "panel-agent"))
sys.dont_write_bytecode = True
import clarping as c  # noqa: E402

CHARS = [chr(i) for i in range(32, 288)] + [chr(0x400 + i) for i in range(256)]


def psf1():
    table = b"".join(struct.pack("<HH", ord(x), 0xFFFF) for x in CHARS)
    return b"\x36\x04\x03\x10" + bytes(512 * 16) + table


def psf2(w, h):
    size = (w + 7) // 8 * h
    table = b"".join(x.encode() + b"\xff" for x in CHARS)
    return struct.pack("<4s7I", b"\x72\xb5\x4a\x86", 0, 32, 1, 512, size, h, w) + bytes(512 * size) + table


class Clarping(unittest.TestCase):
    def test_sessions_always_fit(self):
        for n in range(len(c.SCRIPTS)):
            s = c.Session(n)
            for w, h in ((79, 22), (42, 11), (120, 50)):
                for _ in range(120):
                    s.advance(2.3)
                    f = s.frame(w, h)
                    self.assertEqual(len(f), h)
                    self.assertTrue(all(c.width(r) <= w for r in f))

    def test_wall_fills_the_screen(self):
        wall = c.Wall()
        for w, h in ((170, 48), (160, 45), (85, 24)):
            wall.advance(5)
            f = wall.frame(w, h)
            self.assertEqual(len(f), h)
            self.assertTrue(all(c.width(r) == w for r in f))

    def test_runs_without_anybody(self):
        for n in range(len(c.SCRIPTS)):
            s, prompts, asked, last = c.Session(n), 0, 0, None
            for _ in range(6000):                       # ten minutes
                s.advance(0.1)
                b = [x for x in s.blocks if isinstance(x, c.User)]
                prompts += b[-1] is not last
                last = b[-1]
                asked = asked + 1 if s.ask else 0
                self.assertLess(asked, 120)             # a question is answered on its own
            self.assertGreater(prompts, 4)

    def test_question(self):
        s = c.Session(2)
        while not s.ask:
            s.advance(0.1)
        self.assertIn("Do you want to proceed?", "".join(t[0] for r in s.frame(79, 26) for t in r))

    def test_neighbours_differ(self):
        for first, n in ((0, 6), (6, 6), (12, 4)):
            plans = [[t[0] for t in c.Session(first + i).plan] for i in range(n)]
            for k in (2, 3):
                self.assertEqual(len({c.Session(first + i).small[(first + i + 2 * (k - 2)) % 6][0] for i in range(n)}), n)
            self.assertTrue(all(plans))

    def test_only_the_pane_in_use_has_a_cursor(self):
        wall = c.Wall()
        wall.advance(1)
        for i, p in enumerate(wall.panes):
            if not p.ask:
                self.assertEqual(any(t[3] == "cursor" for r in p.frame(79, 26) for t in r), i == 0)

    def test_font(self):
        with tempfile.TemporaryDirectory() as d:
            for data, size in ((psf1(), (8, 16)), (psf2(12, 24), (12, 24)), (gzip.compress(psf2(10, 20)), (10, 20))):
                src, out = Path(d) / "a.psf", Path(d) / "b.psf"
                src.write_bytes(data)
                self.assertEqual(c.make_font(src, out), size)
                w, h, glyphs, chars = c.read_psf(out.read_bytes())
                self.assertEqual((w, h, len(glyphs)), (*size, 512))
                for ch in "❯⎿✢✳✶✻✽◼◻✔⏵⏸▛▜▝▘▐▌█":
                    self.assertIn(ch, chars)
                    self.assertTrue(any(glyphs[chars.index(ch)]), ch)
                self.assertEqual(chars[:95], CHARS[:95])       # the letters stay


if __name__ == "__main__":
    unittest.main()
