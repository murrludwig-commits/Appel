#!/usr/bin/env python3
"""Baut die Kunden und Mitarbeiter des Stores aus den gemeinfreien MakeHuman-Daten (CC0).

Aufruf: python3 -I scripts/assets/people.py <ordner-mit-base.pack> <zielordner> [name ...]
Jede Figur wird aus Grundkörper, Formzielen, Kleidung, Haaren und Haut zusammengesetzt und als GLB
mit 25 Knochen, zwei Gesichtsformen (Lächeln, Blinzeln) und WebP-Texturen gespeichert.
Alle Knochen haben in der Ruhelage keine Drehung: Drehungen beziehen sich dadurch direkt auf die Körperachsen.
"""
import gzip, io, json, struct, sys, os
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
DT = {'Uint32Array': '<u4', 'Float32Array': '<f4', 'Uint8Array': 'u1', 'Uint16Array': '<u2', 'Int16Array': '<i2', 'Int32Array': '<i4', 'Int8Array': 'i1'}

def pack(f):
    d = gzip.decompress(open(SRC + f, 'rb').read()); n = struct.unpack('<I', d[4:8])[0]
    h = json.loads(d[8:8 + n]); o = (8 + n + 3) // 4 * 4
    return h['meta'], {a['name']: np.frombuffer(d, DT[a['type']], a['length'], o + a['offset']) for a in h['arrays']}

BM, BA = pack('base.pack'); TM, TA = pack('targets.pack')
BASE = BA['positions'].reshape(-1, 3).astype(np.float64); NB = len(BASE)
FV = BA['faceVerts'].reshape(-1, 4).astype(int); FU = BA['faceUVs'].reshape(-1, 4).astype(int); UV = BA['uvs'].reshape(-1, 2)

def target(name):
    o, n, k = TM['targets'][name]; s = slice(o, o + n); idx = np.cumsum(TA['idx'][s].astype(np.int64))
    def ax(a):
        v = (TA[a + 'lo'][s].astype(np.uint16) | (TA[a + 'hi'][s].astype(np.uint16) << 8)).astype(np.int16)
        return np.cumsum(v.astype(np.int64)) * k if DELTA else v * k
    return idx, np.stack([ax('x'), ax('y'), ax('z')], 1)
DELTA = True  # Werte sind fortlaufend addiert gespeichert

# Zielskelett: Name -> (Elternknochen, MakeHuman-Knochen für die Lage)
RIG = [('root', None, 'root'), ('spine1', 'root', 'spine04'), ('spine2', 'spine1', 'spine02'), ('neck', 'spine2', 'neck01'), ('head', 'neck', 'head')]
for s in 'LR':
    RIG += [(f'clav{s}', 'spine2', f'clavicle.{s}'), (f'arm{s}', f'clav{s}', f'upperarm01.{s}'), (f'fore{s}', f'arm{s}', f'lowerarm01.{s}'), (f'hand{s}', f'fore{s}', f'wrist.{s}'), (f'fing{s}', f'hand{s}', f'finger3-1.{s}'),
            (f'leg{s}', 'root', f'upperleg01.{s}'), (f'shin{s}', f'leg{s}', f'lowerleg01.{s}'), (f'foot{s}', f'shin{s}', f'foot.{s}'), (f'toe{s}', f'foot{s}', f'toe1-1.{s}'), (f'eye{s}', 'head', f'eye.{s}')]
RN = [r[0] for r in RIG]; PAR = {b['name']: b['parent'] for b in BM['bones']}
def mapbone(b):
    s = b[-1] if b[-2:] in ('.L', '.R') else ''
    while b:
        if b.startswith('finger1'): return RN.index('hand' + s)
        if b.startswith('finger'): return RN.index('fing' + s)
        if b.startswith('metacarpal') or b.startswith('wrist'): return RN.index('hand' + s)
        if b.startswith('toe'): return RN.index('toe' + s)
        for k, v in (('eye.', 'eye'), ('foot', 'foot'), ('lowerleg', 'shin'), ('upperleg', 'leg'), ('lowerarm', 'fore'), ('upperarm', 'arm'), ('shoulder', 'clav'), ('clavicle', 'clav')):
            if b.startswith(k): return RN.index(v + s)
        if b == 'head': return RN.index('head')
        if b.startswith('neck'): return RN.index('neck')
        if b in ('spine01', 'spine02') or b.startswith('breast'): return RN.index('spine2')
        if b in ('spine03', 'spine04'): return RN.index('spine1')
        if b in ('spine05', 'root') or b.startswith('pelvis'): return RN.index('root')
        b = PAR.get(b)
    return 0
