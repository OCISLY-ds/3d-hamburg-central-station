#!/usr/bin/env python3
"""Mosaic and clip Hamburg DGM1 GeoTIFF tiles to a bounding box.

Writes a compressed GeoTIFF and, alongside it, an ASCII XYZ file (pixel
centres, "x y z" per line, same layout LGV uses for its XYZ downloads).

Usage:
  clip_dgm.py OUT.tif MINX MINY MAXX MAXY TILE.tif [TILE.tif ...]
Coordinates are EPSG:25832; the box should be on whole metres for a 1 m grid.
Requires: rasterio, numpy.
"""
import sys

import numpy as np
import rasterio
from rasterio.transform import from_origin

NODATA = np.float32(-9999.0)


def main():
    out, minx, miny, maxx, maxy, *tiles = sys.argv[1:]
    minx, miny, maxx, maxy = map(float, (minx, miny, maxx, maxy))
    with rasterio.open(tiles[0]) as s0:
        res = s0.res[0]
        profile = s0.profile
    width, height = round((maxx - minx) / res), round((maxy - miny) / res)
    band = np.full((height, width), NODATA, dtype=np.float32)

    # Tiles share one grid, so each is pasted at an integer pixel offset.
    # (rasterio.merge mishandles LGV's nodata of -3.4e38 and returns zeros.)
    for t in tiles:
        with rasterio.open(t) as s:
            assert s.res[0] == res and s.crs == profile["crs"], t
            a = s.read(1)
            a = np.where(a == s.nodata, NODATA, a) if s.nodata is not None else a
            col0 = round((s.bounds.left - minx) / res)
            row0 = round((maxy - s.bounds.top) / res)
            r0, r1 = max(row0, 0), min(row0 + s.height, height)
            c0, c1 = max(col0, 0), min(col0 + s.width, width)
            if r0 < r1 and c0 < c1:
                band[r0:r1, c0:c1] = a[r0 - row0:r1 - row0, c0 - col0:c1 - col0]

    transform = from_origin(minx, maxy, res, res)
    profile.update(height=height, width=width, transform=transform, dtype="float32", nodata=float(NODATA),
                   compress="deflate", predictor=3, tiled=True, blockxsize=256, blockysize=256)

    with rasterio.open(out, "w", **profile) as dst:
        dst.write(band, 1)

    valid = band != NODATA
    rows, cols = np.nonzero(valid)
    xs, ys = rasterio.transform.xy(transform, rows, cols)  # pixel centres
    xyz = out.rsplit(".", 1)[0] + ".xyz"
    np.savetxt(xyz, np.column_stack([xs, ys, band[rows, cols]]), fmt="%.2f %.2f %.2f")

    print(f"{band.shape[1]}x{band.shape[0]} px, origin {transform.c:.2f} {transform.f:.2f}, "
          f"z {band[valid].min():.2f}..{band[valid].max():.2f}, nodata px {int((~valid).sum())}")
    print(f"-> {out}\n-> {xyz}")


if __name__ == "__main__":
    main()
