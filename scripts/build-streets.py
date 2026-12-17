"""Reproject a local OSM extract into station metres. Requires pyproj.
Usage: python3 scripts/build-streets.py path/to/map.osm
"""
import json
import subprocess
import sys
import xml.etree.ElementTree as ET
from math import cos, sin
from pathlib import Path
from pyproj import Transformer

# Connected way chains. Widths here are estimates, in metres per lane.
# No Wallringtunnel, indoor footways or underground access roads.
chains = [
    ('Glockengießerwall', 3.2, [186821036]),
    ('Glockengießerwall', 3.2, [142944333, 186821032, 186821035]),
    ('Steintorwall', 3.2, [607493309, 142944473]),
    ('Steintorwall', 3.2, [142944477, 187761803, 609039943]),
    ('Steintorwall', 3.2, [142944485]),
    ('Mönckebergstraße', 3.3, [477775457, 477775458, 1494559033, 572210282]),
    ('Steintordamm', 3.2, [607493308, 31009399, 477932759, 1444409678, 572210277, 142944469, 33041278]),
    ('Steintordamm', 4, [78797022, 477932757]),
    ('Steintorplatz', 3.2, [143586365]),
    ('Steintorplatz', 4, [27805057, 572210306]),
    ('Steintorplatz', 4, [43665995, 78797046]),
    ('Kirchenallee', 3.2, [41862250, 561587867, 1462364536, 41871543, 78797028]),
    ('Kirchenallee', 3.2, [78797055, 572210297, 41862251, 1163932696, 572210290, 572210293]),
    ('Taxi', 5.2, [561587868, 568344277]),
    ('Heidi-Kabel-Platz', 5.5, [991669262, 991669263]),
    ('Hachmannplatz', 4.6, [28686940]),
    ('Service', 5, [28665128]),
    ('Service', 4.7, [28665127, 98820829, 28673859]),
    ('Service', 4.7, [28665125]),
]
frame = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
    "import {frame} from './src/core/lod3-frame.js'; console.log(JSON.stringify(frame))"]))
c, s = cos(frame['angle']), sin(frame['angle'])
project = Transformer.from_crs(4326, 25832, always_xy=True)

def point(n):
    e, north = project.transform(float(n.get('lon')), float(n.get('lat')))
    x, y = e - frame['east'], north - frame['north']
    return [round(c*x+s*y, 2), round(s*x-c*y+frame['zOffset'], 2)]

root = ET.parse(sys.argv[1])
nodes = {n.get('id'): n for n in root.iter('node')}
ways = {int(w.get('id')): w for w in root.iter('way')}
out = []
for name, width, ids in chains:
    for wid in ids:
        w = ways[wid]
        tags = {t.get('k'): t.get('v') for t in w.iter('tag')}
        assert tags.get('highway') and tags.get('tunnel') != 'yes'
        pts = [point(nodes[n.get('ref')]) for n in w.iter('nd')]
        out.append(dict(id=wid, name=name, lanes=int(tags.get('lanes', 1)),
                        width=width, points=pts))
Path('src/city/streets.json').write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False,
    separators=(',', ':')) for r in out)+'\n]\n')

# Outer streets give context to the 512 m terrain square. Preserve the
# bridge footprints separately, since DGM returns there can be interpolated.
def outline(way):
    return [point(nodes[n.get('ref')]) for n in way.iter('nd')]

bridges = {wid: outline(ways[wid]) for wid in [370466206, 370466210, 370466212, 370466221]}
context = []
primary = {'primary', 'secondary', 'tertiary', 'trunk'}
classes = primary | {kind+'_link' for kind in primary} | {
    'residential', 'living_street', 'unclassified', 'busway'}
existing = {w['id'] for w in out}
for wid, w in ways.items():
    if wid in existing:
        continue
    tags = {t.get('k'): t.get('v') for t in w.iter('tag')}
    kind = tags.get('highway')
    if kind not in classes or tags.get('area') == 'yes' or tags.get('tunnel', 'no') != 'no':
        continue
    if tags.get('location') == 'underground' or tags.get('layer', '0').startswith('-'):
        continue
    pts = outline(w)
    if not any(abs(c*x+s*(z-frame['zOffset'])-5.81) < 265 and
               abs(s*x-c*(z-frame['zOffset'])-22.29) < 265 for x, z in pts):
        continue
    lanes = int(tags.get('lanes', 1 if tags.get('oneway') == 'yes' else 2))
    context.append(dict(id=wid, name=tags.get('name', ''), lanes=lanes,
                        width=3.2 if kind in primary else 2.8, points=pts))
Path('src/city/street-context.json').write_text(json.dumps(dict(bridges=bridges, streets=context),
    ensure_ascii=False, separators=(',', ':')).replace('},{', '},\n{')+'\n')
print(len(out), 'station ways,', len(context), 'outer ways,', len(bridges), 'bridges')