BMAP = np.array([mapbone(b['name']) for b in BM['bones']])
W = np.zeros((NB, len(RIG))); wo = BA['wOff']; np.add.at(W, (np.repeat(np.arange(NB), np.diff(wo)), BMAP[BA['wBone']]), BA['wVal']); W /= np.maximum(W.sum(1, keepdims=True), 1e-9)

def shape(p):
    v = BASE.copy()
    def add(n, k):
        if k and n in TM['targets']: i, d = target(n); v[i] += d * k
        elif k: raise SystemExit('Formziel fehlt: ' + n)
    g, age = p['sex'], p.get('age', 0.0)                                   # age 0 jung, 1 alt
    mus, wei, hei = p.get('muscle', .5), p.get('weight', .5), p.get('height', .5)
    def tri(x, lo, mid, hi): return [(lo, max(0, 1 - 2 * x)), (mid, 1 - abs(2 * x - 1)), (hi, max(0, 2 * x - 1))]
    for a, ka in (('young', 1 - age), ('old', age)):
        for r, kr in p['race'].items(): add(f'macrodetails/{r}-{g}-{a}', kr * ka)
        for m, km in tri(mus, 'minmuscle', 'averagemuscle', 'maxmuscle'):
            for w, kw in tri(wei, 'minweight', 'averageweight', 'maxweight'):
                k = ka * km * kw
                if k: add(f'macrodetails/universal-{g}-{a}-{m}-{w}', k)
                h = 2 * hei - 1
                if k and h: add(f'macrodetails/height/{g}-{a}-{m}-{w}-' + ('maxheight' if h > 0 else 'minheight'), k * abs(h))
                n = f'macrodetails/proportions/{g}-{a}-{m}-{w}-idealproportions'
                if k and n in TM['targets']: add(n, k * p.get('ideal', .5))
    for n, k in p.get('face', {}).items(): add(n, k)
    return v

def smile_blink(v, race):
    def col(names):
        o = np.zeros_like(v)
        for n, k in names:
            i, d = target(f'expression/units/{race}/{n}'); o[i] += d * k
        return o
    return [col([('mouth-corner-puller', 1)]), col([('eye-left-closure', 1), ('eye-right-closure', 1)])]

def proxy(kind, id_, v):
    m, a = pack(f'proxies/{kind}_{id_}.pack'); r = a['refs'].reshape(-1, 3).astype(int); w = a['weights'].reshape(-1, 3); o = a['offsets'].reshape(-1, 3)
    sc = np.array([abs(v[q[0], i] - v[q[1], i]) / q[2] for i, q in enumerate(m['scale'])])
    pos = (v[r] * w[..., None]).sum(1) + o * sc; bw = (W[r] * np.abs(w)[..., None]).sum(1); bw /= np.maximum(bw.sum(1, keepdims=True), 1e-9)
    f = a['faceVerts'].reshape(-1, 4).astype(int); u = a['faceUVs'].reshape(-1, 4).astype(int); s = a['faceSizes']
    return dict(meta=m, pos=pos, w=bw, f=f, u=u, s=s, uv=a['uvs'].reshape(-1, 2), dele=a['deleteVerts'].astype(int), r=r, rw=w)

def tris(f, u, s=None):
    t = [f[:, [0, 1, 2]], f[:, [0, 2, 3]]]; q = [u[:, [0, 1, 2]], u[:, [0, 2, 3]]]; t, q = np.concatenate(t), np.concatenate(q)
    ok = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 2] != t[:, 0]); return t[ok], q[ok]

def normals(v, t):
    n = np.zeros_like(v); fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    for i in range(3): np.add.at(n, t[:, i], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)

def prim(pos, t, tu, uv, w, morph=None, nt=None):
    """Punkte je (Lage, UV) zusammenfassen und in glTF-Felder umrechnen."""
    n = normals(pos, t if nt is None else nt); key = t.reshape(-1).astype(np.int64) * 1000003 + tu.reshape(-1); _, first, inv = np.unique(key, return_index=True, return_inverse=True)
    vi, ui = t.reshape(-1)[first], tu.reshape(-1)[first]; tw = np.argsort(-w[vi], 1)[:, :4]; ww = np.take_along_axis(w[vi], tw, 1); ww /= ww.sum(1, keepdims=True)
    q = np.round(ww * 255).astype(int); q[:, 0] += 255 - q.sum(1); u = uv[ui].copy(); u[:, 1] = 1 - u[:, 1]
    return dict(P=pos[vi], N=n[vi], U=u, J=tw, W=q, I=inv.reshape(-1), M=[m[vi] for m in (morph or [])], vi=vi)

