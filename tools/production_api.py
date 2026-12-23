import os
from pathlib import Path
import sys

sys.path.insert(0, str(Path.cwd()))
for line in Path(".env").read_text().splitlines():
    name, _, value = line.partition("=")
    if name in {"DATABASE_URL", "RANCH_WEATHER_LATITUDE", "RANCH_WEATHER_LONGITUDE"}:
        os.environ[name] = value.strip().strip('"').strip("'")
os.environ["ECOWITT_INGEST_ENABLED"] = "false"
os.environ["ECOWITT_CAPTURE_ENABLED"] = "false"
import uvicorn
sys.path.append("/usr/lib/python3/dist-packages")  # Debian GDAL
from fastapi import Request, Response
from api.main import app
import map_tiles


class MapReply:
    def reply(self, status, content_type, body):
        return Response(body, status, media_type=content_type)

    def send_error(self, status, message=None):
        return Response(message, status)


@app.middleware("http")
async def reads_only(request: Request, call_next):
    if request.method != "GET" or request.url.path.startswith("/api/ingest"):
        return Response(status_code=404)
    response = await call_next(request)
    response.headers["Cache-Control"] = "private, no-store"
    return response


@app.get("/api/map/{path:path}")
def get_map(path: str):
    return map_tiles.handle(MapReply(), "/api/map/" + path)


if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8767, access_log=False)
