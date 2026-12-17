#!/usr/bin/env python3
"""Clip Hamburg LoD3.0-HH CityGML tiles to a bounding box.

Streams each tile line by line, keeps every <core:cityObjectMember> whose 2D
bounding-box centre lies inside the clip box, drops duplicates (same gml:id, or
identical geometry under another ID, as happens at the seams between the LGV
"Area" packages) and writes one CityGML file with the original header and a
recomputed gml:Envelope. Object XML is copied verbatim.

Usage:
  clip_citygml.py OUT.gml MINX MINY MAXX MAXY TILE.gml [TILE.gml ...]
Coordinates are EPSG:25832 (ETRS89 / UTM 32N), heights DHHN2016.
"""
import re
import sys

ID_RE = re.compile(r'gml:id="([^"]+)"')
POS_RE = re.compile(r"<gml:posList[^>]*>([^<]*)</gml:posList>|<gml:pos[^>]*>([^<]*)</gml:pos>")


def members(path):
    """Yield (header_lines, None) once, then (member_text, None) per object."""
    header, buf, inside = [], [], False
    with open(path, encoding="utf-8") as fh:
        for line in fh:
            s = line.strip()
            if not inside:
                if s.startswith("<core:cityObjectMember"):
                    inside, buf = True, [line]
                    if s.endswith("</core:cityObjectMember>"):
                        inside = False
                        yield "member", "".join(buf)
                elif header is not None:
                    header.append(line)
                    if s.startswith("</gml:boundedBy>"):
                        yield "header", "".join(header)
                        header = None
            else:
                buf.append(line)
                if s.startswith("</core:cityObjectMember>"):
                    inside = False
                    yield "member", "".join(buf)


def geometry(text):
    """Return (3D bbox, signature); signature = set of vertices rounded to 1 cm."""
    xs, ys, zs = [], [], []
    for m in POS_RE.finditer(text):
        v = (m.group(1) or m.group(2)).split()
        xs += map(float, v[0::3]); ys += map(float, v[1::3]); zs += map(float, v[2::3])
    if not xs:
        return None, None
    sig = frozenset((round(x, 2), round(y, 2), round(z, 2)) for x, y, z in zip(xs, ys, zs))
    return (min(xs), min(ys), min(zs), max(xs), max(ys), max(zs)), sig


def main():
    out, minx, miny, maxx, maxy, *tiles = sys.argv[1:]
    minx, miny, maxx, maxy = map(float, (minx, miny, maxx, maxy))
    header, kept, seen, shapes, dropped = None, [], set(), set(), 0
    env = [float("inf")] * 3 + [float("-inf")] * 3
    for tile in tiles:
        for kind, text in members(tile):
            if kind == "header":
                header = header or text
                continue
            m = ID_RE.search(text)
            oid = m.group(1) if m else None
            if oid in seen:
                continue
            bb, sig = geometry(text)
            if not bb:
                continue
            cx, cy = (bb[0] + bb[3]) / 2, (bb[1] + bb[4]) / 2
            if minx <= cx <= maxx and miny <= cy <= maxy:
                # Same object exported twice under different IDs (area seams).
                if sig in shapes:
                    dropped += 1
                    continue
                seen.add(oid)
                shapes.add(sig)
                kept.append(text)
                env = [min(env[i], bb[i]) for i in range(3)] + [max(env[i], bb[i]) for i in range(3, 6)]
    if header is None:
        sys.exit("no CityGML header found")
    header = re.sub(r"<gml:lowerCorner>[^<]*</gml:lowerCorner>",
                    "<gml:lowerCorner>%.3f %.3f %.3f</gml:lowerCorner>" % tuple(env[:3]), header)
    header = re.sub(r"<gml:upperCorner>[^<]*</gml:upperCorner>",
                    "<gml:upperCorner>%.3f %.3f %.3f</gml:upperCorner>" % tuple(env[3:]), header)
    with open(out, "w", encoding="utf-8") as fh:
        fh.write(header)
        fh.writelines(kept)
        fh.write("</core:CityModel>\n")
    print(f"{len(kept)} objects ({dropped} geometric duplicates dropped) -> {out}; envelope {env}")


if __name__ == "__main__":
    main()
