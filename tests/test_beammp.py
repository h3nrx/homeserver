"""python -m unittest tests/test_beammp.py"""
import importlib.util
import json
import socket
import threading
import unittest
from pathlib import Path
from unittest import mock

spec = importlib.util.spec_from_file_location("agent", Path(__file__).parents[1] / "server/panel-agent/agent.py")
agent = importlib.util.module_from_spec(spec)
spec.loader.exec_module(agent)


class BeamInfo(unittest.TestCase):
    def ask(self, *parts):
        """Run beam_info() against a server that sends these parts after the "I"."""
        with socket.create_server(("127.0.0.1", 0)) as srv:
            def serve():
                conn, _ = srv.accept()
                with conn:
                    self.assertEqual(conn.recv(1), b"I")
                    for part in parts:
                        conn.sendall(part)
            t = threading.Thread(target=serve)
            t.start()
            with mock.patch.object(agent, "BEAM_PORT", srv.getsockname()[1]):
                out = agent.beam_info()
            t.join()
        return out

    def test_answers(self):
        data = json.dumps({"players": "1", "playerslist": "Älice;"}, ensure_ascii=False).encode()
        packet = len(data).to_bytes(4, "little") + data
        self.assertEqual(self.ask(packet)["playerslist"], "Älice;")
        self.assertEqual(self.ask(packet[:2], packet[2:9], packet[9:])["players"], "1")
        self.assertIsNone(self.ask(b"\0\0\0\0"))          # before the first heartbeat
        self.assertIsNone(self.ask(packet[:-3]))           # cut off
        self.assertIsNone(self.ask())

    def test_offline(self):
        with socket.create_server(("127.0.0.1", 0)) as srv:
            port = srv.getsockname()[1]
        with mock.patch.object(agent, "BEAM_PORT", port):
            self.assertIsNone(agent.beam_info())

    def test_command_is_one_line(self):
        with mock.patch.object(agent.subprocess, "run", return_value=mock.Mock(returncode=0)) as run:
            agent.beam_command({"command": "say hällo"})
            self.assertEqual(run.call_args.kwargs["input"], "say hällo\n")
            for bad in ("", "  ", "say a\nexit", "x" * 501, None):
                with self.assertRaises(ValueError):
                    agent.beam_command({"command": bad})
            self.assertEqual(run.call_count, 1)


if __name__ == "__main__":
    unittest.main()
