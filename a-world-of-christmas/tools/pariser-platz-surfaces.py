#!/usr/bin/env python3
"""Read the selected Berlin LoD2 buildings from the two original CityGML ZIPs."""
import json
import sys
import xml.etree.ElementTree as ET
from zipfile import ZipFile

GML = '{http://www.opengis.net/gml}'
BLDG = '{http://www.opengis.net/citygml/building/1.0}'
# Skip the block representing the central Gate (drawn in the app) and overlapping
# small records on its two wings. Coordinates are ETRS89 / UTM zone 33N metres.
SKIP = {'DEBE01YYK0001xqy', 'DEBE01YYK0000APP', 'DEBE01YYK00008CG'}
ORIGIN = (389949, 5819692, 34.8)
SCALE = 0.67


def ring(element):
    p = element.find('.//' + GML + 'posList')
    if p is None or not p.text:
        return []
    coords = list(map(float, p.text.split()))
    points = []
    for e, n, h in zip(coords[::3], coords[1::3], coords[2::3]):
        point = [(n - ORIGIN[1]) * SCALE, (h - ORIGIN[2]) * SCALE, (e - ORIGIN[0]) * SCALE]
        if not points or point != points[-1]:
            points.append(point)
    return points[:-1] if len(points) > 1 and points[0] == points[-1] else points


def buildings(path):
    with ZipFile(path) as archive:
        (name,) = [name for name in archive.namelist() if name.endswith(('.xml', '.gml'))]
        with archive.open(name) as source:
            for _, member in ET.iterparse(source, events=('end',)):
                if not member.tag.endswith('}cityObjectMember'):
                    continue
                feature = member[0]
                id_ = feature.get(GML + 'id')
                if feature.tag == BLDG + 'Building' and id_ not in SKIP:
                    faces = []
                    for kind in ('WallSurface', 'RoofSurface'):
                        for surface in feature.iter(BLDG + kind):
                            for polygon in surface.iter(GML + 'Polygon'):
                                outer = polygon.find(GML + 'exterior')
                                if outer is not None:
                                    points = ring(outer)
                                    if len(points) >= 3:
                                        holes = [r for x in polygon.findall(GML + 'interior') if len(r := ring(x)) >= 3]
                                        faces.append([kind == 'RoofSurface', points, holes])
                    points = [p for _, outer, _ in faces for p in outer]
                    if points:
                        x, y, z = zip(*points)
                        # Keep full buildings intersecting a compact square-centred crop.
                        if (min(x) < 70 and max(x) > -38 and min(z) < 137 and max(z) > -46
                                and max(y) - min(y) > 4):
                            yield id_, faces
                member.clear()


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit('Usage: pariser-platz-surfaces.py LoD2_389_5819.zip LoD2_390_5819.zip')
    json.dump(dict(sorted(item for path in sys.argv[1:] for item in buildings(path))), sys.stdout)
