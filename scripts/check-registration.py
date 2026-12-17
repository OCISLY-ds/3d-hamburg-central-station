"""Cross-check exported terrain and, optionally, the matching local OSM extract.

Run from the root with Python, rasterio, numpy and (for OSM) pyproj.
"""
import json
import subprocess
import sys
import xml.etree.ElementTree as ET
from math import cos, sin, dist
from pathlib import Path

import numpy as np
import rasterio

def model():
    cmd = """
        import {frame} from './src/core/lod3-frame.js'
        import {grid} from './src/core/terrain-grid.js'
        import {paths} from './src/model.js'
        console.log(JSON.stringify({frame,grid,nodes:paths.nodes,edges:paths.edges}))
    """
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', cmd]))

def check_grid(grid):
    clip = Path('data/hauptbahnhof/hbf_dgm1_2022_800m')
    with rasterio.open(clip.with_suffix('.tif')) as tif:
        assert tif.crs.to_epsg() == 25832
        assert tif.transform.a == 1 and tif.transform.e == -1
        assert tif.transform.b == tif.transform.d == 0
        data = tif.read(1)
        xyz = np.loadtxt(clip.with_suffix('.xyz')).reshape(*data.shape, 3)
        x, y = tif.xy(0, 0)
        assert np.all(xyz[:, :, 0] == x + np.arange(tif.width))
        assert np.all(xyz[:, :, 1] == (y - np.arange(tif.height))[:, None])
        delta = np.max(np.abs(xyz[:, :, 2] - data))
        assert delta < 1e-6
        col, row, n = int(grid['x0'] - x), int(y - grid['y0']), grid['size']
        sample = data[row:row+n, col:col+n]
        exported = np.fromfile('public/lod3/ground.cm', dtype='<i2').reshape(n, n)
        keep = exported != grid['missing']
        assert np.all(sample[keep] != tif.nodata)
        assert np.array_equal(exported[keep], np.rint(sample[keep]*100))
        print(f'{data.size} raster/XYZ pairs, max difference {delta:.3g} m, {keep.sum()} exported heights match')

def check_osm(path, project):
    from pyproj import Transformer
    transform = Transformer.from_crs(4326, 25832, always_xy=True)
    f = project['frame']
    c, s = cos(f['angle']), sin(f['angle'])
    root = ET.parse(path)
    nodes = {n.get('id'): n for n in root.iter('node')}
    ways = {int(w.get('id')): w for w in root.iter('way')}

    def point(node_id):
        n = nodes[str(node_id)]
        e, north = transform.transform(float(n.get('lon')), float(n.get('lat')))
        dx, dy = e - f['east'], north - f['north']
        return c*dx+s*dy, s*dx-c*dy+f['zOffset']

    def points(way_id):
        return [point(n.get('ref')) for n in ways[way_id].iter('nd')]

    # Coordinates are rounded to centimetres in the model.
    def close(a, b):
        assert dist(a, b) < .008, (a, b)

    roads = json.loads(Path('src/city/streets.json').read_text())
    context = json.loads(Path('src/city/street-context.json').read_text())
    for bridge, ring in context['bridges'].items():
        pts = points(int(bridge))
        assert len(pts) == len(ring)
        for a, b in zip(pts, ring):
            close(a, b)
    roads += context['streets']
    for road in roads:
        pts = points(road['id'])
        assert len(pts) == len(road['points'])
        for a, b in zip(pts, road['points']):
            close(a, b)

    xz = {name: (x, z) for name, (x, y, z) in project['nodes'].items()}
    lifts = {1000963: 1040443943, 1000964: 1040426825, 951436: 4351224000, 2789: 6430782773}
    checked = set()
    for e in project['edges']:
        ref = e['ref']
        if e['type'] == 'lift' and ref in lifts:
            for name in [e['a'], e['b']]:
                close(xz[name], point(lifts[ref]))
            checked.add(ref)
    assert checked == lifts.keys()
    flights = [name[1:] for name, (_, z) in xz.items()
               if name.startswith('f') and name[1:].isdigit() and z < -85]
    for ref in flights:
        pts = points(int(ref))
        # OSM ways can run in either direction.
        a, b = xz['f'+ref], xz['t'+ref]
        if dist(a, pts[-1]) < dist(a, pts[0]):
            pts.reverse()
        close(a, pts[0])
        close(b, pts[-1])
    assert len(flights) == 20
    print(f"{len(roads)} street ways, {len(context['bridges'])} bridges, {len(lifts)} lift shafts and {len(flights)} Nord flights match the extract")

if __name__ == '__main__':
    project = model()
    check_grid(project['grid'])
    if len(sys.argv) > 1:
        check_osm(sys.argv[1], project)
