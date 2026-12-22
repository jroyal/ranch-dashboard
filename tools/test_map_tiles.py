import unittest
from unittest.mock import Mock, patch

import numpy as np
from osgeo import gdal

import map_tiles


class MapTests(unittest.TestCase):
    def test_bounds_reject_unrelated_tiles(self):
        with patch.object(map_tiles, "info", return_value=b'{"bounds":[[-0.01,-0.01],[0.01,0.01]]}'):
            self.assertTrue(map_tiles.in_survey(16, 32768, 32768))
            self.assertFalse(map_tiles.in_survey(16, 0, 0))
            self.assertFalse(map_tiles.in_survey(30, 0, 0))
            self.assertFalse(map_tiles.in_survey(16, 32775, 32768))
            self.assertTrue(map_tiles.in_survey(16, 32775, 32768, context=True))
            self.assertFalse(map_tiles.in_survey(16, 0, 0, context=True))

    def test_unknown_source_cannot_read_files(self):
        reply = Mock()
        map_tiles.handle(reply, "/api/map/../../.env")
        reply.send_error.assert_called_once_with(404)

    def test_elevation_converts_meters_to_feet_and_masks_missing_pixels(self):
        source = gdal.GetDriverByName("MEM").Create("", 256, 256, 1, gdal.GDT_Float32)
        band = source.GetRasterBand(1)
        band.SetNoDataValue(-9999)
        values = np.full((256, 256), 260 * 0.3048)
        values[0, 0] = -9999
        band.WriteArray(values)
        pixels = map_tiles.elevation(source).ReadAsArray()
        self.assertEqual(pixels[3, 0, 0], 0)
        np.testing.assert_allclose(pixels[:, 10, 10], [159, 193, 122, 255], atol=1)


if __name__ == "__main__":
    unittest.main()