def img(path, size, fn=None, q=82):
    im = Image.open(SRC + 'textures/' + path); im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB')
    if fn: im = fn(im)
    if max(im.size) > size: k = size / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, alpha_quality=88); return b.getvalue()

def tint(rgb, keep=.0, gain=1.0):
    """Färbt eine Textur ein und behält ihre Helligkeitsstruktur."""
    def f(im):
        a = np.asarray(im).astype(np.float32); l = a[..., :3].mean(-1, keepdims=True); al = a[..., 3:] if a.shape[-1] == 4 else None
        ref = np.average(l, weights=al if al is not None else None); c = np.array(rgb, np.float32) * np.clip(l / max(ref, 1), 0, 2.2) ** .85 * gain
        o = np.clip(a[..., :3] * keep + c * (1 - keep), 0, 255); return Image.fromarray(np.concatenate([o] + ([al] if al is not None else []), -1).astype(np.uint8))
    return f
def shirt(col, jeans, fem):
    """Ersetzt Oberteil samt Aufdruck durch einfarbigen Stoff und tönt die Jeans (nur für die T-Shirt-Vorlagen)."""
    def f(im):
        a = np.asarray(im.convert('RGB')).astype(np.float32); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w] / h
        top = (y < .425) | (x > .72) if fem else y < .4125
        cut = a[int(.12 * h):int(.3 * h), int(.1 * w):int(.3 * w)].mean(-1); cut = cut / cut.mean(); cut = np.concatenate([cut, cut[::-1]]); cut = np.concatenate([cut, cut[:, ::-1]], 1)
        cloth = np.tile(cut, (h // cut.shape[0] + 1, w // cut.shape[1] + 1))[:h, :w, None] * np.array(hexc(col), np.float32)
        l = np.minimum(a.mean(-1, keepdims=True), 235 if jeans is None else 170); leg = a if jeans is None else np.array(hexc(jeans), np.float32) * np.where(l > 165, 1.1, (l / 110) ** .7)
        return Image.fromarray(np.clip(np.where(top[..., None], cloth, leg), 0, 255).astype(np.uint8))
    return f
def hexc(h): return [int(h[i:i + 2], 16) for i in (1, 3, 5)]

class GLB:
    def __init__(s): s.b = bytearray(); s.v = []; s.a = []; s.im = []; s.tx = []; s.mt = []
    def view(s, d, t=None, stride=None):
        while len(s.b) % 4: s.b.append(0)
        s.v.append({'buffer': 0, 'byteOffset': len(s.b), 'byteLength': len(d), **({'target': t} if t else {}), **({'byteStride': stride} if stride else {})}); s.b += d; return len(s.v) - 1
    def acc(s, arr, ct, ty, norm=False, t=34962, mm=False, stride=None):
        d = arr.tobytes(); s.a.append({'bufferView': s.view(d, t, stride), 'componentType': ct, 'count': len(arr), 'type': ty, **({'normalized': True} if norm else {}), **({'min': arr[:, :3].min(0).tolist(), 'max': arr[:, :3].max(0).tolist()} if mm else {})}); return len(s.a) - 1
    def tex(s, d): s.im.append({'bufferView': s.view(d), 'mimeType': 'image/webp'}); s.tx.append({'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': len(s.im) - 1}}}); return len(s.tx) - 1

