"""Test the home-front monitor with a stub push service, a fake clock and scratch files."""

from datetime import datetime
import fcntl
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import itertools
import json
import os
from pathlib import Path
import runpy
import socket
import subprocess
import sys
import tempfile
import threading
import time
import unittest


HERE = Path(__file__).resolve().parent
MONITOR = runpy.run_path(str(HERE / "home-front-monitor"))
CLI = MONITOR["CLI"]
Monitor, ssh_banner = MONITOR["Monitor"], MONITOR["ssh_banner"]
CONTENDED_COMMAND = runpy.run_path(str(HERE / "test_front.py"))["CONTENDED_COMMAND"]
STATE = MONITOR["STATE"].lstrip("/")
START = 1_800_000_000  # wall clock of the first run
BOX, TEST = 20101, 20199
PASSWD = (
    "root:x:0:0:root:/root:/bin/bash\n"
    "tunnel-box:x:901:900:home-front listen 20001 20101:/nonexistent:/usr/sbin/nologin\n"
    "tunnel-test:x:902:900:home-front listen 20099 20199:/nonexistent:/usr/sbin/nologin\n"
    "jump-mac:x:903:900:home-front open 20101:/nonexistent:/usr/sbin/nologin\n"
)
SHADOW = "".join(f"{name}:!:19000:0:99999:7:::\n" for name in ("tunnel-box", "tunnel-test", "jump-mac"))
MACHINES = "tunnel-box listen 20001,20101\ntunnel-test listen 20099,20199\njump-mac open 20101\n"
ROUTES = ("abcdefghijklmnop tunnel-box 20001 flat on\n"
          "qrstuvwxyz234567 tunnel-test 20099 probe off\n")
CONFIG = "[push]\nto = owner_1\n\n[names]\ntunnel-box = Home box\ntunnel-test = Home box (rehearsal)\n"
ANSWER = b'{"sent": 1, "failed": 0, "dry_run": false}'
OK_REPLY = b"HTTP/1.1 200 OK\r\nContent-Length: %d\r\n\r\n%s" % (len(ANSWER), ANSWER)


class PushService(ThreadingHTTPServer):
    """The push service's /send: records each request and answers as `mode` says."""

    def __init__(self):
        super().__init__(("127.0.0.1", 0), Handler)
        self.mode = "ok"
        self.requests = []
        threading.Thread(target=self.serve_forever, daemon=True).start()

    @property
    def url(self):
        return f"http://127.0.0.1:{self.server_address[1]}/send"


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        mode = self.server.mode
        if mode == "busy":
            # As the push service's full worker slots answer (docs/PUSH.md): before the request is read.
            self.close_connection = True
            self.send_response(503)
            self.send_header("Retry-After", "1")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        payload = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        self.server.requests.append(payload)
        if mode == "lost":
            self.close_connection = True  # The request arrived; the reply never does.
            return
        status, answer = {
            "ok": (200, {"sent": 1, "failed": 0, "dry_run": False}),
            "no-device": (200, {"sent": 0, "failed": 0, "dry_run": False}),
            "dry-run": (200, {"sent": 1, "failed": 0, "dry_run": True}),
            "error": (500, {"error": "internal"}),
            "unavailable": (503, {"error": "unavailable"}),  # No Retry-After: it may have been processed.
        }[mode]
        body = json.dumps(answer).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass


class Crash(BaseException):
    """The monitor process dies: nothing after this point runs."""


