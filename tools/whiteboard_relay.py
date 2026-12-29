#!/usr/bin/env python3
"""Zero-dependency multi-room SSE + HTTP POST relay for live RaktUI whiteboard collaboration.

Usage:
    python3 tools/whiteboard_relay.py --port 8787

Endpoints:
    GET  /health              -> {"ok": true, "rooms": N}
    GET  /events?room=<id>    -> text/event-stream broadcasting room JSON wire frames
    POST /send?room=<id>      -> relays JSON wire frame to all connected peers in <id>
"""
import argparse
import json
import queue
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse


class RoomHub:
    def __init__(self):
        self._lock = threading.Lock()
        self._rooms: dict[str, list[queue.Queue[str]]] = {}

    def subscribe(self, room: str) -> queue.Queue[str]:
        q: queue.Queue[str] = queue.Queue(maxsize=256)
        with self._lock:
            self._rooms.setdefault(room, []).append(q)
        return q

    def unsubscribe(self, room: str, q: queue.Queue[str]) -> None:
        with self._lock:
            subs = self._rooms.get(room)
            if not subs:
                return
            try:
                subs.remove(q)
            except ValueError:
                pass
            if not subs:
                self._rooms.pop(room, None)

    def broadcast(self, room: str, payload: str) -> int:
        with self._lock:
            subs = list(self._rooms.get(room, ()))
        delivered = 0
        for q in subs:
            try:
                q.put_nowait(payload)
                delivered += 1
            except queue.Full:
                pass
        return delivered

    def room_count(self) -> int:
        with self._lock:
            return len(self._rooms)


def make_handler(hub: RoomHub):
    class RelayHandler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, fmt, *args):
            pass

        def _cors(self):
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")

        def _room(self) -> str:
            qs = parse_qs(urlparse(self.path).query)
            return (qs.get("room") or ["default"])[0][:64] or "default"

        def do_OPTIONS(self):
            self.send_response(204)
            self._cors()
            self.send_header("Content-Length", "0")
            self.end_headers()

        def do_GET(self):
            parsed = urlparse(self.path)
            if parsed.path == "/health":
                body = json.dumps({"ok": True, "rooms": hub.room_count()}).encode()
                self.send_response(200)
                self._cors()
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return

            if parsed.path != "/events":
                self.send_response(404)
                self._cors()
                self.send_header("Content-Length", "0")
                self.end_headers()
                return

            room = self._room()
            q = hub.subscribe(room)
            self.send_response(200)
            self._cors()
            self.send_header("Content-Type", "text/event-stream; charset=utf-8")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Connection", "keep-alive")
            self.end_headers()
            try:
                self.wfile.write(b": connected\n\n")
                self.wfile.flush()
                while True:
                    try:
                        msg = q.get(timeout=20.0)
                        frame = f"data: {msg}\n\n".encode("utf-8")
                    except queue.Empty:
                        frame = b": ping\n\n"
                    self.wfile.write(frame)
                    self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError, OSError):
                pass
            finally:
                hub.unsubscribe(room, q)

        def do_POST(self):
            parsed = urlparse(self.path)
            if parsed.path != "/send":
                self.send_response(404)
                self._cors()
                self.send_header("Content-Length", "0")
                self.end_headers()
                return

            length = int(self.headers.get("Content-Length") or "0")
            if length <= 0 or length > 2_000_000:
                self.send_response(400)
                self._cors()
                self.send_header("Content-Length", "0")
                self.end_headers()
                return

            raw = self.rfile.read(length).decode("utf-8", errors="replace").strip()
            # Keep SSE single-line framing intact.
            wire = raw.replace("\r", " ").replace("\n", " ")
            delivered = hub.broadcast(self._room(), wire)
            body = json.dumps({"ok": True, "delivered": delivered}).encode()
            self.send_response(200)
            self._cors()
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

    return RelayHandler


def main() -> int:
    ap = argparse.ArgumentParser(description="RaktUI live whiteboard SSE/HTTP relay server")
    ap.add_argument("--host", default="127.0.0.1", help="Bind address (default: 127.0.0.1)")
    ap.add_argument("--port", type=int, default=8787, help="Port to listen on (default: 8787)")
    args = ap.parse_args()

    hub = RoomHub()
    server = ThreadingHTTPServer((args.host, args.port), make_handler(hub))
    print(f"RaktUI whiteboard relay listening on http://{args.host}:{args.port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