def build(name, p):
    v = shape(p); race = max(p['race'], key=p['race'].get); mo = smile_blink(v, race)
    outfit = proxy('outfit', p['outfit'], v); shoes = proxy('shoes', p['shoes'], v); hair = proxy('hair', p['hair'], v) if p.get('hair') else None; brow = proxy('eyebrows', p['brow'], v); lash = proxy('eyelashes', 'eyelashes01', v); eyes = proxy('eyes', 'high-poly', v)
    body = np.arange(NB) <= 13379; dele = np.zeros(NB, bool)
    for q in (outfit, shoes): dele[q['dele']] = True
    faces = body[FV].all(1); t0, _ = tris(FV[faces], FU[faces]); vis = faces & ~dele[FV].all(1); t, tu = tris(FV[vis], FU[vis])
    S = .1; y0 = min(v[:13380][:, 1].min(), shoes['pos'][:, 1].min())
    def m(x): return (x - [0, y0, 0]) * S
    prims = []; g = GLB(); g.smp = 1
    def mat(nm, base, normal=None, rough=.8, alpha=None, two=False, spec=None):
        d = {'name': nm, 'pbrMetallicRoughness': {'baseColorTexture': {'index': g.tex(base)}, 'metallicFactor': 0, 'roughnessFactor': rough}}
        if normal: d['normalTexture'] = {'index': g.tex(normal), 'scale': 1}
        if alpha: d['alphaMode'] = alpha; d['alphaCutoff'] = .35 if alpha == 'MASK' else None
        if d.get('alphaCutoff', 1) is None: d.pop('alphaCutoff')
        if two: d['doubleSided'] = True
        g.mt.append(d); return len(g.mt) - 1
    tone = p.get('tone', {C: (.93, .83, .76), A: (.93, .82, .72)}.get(race))
    skin = mat('haut', img(f"skin_{p['skin']}.jpg", 1024, (lambda im: Image.fromarray(np.clip(np.asarray(im.convert('RGB')).astype(np.float32) * np.array(tone), 0, 255).astype(np.uint8))) if tone else None, 86), rough=.52)
    prims.append((prim(m(v), t, tu, UV, W, [x * S for x in mo], t0), skin))
    def pm(q): return [(x[q['r']] * q['rw'][..., None]).sum(1) * S for x in mo]
    def addp(q, material, morph=False): tt, uu = tris(q['f'], q['u']); prims.append((prim(m(q['pos']), tt, uu, q['uv'], q['w'], pm(q) if morph else None), material))
    def tex(q, dye=None, keep=.15): mm = q['meta']['material']; n = mm.get('normal'); return img(mm['diffuse'], 1024, shirt(*p['shirt'], p['sex'] == 'female') if 'shirt' in p and q is outfit else tint(hexc(dye), keep) if dye else None, 80), (img(n, 1024, None, 80) if n else None), mm
    d, n, mm = tex(outfit, p.get('dye'), p.get('keep', .15)); addp(outfit, mat('kleidung', d, n, .86, 'MASK' if mm['alpha'] == 'mask' else None, True))
    d, n, mm = tex(shoes); mm2 = mat('schuhe', img(mm['diffuse'], 512, tint(hexc(p['shoedye']), .1) if p.get('shoedye') else None), None, .5); addp(shoes, mm2)
    if hair:
        mm = hair['meta']['material']; addp(hair, mat('haare', img(mm['diffuse'], 1024, tint(hexc(p['haircol']), .12, 1.0), 82), None, .52, 'MASK' if mm['alpha'] == 'mask' else None, True))
    # Die Hornhaut liegt auf einem eigenen, durchsichtigen Texturfeld unten rechts und würde die Iris verdecken.
    cu = eyes['uv'][eyes['u']].mean(1); ok = ~((cu[:, 0] > .86) & (cu[:, 1] < .14)); eyes['f'], eyes['u'] = eyes['f'][ok], eyes['u'][ok]; addp(eyes, mat('augen', img(f"eyes_{p['eyes']}.png", 512, lambda im: Image.alpha_composite(Image.new('RGBA', im.size, (0, 0, 0, 0)), im.convert('RGBA')).convert('RGB')), None, .08))
    addp(brow, mat('brauen', img(brow['meta']['material']['diffuse'], 256, tint(hexc(p.get('browcol', p['haircol'])), .1, .75)), None, .8, 'BLEND', True), True); addp(lash, mat('wimpern', img(lash['meta']['material']['diffuse'], 256), None, .8, 'BLEND', True), True)
    J = {k: v[np.array(ix)].mean(0) for k, ix in BM['joints'].items()}; hd = {b['name']: J[b['head']] for b in BM['bones']}
    jp = {r[0]: m(hd[r[2]]) for r in RIG}; jp['root'] = m((hd['upperleg01.L'] + hd['upperleg01.R']) / 2)
    nodes = []
    for nm, par, _ in RIG: nodes.append({'name': nm, 'translation': (jp[nm] - (jp[par] if par else 0)).round(5).tolist()})
    for i, (nm, par, _) in enumerate(RIG):
        if par: nodes[RN.index(par)].setdefault('children', []).append(i)
    ib = np.tile(np.eye(4, dtype='<f4'), (len(RIG), 1, 1))
    for i, nm in enumerate(RN): ib[i, 3, :3] = -jp[nm]
    ibm = g.acc(ib.reshape(-1, 16), 5126, 'MAT4', t=None); meshes = []; tri = 0
    for k, (q, mi) in enumerate(prims):
        P = q['P'].astype('<f4'); c, h = (P.max(0) + P.min(0)) / 2, None; at = {'POSITION': g.acc(P, 5126, 'VEC3', mm=True), 'NORMAL': g.acc(np.pad(np.round(q['N'] * 127).astype('i1'), ((0, 0), (0, 1))), 5120, 'VEC3', True, stride=4), 'TEXCOORD_0': g.acc(np.round(np.clip(q['U'], 0, 1) * 65535).astype('<u2'), 5123, 'VEC2', True), 'JOINTS_0': g.acc(q['J'].astype('u1'), 5121, 'VEC4'), 'WEIGHTS_0': g.acc(q['W'].astype('u1'), 5121, 'VEC4', True)}
        pr = {'attributes': at, 'indices': g.acc(q['I'].astype('<u2' if len(P) < 65536 else '<u4'), 5123 if len(P) < 65536 else 5125, 'SCALAR', t=34963), 'material': mi}; e = {'primitives': [pr], 'name': g.mt[mi]['name']}; tri += len(q['I']) // 3
        if q['M']: pr['targets'] = [{'POSITION': g.acc(np.pad(np.round(np.clip(x, -1, 1) * 32767).astype('<i2'), ((0, 0), (0, 1))), 5122, 'VEC3', True, mm=True, stride=8)} for x in q['M']]; e['weights'] = [0, 0]; e['extras'] = {'targetNames': ['lachen', 'blinzeln']}
        meshes.append(e); nodes.append({'name': e['name'], 'mesh': k, 'skin': 0})
    js = {'asset': {'version': '2.0', 'generator': 'Flagship people.py', 'copyright': 'MakeHuman-Daten, CC0 1.0'}, 'scene': 0, 'scenes': [{'nodes': [0] + list(range(len(RIG), len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'skins': [{'joints': list(range(len(RIG))), 'inverseBindMatrices': ibm, 'skeleton': 0}], 'materials': g.mt, 'textures': g.tx, 'images': g.im, 'samplers': [{'magFilter': 9729, 'minFilter': 9987}], 'accessors': g.a, 'bufferViews': g.v, 'extensionsUsed': ['EXT_texture_webp', 'KHR_mesh_quantization'], 'extensionsRequired': ['EXT_texture_webp', 'KHR_mesh_quantization']}
    while len(g.b) % 4: g.b.append(0)
    js['buffers'] = [{'byteLength': len(g.b)}]; j = json.dumps(js, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); os.makedirs(OUT, exist_ok=True)
    with open(f'{OUT}{name}.glb', 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(g.b)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(g.b), 0x004E4942) + g.b)
    print(f'{name}: {tri} Dreiecke, {os.path.getsize(OUT + name + ".glb") // 1024} KB, Größe {(v[:13380][:, 1].max() - y0) * S:.2f} m')

C, A, F = 'caucasian', 'asian', 'african'
def P(sex, race, skin, outfit, shoes, hair, haircol, brow, eyes, height, weight, age=0., face=None, **k): return dict(sex=sex, race=race, skin=skin, outfit=outfit, shoes=shoes, hair=hair, haircol=haircol, brow=brow, eyes=eyes, height=height, weight=weight, age=age, face=face or {}, **k)
fe, ma = 'female', 'male'
PEOPLE = {
    'anna': P(fe, {C: 1}, 'young_caucasian_female', 'female_casualsuit01', 'shoes02', 'ponytail01', '#6b4526', 'eyebrow002', 'brown', .5, .42, .05, {'nose/nose-point-up': .3, 'chin/chin-width-decr': .3}, shirt=('#c9654a', None)),
    'ben': P(ma, {C: 1}, 'young_caucasian_male', 'male_casualsuit03', 'shoes05', 'short02', '#4a3020', 'eyebrow001', 'blue', .5, .5, .1, {'chin/chin-width-incr': .3, 'nose/nose-width1-decr': .3}, dye='#6f88a0', keep=.3),
    'mei': P(fe, {A: 1}, 'young_asian_female', 'female_elegantsuit01', 'shoes02', 'toigo_blunt_bob_with_bangs', '#1b1513', 'eyebrow003', 'darkbrown', .56, .4, .05, {'chin/chin-height-decr': .3}, dye='#3c5a5c', keep=.2),
    'kofi': P(ma, {F: 1}, 'young_african_male', 'male_casualsuit04', 'shoes04', 'short04', '#17120f', 'eyebrow001', 'blackbrown', .5, .5, .1, {'chin/chin-width-incr': .2}, shirt=('#e4e2dc', '#3b4350'), muscle=.65),
    'clara': P(fe, {C: 1}, 'young_caucasian_female2', 'toigo_female_double-breasted_suit', 'shoes03', 'bob02', '#a87b45', 'eyebrow004', 'green', .6, .45, .15, {'nose/nose-width1-incr': .3, 'cheek/l-cheek-bones-incr': .5, 'cheek/r-cheek-bones-incr': .5}),
    'daniel': P(ma, {C: .8, F: .2}, 'middleage_caucasian_male', 'toigo_suit_with_dinner_jacket', 'shoes06', 'short01', '#2a1c14', 'eyebrow009', 'brown', .55, .55, .35, {'nose/nose-width2-incr': .3} , dye='#39424f', keep=.45),
    'yuki': P(fe, {A: .9, C: .1}, 'young_asian_female', 'female_casualsuit01', 'shoes05', 'long01', '#241a16', 'eyebrow006', 'brown', .6, .42, .05, {'chin/chin-width-decr': .4}, shirt=('#d9d2c5', '#39424f')),
    'amara': P(fe, {F: 1}, 'young_african_female', 'toigo_halter_dress_midi', 'shoes03', 'afro01', '#1a1310', 'eyebrow002', 'darkbrown', .55, .45, .05, {'chin/chin-width-decr': .2}),
    'peter': P(ma, {C: 1}, 'old_caucasian_male', 'male_casualsuit05', 'shoes06', 'short04', '#b9b5ae', 'eyebrow009', 'grey', .45, .62, .75, {'nose/nose-width1-incr': .3}),
    'ingrid': P(fe, {C: 1}, 'old_caucasian_female', 'female_elegantsuit01', 'shoes03', 'toigo_inverted_bob', '#cfc9c0', 'eyebrow004', 'lightblue', .45, .55, .7, dye='#5b6470', keep=.3),
    'jonas': P(ma, {C: 1}, 'young_caucasian_male2', 'male_casualsuit04', 'shoes01', 'short03', '#a5793f', 'eyebrow001', 'bluegreen', .53, .42, .05, {'chin/chin-prominent-incr': .4}, shirt=('#44503a', '#5a6470')),
    'sofia': P(fe, {C: .7, F: .3}, 'middleage_caucasian_female', 'female_elegantsuit01', 'shoes03', 'long01', '#3a2216', 'eyebrow003', 'brownlight', .5, .55, .3, {'nose/nose-width1-incr': .2}, dye='#7d4458', keep=.2),
    'hiro': P(ma, {A: 1}, 'middleage_asian_male', 'male_casualsuit01', 'shoes04', 'short02', '#191412', 'eyebrow001', 'darkbrown', .55, .5, .3, dye='#5f6b5a', keep=.25),
    'nia': P(fe, {F: .85, C: .15}, 'middleage_african_female', 'female_casualsuit01', 'shoes05', 'braid01', '#1d1411', 'eyebrow002', 'brown', .45, .6, .25, shirt=('#b98a4a', '#2b2f38')),
    'staff_f': P(fe, {C: .5, A: .5}, 'young_caucasian_female', 'female_casualsuit01', 'shoes05', 'ponytail01', '#33211a', 'eyebrow002', 'brown', .62, .42, .05, shirt=('#f4f4f4', '#26272b')),
    'staff_m': P(ma, {C: .6, F: .4}, 'young_caucasian_male', 'male_casualsuit04', 'shoes05', 'short02', '#231812', 'eyebrow001', 'brown', .52, .5, .1, shirt=('#f4f4f4', '#26272b')),
}
if __name__ == '__main__':
    for n in (sys.argv[3:] or PEOPLE): build(n, PEOPLE[n])
