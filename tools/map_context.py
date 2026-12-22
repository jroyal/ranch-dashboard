"""Download two regional USGS orthoimages for the private preview."""
import json
import math
from urllib.parse import urlencode
from urllib.request import urlopen
from osgeo import gdal

from map_tiles import ROOT, info

ENDPOINT = "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export"


def prepare_context(radius, grid, name):
    (south, west), (north, east) = json.loads(info())["bounds"]
    # Snap the center to a regional grid. Only this broad extent goes to USGS.
    x = round(math.radians((west + east) / 2) * 6378137 / grid) * grid
    y = round(math.asinh(math.tan(math.radians((south+north)/2))) * 6378137 / grid) * grid
    bounds = [x-radius, y-radius, x+radius, y+radius]
    params = urlencode(dict(bbox=",".join(map(str, bounds)), bboxSR=3857, imageSR=3857,
                            size="4096,4096", format="jpg", f="image"))
    with urlopen(ENDPOINT+"?"+params, timeout=70) as response:
        data = response.read()
    if not data.startswith(b"\xff\xd8"):
        raise ValueError("USGS did not return a JPEG")
    gdal.FileFromMemBuffer("/vsimem/regional.jpg", data)
    source = gdal.Open("/vsimem/regional.jpg")
    if (source.RasterXSize, source.RasterYSize) != (4096,4096):
        raise ValueError("Unexpected USGS export size")
    temp = ROOT / "context.tmp.tif"
    gdal.Translate(str(temp), source, format="COG", outputSRS="EPSG:3857",
                   outputBounds=[bounds[0],bounds[3],bounds[2],bounds[1]],
                   creationOptions=["COMPRESS=JPEG", "QUALITY=92"])
    temp.replace(ROOT / name)


if __name__ == "__main__":
    if not (ROOT / "context.tif").exists():
        prepare_context(8000, 2000, "context.tif")
    prepare_context(2800, 500, "nearby.tif")
