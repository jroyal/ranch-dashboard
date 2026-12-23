"""Private map service. No survey data belongs in the web build."""
import json
import math
import re
from functools import lru_cache
from pathlib import Path
from threading import BoundedSemaphore
from uuid import uuid4

import numpy as np
from osgeo import gdal

ROOT = Path.home() / ".cache/ranch-dashboard-preview/maps"
BOUNDARY = Path.home() / "ranch-map/data/ranch_boundary.geojson"
FILES = {"drone": "odm_orthophoto.tif", "aerial": "aerial.tif",
         "ground": "dtm.tif", "surface": "dsm.tif"}
HALF = math.pi * 6378137
SLOTS = BoundedSemaphore(3)
gdal.SetConfigOption("GDAL_PAM_ENABLED", "NO")
gdal.SetCacheMax(192 * 1024 * 1024)
gdal.UseExceptions()


def prepare():
    """Crop the older photo to the vicinity of the flight."""
    source = gdal.Open(str(ROOT / FILES["drone"]))
    x, dx, _, y, _, dy = source.GetGeoTransform()
    target = ROOT / "aerial.tmp.tif"
    gdal.Translate(str(target), str(Path.home() / "ranch-map/data/ranch_naip_rgb.tif"),
                   projWin=[x-300, y+300, x+source.RasterXSize*dx+300, y+source.RasterYSize*dy-300],
                   projWinSRS=source.GetProjection(), format="COG",
                   creationOptions=["COMPRESS=JPEG"])
    target.replace(ROOT / "aerial.tif")


@lru_cache(maxsize=1)
def info():
    image = gdal.Info(str(ROOT / FILES["drone"]), format="json")
    xs, ys = zip(*image["wgs84Extent"]["coordinates"][0])
    boundary = json.loads(BOUNDARY.read_text())["features"][0]["geometry"]
    return json.dumps({"bounds": [[min(ys), min(xs)], [max(ys), max(xs)]],
                       "boundary": boundary}).encode()


def tile_bounds(z, x, y):
    size = 2 * HALF / (2 ** z)
    return x*size-HALF, HALF-(y+1)*size, (x+1)*size-HALF, HALF-y*size


def in_survey(z, x, y, *, context=False):
    if not (14 <= z <= 22 and 0 <= x < 2**z and 0 <= y < 2**z):
        return False
    (south, west), (north, east) = json.loads(info())["bounds"]
    left, bottom, right, top = tile_bounds(z, x, y)
    def mercator(lat):
        return 6378137 * math.asinh(math.tan(math.radians(lat)))
    margin = 6250 if context else 350
    return (left < east*HALF/180+margin and right > west*HALF/180-margin
            and bottom < mercator(north)+margin and top > mercator(south)-margin)


def elevation(dataset):
    raw = dataset.ReadAsArray()
    valid = np.isfinite(raw) & (raw != dataset.GetRasterBand(1).GetNoDataValue())
    feet = raw / 0.3048
    # One scale across all tiles and both models, including overzoomed views.
    colors = [(28, 82, 135), (50, 157, 159), (159, 193, 122),
              (243, 212, 129), (185, 108, 65), (249, 238, 217)]
    target = gdal.GetDriverByName("MEM").Create("", 256, 256, 4)
    for i, channel in enumerate(zip(*colors), 1):
        target.GetRasterBand(i).WriteArray(np.interp(feet, [220, 240, 260, 280, 300, 320], channel))
    target.GetRasterBand(4).WriteArray(valid.astype("uint8") * 255)
    target.GetRasterBand(4).SetColorInterpretation(gdal.GCI_AlphaBand)
    return target


@lru_cache(maxsize=384)
def render(layer, z, x, y):
    with SLOTS:
        dem = layer in ("ground", "surface")
        if layer == "context":
            # The sharper export replaces the center of the wider regional photo.
            sources = [str(ROOT / "context.tif"), str(ROOT / "nearby.tif")]
        else:
            sources = [str(ROOT / FILES[layer])]
        image = gdal.Warp("", sources, format="MEM",
                          outputBounds=tile_bounds(z, x, y), dstSRS="EPSG:3857",
                          width=256, height=256, resampleAlg="bilinear",
                          dstAlpha=not dem, dstNodata=-9999 if dem else None)
        if dem:
            image = elevation(image)
        name = f"/vsimem/{uuid4().hex}.png"
        try:
            gdal.Translate(name, image, format="PNG", creationOptions=["ZLEVEL=2"])
            f = gdal.VSIFOpenL(name, "rb")
            try:
                return bytes(gdal.VSIFReadL(1, gdal.VSIStatL(name).size, f))
            finally:
                gdal.VSIFCloseL(f)
        finally:
            gdal.Unlink(name)


def handle(request, path):
    try:
        if path == "/api/map/info":
            return request.reply(200, "application/json", info())
        match = re.fullmatch(r"/api/map/(drone|aerial|ground|surface|context)/(\d{2})/(\d{1,7})/(\d{1,7})\.png", path)
        if match:
            layer, *xyz = match.groups()
            xyz = tuple(map(int, xyz))
            if in_survey(*xyz, context=layer == "context") and (layer != "context" or xyz[0] <= 17):
                return request.reply(200, "image/png", render(layer, *xyz))
        return request.send_error(404)
    except (OSError, RuntimeError, ValueError, KeyError, IndexError):
        return request.send_error(503, "Map data unavailable")


if __name__ == "__main__":
    prepare()