class MonitorTests(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory(prefix="home front monitor-"))).resolve()
        for directory in ("run", "var/lib/home-front"):
            (self.root / directory).mkdir(mode=0o700, parents=True)
        for name, contents in (("etc/passwd", PASSWD), ("etc/shadow", SHADOW), ("etc/group", "hometunnel:x:900:\n"),
                               ("etc/home-front/machines", MACHINES), ("etc/home-front/routes", ROUTES),
                               ("etc/home-front/monitor.conf", CONFIG), (STATE, '{"accounts": {}}\n')):
            self.write(name, contents)  # The monitor has been running: a missing state file is the safe reading.
        self.server = CLI["Server"](self.root, "unused-runner")
        self.push = PushService()
        self.addCleanup(self.push.server_close)
        self.addCleanup(self.push.shutdown)
        self.now = START
        self.uptime = 10_000.0
        self.starts = {"ares-empire.service": 0.0, "haproxy.service": 0.0}
        self.up = {BOX: True, TEST: True}
        self.logs = []
        self.crash_after_post = False
        self.refuse = False  # The push service refuses the connection: it never sees the request.
        self.during_probe = None  # Runs once, while the next probe runs: a command landing mid-run.

    def write(self, name, contents):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(contents)
        path.chmod(0o600)
        return path

    def post(self, url, payload):
        if self.refuse:
            return "refused", "connection refused"
        result = MONITOR["post_push"](url, payload, timeout=2)
        if self.crash_after_post:
            self.crash_after_post = False
            raise Crash
        return result

    def probe(self, port):
        change, self.during_probe = self.during_probe, None
        if change:
            change()
        return self.up.get(port, False)  # Nothing listens on any other port.

    def monitor(self, **overrides):
        options = dict(clock=lambda: self.now, uptime=lambda: self.uptime, started=self.starts.__getitem__,
                       probe=self.probe, post=self.post, url=self.push.url, log=self.logs.append)
        return Monitor(self.server, **{**options, **overrides})

    def minutes(self, count, expected=0):
        """Run the monitor once a minute, `count` times."""
        for _ in range(count):
            self.assertEqual(self.monitor().run(), expected)
            self.now += 60
            self.uptime += 60

    def sent(self, kind=None):
        bodies = {"down": "No connection", "back": "Connected again"}
        return [p for p in self.push.requests if kind is None or p["body"].startswith(bodies[kind])]

    def state(self):
        return json.loads((self.root / STATE).read_text())["accounts"]

    def trickle(self, reply, pause):
        """A push service that reads each request and then sends `reply` one byte every `pause` seconds."""
        listener = socket.create_server(("127.0.0.1", 0))
        self.addCleanup(listener.close)

        def serve():
            while True:
                try:
                    connection, _ = listener.accept()
                except OSError:
                    return
                with connection:
                    try:
                        connection.recv(65536)
                        for byte in reply:
                            connection.sendall(bytes([byte]))
                            time.sleep(pause)
                    except OSError:
                        pass  # The client gave up.
        threading.Thread(target=serve, daemon=True).start()
        return f"http://127.0.0.1:{listener.getsockname()[1]}/send"

    def test_fourteen_failed_minutes_send_nothing_and_fifteen_send_once(self):
        self.minutes(3)
        self.up[BOX] = False
        first = self.now
        self.minutes(15)  # Failed checks at 0 … 14 minutes after the first.
        self.assertEqual(self.push.requests, [])
        self.minutes(1)  # 15 minutes after the first failed check.
        self.minutes(20)
        [down] = self.push.requests
        clock = datetime.fromtimestamp(first).strftime("%H:%M")
        self.assertEqual(down, {
            "app": "de.ares-empire.aresus", "to": {"user": "owner_1"}, "title": "Home box",
            "body": f"No connection to the server since {clock}.",
            "localized": {"de": {"body": f"Keine Verbindung zum Server seit {clock}."}},
            "thread": "home-front", "collapse_id": f"home-front-tunnel-box-{first}"})
        self.assertEqual(self.state()["tunnel-box"]["down"], "sent")

        self.up[BOX] = True
        back = self.now
        self.minutes(3)
        self.assertEqual(len(self.sent("back")), 1)
        payload = self.sent("back")[0]
        self.assertEqual(payload["body"], f"Connected again since {datetime.fromtimestamp(back):%H:%M}.")
        self.assertEqual(payload["interruption"], "passive")
        self.assertEqual(payload["collapse_id"], down["collapse_id"])
        self.assertEqual(self.state(), {})

    def test_rehearsal_name_and_unnamed_account(self):
        self.write("etc/home-front/routes", ROUTES.replace("flat on", "flat off").replace("probe off", "probe on"))
        self.up[TEST] = False
        self.minutes(16)
        self.assertEqual([p["title"] for p in self.push.requests], ["Home box (rehearsal)"])
        self.write("etc/home-front/monitor.conf", "[push]\nto = owner_1\n")
        self.up[TEST] = True
        self.minutes(1)
        self.assertEqual(self.sent("back")[0]["title"], "tunnel-test")

    def test_lost_reply_is_unknown_without_repeat_or_back(self):
        self.push.mode = "lost"
        self.up[BOX] = False
        self.minutes(40)
        self.assertEqual(len(self.push.requests), 1)
        self.assertEqual(self.state()["tunnel-box"]["down"], "unknown")
        self.push.mode = "ok"
        self.up[BOX] = True
        self.minutes(5)
        self.assertEqual(len(self.push.requests), 1)
        self.assertEqual(self.state(), {})

    def test_no_device_dry_run_or_error_answer_is_not_sent_without_back(self):
        for mode in ("no-device", "dry-run", "error", "unavailable"):
            with self.subTest(mode=mode):
                self.push.requests.clear()
                self.push.mode = mode
                self.up[BOX] = False
                self.minutes(40)
                self.assertEqual(len(self.push.requests), 1)
                self.assertEqual(self.state()["tunnel-box"]["down"], "not sent")
                self.push.mode = "ok"
                self.up[BOX] = True
                self.minutes(3)
                self.assertEqual(len(self.push.requests), 1)
                self.assertEqual(self.state(), {})

    def test_refused_connection_is_retried(self):
        self.push.shutdown()
        self.push.server_close()
        self.up[BOX] = False
        self.minutes(18)
        self.assertEqual(self.state()["tunnel-box"]["down"], None)
        self.assertEqual(sum("down push refused" in line for line in self.logs), 3)
        self.push = PushService()
        self.addCleanup(self.push.server_close)
        self.addCleanup(self.push.shutdown)
        self.minutes(10)
        self.assertEqual(len(self.push.requests), 1)

    def test_a_busy_push_service_is_retried_at_the_next_run(self):
        self.push.mode = "busy"
        self.up[BOX] = False
        self.minutes(18)
        self.assertEqual(self.push.requests, [])
        self.assertEqual(self.state()["tunnel-box"]["down"], None)
        self.assertEqual(sum("down push busy" in line and line.endswith("; retried next run") for line in self.logs), 3)
        self.push.mode = "ok"
        self.minutes(10)
        self.assertEqual(len(self.sent("down")), 1)
        self.assertEqual(self.state()["tunnel-box"]["down"], "sent")

        self.push.mode = "busy"
        self.up[BOX] = True
        back = self.now
        self.minutes(2)
        self.assertEqual(self.sent("back"), [])
        self.push.mode = "ok"
        self.minutes(3)
        [payload] = self.sent("back")
        self.assertEqual(payload["body"], f"Connected again since {datetime.fromtimestamp(back):%H:%M}.")
        self.assertEqual(self.state(), {})

    def test_post_push_reads_the_busy_answer_sent_before_the_request(self):
        # The push service's full worker slots answer at once, without reading, and close (empire_http.py). A body
        # too large for the socket buffers makes the send itself fail; the answer is read all the same.
        for size, attempt in itertools.product((4000, 8_000_000), range(5)):
            with self.subTest(size=size, attempt=attempt):
                listener = socket.create_server(("127.0.0.1", 0))
                self.addCleanup(listener.close)

                def refuse():
                    connection, _ = listener.accept()
                    connection.settimeout(0.1)
                    connection.sendall(b"HTTP/1.0 503 Service Unavailable\r\nConnection: close\r\n"
                                       b"Content-Length: 0\r\nRetry-After: 1\r\n\r\n")
                    connection.shutdown(socket.SHUT_WR)
                    connection.close()
                threading.Thread(target=refuse, daemon=True).start()
                url = f"http://127.0.0.1:{listener.getsockname()[1]}/send"
                outcome, _ = MONITOR["post_push"](url, {"body": "x" * size}, timeout=2)
                self.assertEqual(outcome, "busy")

    def test_a_refused_back_is_retried_only_while_the_machine_answers(self):
        self.up[BOX] = False
        self.minutes(16)
        self.assertEqual(len(self.sent("down")), 1)
        self.refuse = True
        self.up[BOX] = True
        first = self.now
        self.minutes(1)
        self.refuse = False
        self.minutes(1)  # Still answering: the retry goes out with the first answered check's time.
        [back] = self.sent("back")
        self.assertEqual(back["body"], f"Connected again since {datetime.fromtimestamp(first):%H:%M}.")
        self.assertEqual(self.state(), {})

        self.push.requests.clear()
        self.up[BOX] = False
        self.minutes(16)
        self.refuse = True
        self.up[BOX] = True
        self.minutes(1)
        self.assertIn("tunnel-box: back push refused (connection refused); retried next run", self.logs)
        self.refuse = False
        self.up[BOX] = False  # Down again before the retry: no "Connected again" while it is down.
        self.minutes(30)
        self.assertEqual((len(self.sent("down")), len(self.sent("back"))), (1, 0))
        self.assertIn("tunnel-box: failed again before its back push went out; the outage goes on", self.logs)
        self.assertEqual(self.state()["tunnel-box"]["down"], "sent")
        self.up[BOX] = True
        answered = self.now
        self.minutes(2)
        [back] = self.sent("back")
        self.assertEqual(back["body"], f"Connected again since {datetime.fromtimestamp(answered):%H:%M}.")
        self.assertEqual(back["collapse_id"], self.sent("down")[0]["collapse_id"])
        self.assertEqual(self.state(), {})

    def test_post_push_has_one_deadline_for_the_whole_request(self):
        # Each byte comes well within any per-step timeout; the whole answer takes about 6 seconds.
        url = self.trickle(OK_REPLY, 0.05)
        started = time.monotonic()
        self.assertEqual(MONITOR["post_push"](url, {"body": "x"}, timeout=1)[0], "unknown")
        self.assertLess(time.monotonic() - started, 1.5)

    def test_a_push_holds_the_command_lock_at_most_until_its_deadline(self):
        url = self.trickle(OK_REPLY, 0.05)
        waits, waiters = [], []

        def off():  # `off`, `quiet` and the installer take the lock exclusively and wait for the push.
            with (self.root / "run/home-front.lock").open("a") as lock:
                asked = time.monotonic()
                fcntl.flock(lock, fcntl.LOCK_EX)
                waits.append(time.monotonic() - asked)

        def post(url, payload):
            waiters.append(threading.Thread(target=off))
            waiters[0].start()
            return MONITOR["post_push"](url, payload, timeout=1)

        self.up[BOX] = False
        self.minutes(15)
        self.assertEqual(self.monitor(post=post, url=url).run(), 0)
        waiters[0].join(30)
        self.assertEqual(len(waits), 1)
        self.assertLess(waits[0], 1.5)
        self.assertEqual(self.state()["tunnel-box"]["down"], "unknown")  # It may have been delivered.
        self.assertTrue(self.logs[-1].startswith("tunnel-box: down push unknown (no reply: "), self.logs[-1])
        self.now += 60
        self.uptime += 60
        self.minutes(30)
        self.assertEqual(self.push.requests, [])  # Never repeated.

    def test_a_hung_systemctl_before_a_down_holds_the_command_lock_at_most_its_timeout(self):
        runner = self.write("systemctl-runner",
                            f"#!/bin/sh\n[ -e '{self.root}/systemctl-hangs' ] && exec sleep 60\necho 0\n")
        runner.chmod(0o700)
        self.server = CLI["Server"](self.root, str(runner))
        self.up[BOX] = False
        self.minutes(15)
        # systemd stops answering after the run's first grace check, while its probes run.
        self.during_probe = lambda: self.write("systemctl-hangs", "")
        started = time.monotonic()
        self.assertEqual(self.monitor(started=None).run(), 0)
        self.assertLess(time.monotonic() - started, 5 + 2)  # 5 seconds for the systemd read.
        self.assertEqual(self.push.requests, [])
        self.assertEqual(self.state(), {})
        self.assertIn("ares-empire.service start time unreadable", self.logs[-1])
        self.assertTrue(self.logs[-1].endswith("its outage ends without a push"), self.logs[-1])
        with (self.root / "run/home-front.lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)  # Released.

    def test_eligibility_is_checked_again_right_before_each_push(self):
        # A command finishes while the run's probes are going on: the push it would cross is not sent.
        changes = {
            "route off": lambda: self.write("etc/home-front/routes", ROUTES.replace("flat on", "flat off")),
            "front locked": lambda: self.write("var/lib/home-front/front-locked", "all routes off\n"),
            "machine undeclared": lambda: self.write("etc/home-front/machines", MACHINES.splitlines()[1] + "\n"),
            "machine removed": lambda: self.write("etc/shadow", SHADOW.replace(
                "tunnel-box:!:19000:0:99999:7:::", "tunnel-box:!:19000:0:99999:7::1:")),
            "quiet window": lambda: self.write("var/lib/home-front/quiet-until", f"{self.now + 600}\n"),
            "deploy": lambda: self.starts.update({"ares-empire.service": self.uptime}),
        }
        for kind in ("down", "back"):
            for case, change in changes.items():
                with self.subTest(kind=kind, case=case):
                    self.setUp()
                    self.up[BOX] = False
                    self.minutes(15 if kind == "down" else 16)
                    self.assertEqual(len(self.push.requests), 0 if kind == "down" else 1)
                    self.up[BOX] = kind == "back"
                    self.during_probe = change
                    self.minutes(1)
                    if kind == "back" and case == "deploy":
                        # Grace keeps failed checks from counting; a "back" follows an answered check.
                        self.assertEqual(len(self.sent("back")), 1)
                        continue
                    self.assertEqual(self.sent(kind), [])
                    self.assertEqual(self.state(), {})
                    self.assertTrue(self.logs[-1].startswith("tunnel-box: ") and
                                    self.logs[-1].endswith("its outage ends without a push"), self.logs[-1])

    def test_a_push_holds_the_command_lock_until_its_request_ends(self):
        def post(url, payload):
            with (self.root / "run/home-front.lock").open("a") as lock:
                with self.assertRaises(BlockingIOError):
                    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)  # `quiet`, `off` and the others wait.
                fcntl.flock(lock, fcntl.LOCK_SH | fcntl.LOCK_NB)  # `status` does not.
            return self.post(url, payload)
        self.up[BOX] = False
        self.minutes(15)
        self.assertEqual(self.monitor(post=post).run(), 0)
        self.assertEqual(len(self.sent("down")), 1)

    def test_a_machines_file_that_differs_from_the_provisioned_account_is_not_watched(self):
        # sshd lets tunnel-box bind only its provisioned 20101. An edit that was refused or not applied yet must
        # neither move the check to a port nothing listens on nor push for it.
        for case, row in (("port", "tunnel-box listen 20001,20102"), ("kind", "tunnel-box open 20001,20101")):
            with self.subTest(case=case):
                self.setUp()
                machines = self.write("etc/home-front/machines", MACHINES.replace("tunnel-box listen 20001,20101", row))
                self.minutes(20)
                self.assertEqual(self.push.requests, [])
                self.assertEqual(self.state(), {})
                declared = row.split(" ", 1)[1].replace(",", " ")
                expected = (f"tunnel-box: not watched: /etc/home-front/machines says {declared!r} but the account "
                            "was provisioned with 'listen 20001 20101'")
                self.assertEqual(self.logs, [expected] * 20)  # Once per run.

                machines.write_text(MACHINES)
                self.up[BOX] = False
                self.minutes(16)
                self.assertEqual(len(self.sent("down")), 1)
                machines.write_text(MACHINES.replace("tunnel-box listen 20001,20101", row))
                self.up[BOX] = True
                self.minutes(5)  # The outage ends without a push, as when it leaves "expected up".
                self.assertEqual(self.sent("back"), [])
                self.assertEqual(self.state(), {})
                self.assertIn("tunnel-box: no longer expected up; its outage ends without a push", self.logs)

    def test_restart_before_and_after_the_down_push(self):
        self.up[BOX] = False
        self.minutes(10)
        self.uptime = 0.0  # The server reboots before the down push: the boot's 15 minutes are not counted.
        self.minutes(15)
        self.assertEqual(self.push.requests, [])
        self.assertNotIn("tunnel-box", self.state())
        self.minutes(15)
        self.assertEqual(self.push.requests, [])
        self.minutes(1)
        self.assertEqual(len(self.sent("down")), 1)

        self.uptime = 0.0  # Rebooted after the down push.
        self.minutes(40)
        self.assertEqual(len(self.push.requests), 1)
        self.up[BOX] = True
        self.minutes(3)
        self.assertEqual((len(self.sent("down")), len(self.sent("back"))), (1, 1))

    def test_crash_after_each_push_was_submitted_sends_neither_again(self):
        self.up[BOX] = False
        self.minutes(15)
        self.crash_after_post = True
        with self.assertRaises(Crash):
            self.monitor().run()
        self.assertEqual(self.state()["tunnel-box"]["down"], "submitting")
        self.minutes(20)
        self.assertEqual(len(self.push.requests), 1)
        self.assertIn("tunnel-box: down push was left submitting: unknown, counted as sent", self.logs)
        self.up[BOX] = True
        self.minutes(2)
        self.assertEqual(len(self.push.requests), 1)  # An unknown down owes no back.
        self.assertEqual(self.state(), {})

        self.up[BOX] = False
        self.minutes(16)
        self.assertEqual(len(self.sent("down")), 2)
        self.up[BOX] = True
        self.crash_after_post = True
        with self.assertRaises(Crash):
            self.monitor().run()
        self.assertEqual(self.state()["tunnel-box"]["back"], "submitting")
        self.minutes(5)
        self.assertEqual((len(self.sent("down")), len(self.sent("back"))), (2, 1))
        self.assertEqual(self.state(), {})

    def test_an_outage_after_a_back_whose_run_stopped_gets_its_own_down(self):
        # The run that sent "back" stops before it removes the outage: after the request (it reloads as unknown),
        # or after the result was saved. Either way that outage has closed, and the next one is reported.
        def submitted(monitor):
            self.crash_after_post = True

        def saved(monitor):
            save = monitor.save

            def crash_once_back_is_saved():
                save()
                if monitor.state["tunnel-box"]["back"] == "sent":
                    raise Crash
            monitor.save = crash_once_back_is_saved

        for case, stop, left in (("submitted", submitted, "unknown"), ("saved", saved, "sent")):
            with self.subTest(case=case):
                self.setUp()
                self.up[BOX] = False
                self.minutes(16)
                self.up[BOX] = True
                monitor = self.monitor()
                stop(monitor)
                with self.assertRaises(Crash):
                    monitor.run()
                self.assertEqual(self.state()["tunnel-box"]["back"], "submitting" if case == "submitted" else "sent")
                self.now += 60
                self.uptime += 60
                self.up[BOX] = False
                self.minutes(15)
                self.assertEqual((len(self.sent("down")), len(self.sent("back"))), (1, 1))
                self.minutes(1)  # 15 minutes after the new outage's first failed check.
                self.assertEqual((len(self.sent("down")), len(self.sent("back"))), (2, 1))
                self.minutes(30)
                self.assertEqual((len(self.sent("down")), len(self.sent("back"))), (2, 1))
                self.assertEqual(self.state()["tunnel-box"]["down"], "sent")
                first, second = self.sent("down")
                self.assertNotEqual(second["collapse_id"], first["collapse_id"])  # Its own outage.
                self.assertIn(f"tunnel-box: outage closed (back {left})", self.logs)
                self.assertNotIn("tunnel-box: failed again before its back push went out; the outage goes on",
                                 self.logs)

    def test_two_outages_in_a_row_with_the_first_down_reply_lost(self):
        self.push.mode = "lost"
        self.up[BOX] = False
        self.minutes(16)
        self.push.mode = "ok"
        self.up[BOX] = True
        self.minutes(1)
        self.assertEqual(self.state(), {})
        self.up[BOX] = False
        self.minutes(15)
        self.assertEqual(len(self.push.requests), 1)
        self.minutes(1)
        self.assertEqual(len(self.sent("down")), 2)
        self.assertEqual(self.state()["tunnel-box"]["down"], "sent")
        self.up[BOX] = True
        self.minutes(1)
        self.assertEqual(len(self.sent("back")), 1)

    def test_nothing_is_counted_while_not_expected_up_or_in_grace(self):
        quiet = START + 3600
        cases = {
            "route off": lambda: self.write("etc/home-front/routes", ROUTES.replace("flat on", "flat off")),
            "front locked": lambda: self.write("var/lib/home-front/front-locked", "all routes off\n"),
            "machine undeclared": lambda: self.write("etc/home-front/machines", MACHINES.splitlines()[1] + "\n"),
            "machine removed": lambda: self.write("etc/shadow", SHADOW.replace(
                "tunnel-box:!:19000:0:99999:7:::", "tunnel-box:!:19000:0:99999:7::1:")),
            "quiet window": lambda: self.write("var/lib/home-front/quiet-until", f"{quiet}\n"),
            "boot": lambda: setattr(self, "uptime", 0.0),
            "deploy": lambda: self.starts.update({"ares-empire.service": self.uptime}),
            "front restart": lambda: self.starts.update({"haproxy.service": self.uptime}),
        }
        for case, apply in cases.items():
            with self.subTest(case=case):
                self.setUp()
                self.up[BOX] = False
                apply()
                self.now = START
                self.minutes(14)  # Inside every window above.
                self.assertEqual(self.push.requests, [])
                self.assertEqual(self.state(), {})
                if case in ("boot", "deploy", "front restart"):
                    self.assertIn("tunnel-box: failed check not counted", self.logs[-1])
                    self.minutes(15)  # The window has ended: 15 counted minutes are still needed.
                    self.assertEqual(self.push.requests, [])
                    self.minutes(2)
                    self.assertEqual(len(self.push.requests), 1)

    def test_leaving_expected_up_ends_an_outage_silently(self):
        self.up[BOX] = False
        self.minutes(16)
        self.assertEqual(len(self.push.requests), 1)
        self.write("var/lib/home-front/quiet-until", f"{self.now + 600}\n")
        self.minutes(1)
        self.assertEqual(self.state(), {})
        self.assertIn("tunnel-box: no longer expected up; its outage ends without a push", self.logs)
        self.minutes(10)
        self.minutes(14)  # The window ended: the count starts again.
        self.up[BOX] = True
        self.minutes(1)
        self.assertEqual(len(self.push.requests), 1)

    def test_a_pause_between_checks_starts_the_count_again(self):
        self.up[BOX] = False
        self.minutes(10)
        self.now += 4 * 60  # No run for four minutes.
        self.minutes(15)
        self.assertEqual(self.push.requests, [])
        self.minutes(1)
        self.assertEqual(len(self.push.requests), 1)

    def test_missing_or_corrupt_state_never_repeats_the_down_push(self):
        corruptions = {
            "missing": lambda path: path.unlink(),
            "not JSON": lambda path: path.write_text("{"),
            "wrong shape": lambda path: path.write_text('{"accounts": {"tunnel-box": {"down": "sent"}}}'),
            "unknown state": lambda path: path.write_text(path.read_text().replace('"sent"', '"maybe"')),
            "readable by others": lambda path: path.chmod(0o644),
        }
        for case, corrupt in corruptions.items():
            with self.subTest(case=case):
                self.setUp()
                self.up[BOX] = False
                self.minutes(16)
                self.assertEqual(len(self.push.requests), 1)
                corrupt(self.root / STATE)
                self.minutes(60)
                self.assertEqual(len(self.push.requests), 1)
                self.assertEqual(self.state()["tunnel-box"]["down"], "unknown")
                self.up[BOX] = True
                self.minutes(1)
                self.assertEqual(len(self.push.requests), 1)  # An unknown down owes no back.
                self.up[BOX] = False
                self.minutes(16)  # A later outage is reported again.
                self.assertEqual(len(self.push.requests), 2)

    def test_no_config_sends_nothing_and_an_invalid_one_fails_the_run(self):
        (self.root / "etc/home-front/monitor.conf").unlink()
        (self.root / STATE).unlink()
        self.up[BOX] = False
        self.minutes(30)
        self.assertEqual(self.push.requests, [])
        self.assertEqual(self.logs, ["/etc/home-front/monitor.conf is missing: nothing is sent"] * 30)
        self.assertFalse((self.root / STATE).exists())
        for contents in ("[push]\n", "[push]\nto = owner_1\nextra = 1\n", "[push]\nto = a b\n",
                         "[push]\nto = owner_1\n[names]\nTunnel Box = Home\n", "[other]\nto = owner_1\n",
                         "to = owner_1\n", CONFIG + "[names]\nx = y\n"):
            with self.subTest(contents=contents):
                self.write("etc/home-front/monitor.conf", contents)
                with self.assertRaises(CLI["Error"]):
                    self.monitor().run()
        self.write("etc/home-front/monitor.conf", CONFIG).chmod(0o644)
        with self.assertRaisesRegex(CLI["Error"], "mode 0600"):
            self.monitor().run()
        self.assertEqual(self.push.requests, [])

    def test_ssh_banner_counts_only_a_real_ssh_2_banner(self):
        def serve(reply):
            listener = socket.create_server(("127.0.0.1", 0))
            self.addCleanup(listener.close)

            def answer():
                connection, _ = listener.accept()
                with connection:
                    if reply is not None:
                        connection.sendall(reply)
                    time.sleep(1.5)
            threading.Thread(target=answer, daemon=True).start()
            return listener.getsockname()[1]

        lines = b"".join(b"line %d\r\n" % number for number in range(9))
        for reply, expected in ((b"SSH-2.0-OpenSSH_9.6p1 Debian-3\r\n", True), (b"SSH-2.0-OpenSSH_9.6\n", True),
                                (b"SSH-2.0-dropbear\r\n", True), (None, False), (b"SSH-2.0-OpenSSH_9.6", False),
                                (b"SSH-1.99-OpenSSH_3.9\r\n", False), (b"HTTP/1.1 400 Bad Request\r\n", False),
                                (b"SSH-2.0-\r\n", False), (b"SSH-2.0- comment\r\n", False),
                                (b"SSH-2.0\r\n", False), (b"SSH-2.0-\tOpenSSH\r\n", False),
                                # RFC 4253 §4.2: other lines may come first, but none of them starts with "SSH-".
                                (b"\r\nSSH-2.0-late\r\n", True), (b"Welcome\r\nSSH-2.0-OpenSSH_9.6\r\n", True),
                                (lines + b"SSH-2.0-OpenSSH_9.6\r\n", True),
                                (lines + b"line 9\r\nSSH-2.0-OpenSSH_9.6\r\n", False),
                                (b"x" * 2600 + b"\r\nSSH-2.0-OpenSSH_9.6\r\n", False),
                                (b"SSH-1.5-old\r\nSSH-2.0-OpenSSH_9.6\r\n", False)):
            with self.subTest(reply=reply):
                started = time.monotonic()
                self.assertEqual(ssh_banner(serve(reply), timeout=1), expected)
                self.assertLess(time.monotonic() - started, 1.4)
        closed = socket.create_server(("127.0.0.1", 0))
        port = closed.getsockname()[1]
        closed.close()
        self.assertFalse(ssh_banner(port, timeout=1))

    def test_another_run_in_progress_is_left_alone(self):
        env = {**os.environ, "HOME_FRONT_ROOT": str(self.root), "HOME_FRONT_RUNNER": "unused-runner"}
        (self.root / STATE).unlink()
        with (self.root / "run/home-front-monitor.lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            result = subprocess.run([sys.executable, HERE / "home-front-monitor"], env=env, capture_output=True,
                                    text=True, timeout=20)
        self.assertEqual((result.returncode, result.stdout), (0, "home-front-monitor: another run is in progress\n"))
        self.assertFalse((self.root / STATE).exists())


