#!/usr/bin/env python3
"""Übernimmt Möbel und Materialien (Poly Haven, CC0) aus dem npm-Paket fitout-assets als GLB-Dateien.
Aufruf: python3 -I scripts/assets/kit.py <ordner fitout-assets/package> <zielordner>"""
import base64, os, re, sys
S, O = sys.argv[1], sys.argv[2]
MAT = 'floor.oak floor.terrazzo floor.stone floor.concrete wall.oak wall.walnut wall.plaster-white wall.concrete wall.stone fabric.boucle'.split()
OBJ = 'plant.floor-tall plant.floor-02 plant.table decor.books decor.vase-ceramic decor.vase-tall light.pendant-modern sofa.two-seat'.split()
for d, l in (('mat', MAT), ('moebel', OBJ)):
    os.makedirs(f'{O}/{d}', exist_ok=True)
    for n in l:
        b = base64.b64decode(re.search(r'"([A-Za-z0-9+/=]+)"', open(f'{S}/models/{n}.js').read()).group(1)); assert b[:4] == b'glTF'
        open(f'{O}/{d}/{n}.glb', 'wb').write(b); print(d, n, len(b) // 1024, 'KB')
