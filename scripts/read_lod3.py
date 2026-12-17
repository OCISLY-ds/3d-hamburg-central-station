"""Stream the LGV clip's explicit polygons, including rings and installations."""
from xml.etree import ElementTree as ET
import json
import sys

gml = "{http://www.opengis.net/gml}"
bldg = "{http://www.opengis.net/citygml/building/2.0}"
surfaces = {"WallSurface", "RoofSurface", "GroundSurface",
            "OuterFloorSurface", "OuterCeilingSurface"}

def ring(element):
    pos = element.find(f"{gml}LinearRing/{gml}posList")
    values = list(map(float, pos.text.split()))
    if len(values) % 3 or values[:3] != values[-3:]:
        raise ValueError("Expected closed 3D ring")
    return values[:-3]

for _, element in ET.iterparse(sys.argv[1]):
    if element.tag == gml+"Envelope":
        if element.get("srsName") != "EPSG:25832" or element.get("srsDimension") != "3":
            raise ValueError("Expected a Hamburg EPSG:25832 clip in metres")
    if element.tag != bldg+"Building":
        continue
    faces = []
    # lod3Solid references the same faces via xlink. Do not emit them twice.
    for surface in element.iter():
        kind = surface.tag.split("}")[-1]
        if kind not in surfaces:
            continue
        for polygon in surface.iter(gml+"Polygon"):
            outer = ring(polygon.find(gml+"exterior"))
            holes = [ring(e) for e in polygon.findall(gml+"interior")]
            faces.append([kind, outer, *holes])
    if len(faces) != len(element.findall(f".//{gml}Polygon")):
        raise ValueError("Unsupported polygon container")
    print(json.dumps([element.get(gml+"id"), faces], separators=(',', ':')))
    element.clear()