class QuietTests(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory(prefix="home front quiet-"))).resolve()
        (self.root / "run").mkdir()
        self.env = {**os.environ, "HOME_FRONT_ROOT": str(self.root), "HOME_FRONT_RUNNER": "unused-runner"}
        self.window = self.root / "var/lib/home-front/quiet-until"

    def quiet(self, minutes, *, contended=False):
        argv = [sys.executable, *(("-c", CONTENDED_COMMAND) if contended else ()), HERE / "home-front", "quiet",
                str(minutes)]
        return subprocess.Popen(argv, env=self.env, text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

    def finish(self, process, expected=0):
        stdout, stderr = process.communicate(timeout=20)
        self.assertEqual(process.returncode, expected, stdout + stderr)
        return stdout, stderr

    def test_quiet_sets_extends_and_ends_the_window(self):
        before = int(time.time())
        stdout, _ = self.finish(self.quiet(30))
        end = int(self.window.read_text())
        self.assertTrue(before + 1800 <= end <= int(time.time()) + 1800)
        self.assertEqual(self.window.stat().st_mode & 0o777, 0o600)
        self.assertEqual(stdout, f"Quiet until {datetime.fromtimestamp(end).astimezone():%Y-%m-%d %H:%M %Z}\n")
        self.finish(self.quiet(5))
        self.assertEqual(int(self.window.read_text()), end)  # An open window is never shortened.
        self.finish(self.quiet(120))
        self.assertGreater(int(self.window.read_text()), end)
        for minutes in (121, -1):
            with self.subTest(minutes=minutes):
                _, stderr = self.finish(self.quiet(minutes), expected=1)
                self.assertIn("quiet: give 0 to 120 minutes", stderr)
        stdout, _ = self.finish(self.quiet(0))
        self.assertEqual(stdout, "Quiet window ended\n")
        self.assertFalse(self.window.exists())
        self.finish(self.quiet(0))
        self.window.write_text("garbage\n")
        self.window.chmod(0o600)
        self.finish(self.quiet(10))
        self.assertGreater(int(self.window.read_text()), before)

    def test_quiet_waits_for_the_home_front_lock(self):
        with (self.root / "run/home-front.lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            process = self.quiet(10, contended=True)
            deadline = time.monotonic() + 10
            while not (self.root / "command-lock-blocked").exists():
                self.assertLess(time.monotonic(), deadline, "quiet did not wait for the lock")
                time.sleep(0.01)
            self.assertFalse(self.window.exists())
        self.finish(process)
        self.assertTrue(self.window.exists())


if __name__ == "__main__":
    unittest.main()
