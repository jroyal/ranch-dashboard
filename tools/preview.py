"""Restricted development preview for the tools host. Never expose this port publicly."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import urlopen
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from ipaddress import ip_address, ip_network
from mimetypes import guess_type

import map_tiles

DIST = Path(__file__).resolve().parents[1] / "dist"
ALLOWED = tuple(map(ip_network, ("127.0.0.0/8", "192.168.0.0/24", "100.64.0.0/10")))
ROUTES = {"/map", "/map/", "/", "/weather", "/weather/", "/energy", "/energy/"}
API = {"/api/weather", "/api/dashboard"}

class Preview(BaseHTTPRequestHandler):
    def do_GET(self):
        if not any(ip_address(self.client_address[0]) in network for network in ALLOWED):
            self.send_error(403)
            return
        path = urlsplit(self.path).path
        if path.startswith("/api/map/"):
            return map_tiles.handle(self, path)
        if path in API:
            try:
                with urlopen("http://127.0.0.1:8766" + path, timeout=45) as response:
                    self.reply(response.status, "application/json", response.read())
            except HTTPError as error:
                self.reply(error.code, "application/json", error.read())
            except (URLError, TimeoutError):
                self.reply(502, "application/json", b'{"error":"Preview API unavailable"}')
            return
        if path in ROUTES:
            file = DIST / "index.html"
        elif path.startswith("/assets/"):
            file = (DIST / path.lstrip("/")).resolve()
            if not file.is_relative_to(DIST / "assets"):
                self.send_error(404)
                return
        else:
            self.send_error(404)
            return
        if not file.is_file():
            self.send_error(404)
            return
        self.reply(200, guess_type(file.name)[0] or "application/octet-stream", file.read_bytes())

    def reply(self, status, content_type, payload):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "private, max-age=3600" if content_type == "image/png" else "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(payload)

if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 5178), Preview).serve_forever()
