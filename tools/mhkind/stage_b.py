# Stufe B: aus den npz-Daten der Stufe A GLB-Dateien bauen.
# Skelett = Rocketbox-Kinderskelett (Namen Bip01 ...), Gelenke an MakeHuman-Positionen verschoben,
# Gewichte aus den MakeHuman-Knochengruppen auf Rocketbox-Knochen abgebildet, Formvarianten als Morph-Targets.
import sys, json, struct, os, numpy as np
sys.path.insert(0, '/home/claude/mhwork')
from glbtools import lade, welt, lokal, accessor

OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/morgenfels/assets/figuren/mhkind'
os.makedirs(OUT, exist_ok=True)
A = '/home/claude/mhwork/out/'
B = np.load(A + 'basis.npz')
VARS = ['weiblich', 'maennlich', 'schlank', 'kraeftig', 'gesicht_rund', 'gesicht_schmal', 'nase_klein', 'nase_markant',
        'mund_schmal', 'mund_breit', 'blinzeln', 'laecheln', 'staunen', 'skeptisch', 'traurig', 'mund_auf']
NORMIERT = {'weiblich', 'maennlich', 'schlank', 'kraeftig'}  # Groessenaenderung herausrechnen
VD = {v: np.load(A + v + '.npz') for v in VARS}

def t3(a):  # Blender (x,y,z) -> three (x, z, -y)
    a = np.asarray(a, dtype=np.float64)
    return np.stack([a[..., 0], a[..., 2], -a[..., 1]], -1)

# ---------------------------------------------------------------- Skelett
rj, rb = lade('/home/claude/morgenfels/assets/figuren/kf01/figur.glb')
RW, rpar = welt(rj)
rnames = [n.get('name', '') for n in rj['nodes']]
skin = rj['skins'][0]
joints = skin['joints']
jn = [rnames[i].replace('Bip02', 'Bip01') for i in joints]
jidx = {n: k for k, n in enumerate(jn)}
jpar = [jidx.get(rnames[rpar[i]].replace('Bip02', 'Bip01')) if i in rpar else None for i in joints]
JW = [RW[i].copy() for i in joints]  # Weltmatrizen (Ruhe)

gel = {k: t3(v) for k, v in json.loads(str(B['gelenke'])).items()}
eltern = json.loads(str(B['eltern']))
def g(n): return gel[n]
def mit(*ns): return sum(g(n) for n in ns) / len(ns)
ZIEL = {'Bip01': g('spine05'), 'Bip01 Pelvis': g('spine05'), 'Bip01 Spine': g('spine04'), 'Bip01 Spine1': g('spine02'),
        'Bip01 Spine2': g('spine01'), 'Bip01 Neck': g('neck01'), 'Bip01 Head': g('head'), 'Bip01 MJaw': g('jaw'),
        'Bip01 LEye': g('eye.L'), 'Bip01 REye': g('eye.R')}
for s in 'LR':
    S = f'Bip01 {s} '
    ZIEL.update({S + 'Clavicle': g(f'clavicle.{s}'), S + 'UpperArm': g(f'upperarm01.{s}'), S + 'Forearm': g(f'lowerarm01.{s}'),
                 S + 'Hand': g(f'wrist.{s}'), S + 'Thigh': g(f'upperleg01.{s}'), S + 'Calf': g(f'lowerleg01.{s}'),
                 S + 'Foot': g(f'foot.{s}'), S + 'Toe0': mit(f'toe2-1.{s}', f'toe3-1.{s}', f'toe4-1.{s}')})
    for f in range(1, 6):
        for gg, suf in ((1, ''), (2, '1'), (3, '2')):
            ZIEL[S + f'Finger{f-1}{suf}'] = g(f'finger{f}-{gg}.{s}')
# Gesichtsknochen ohne Entsprechung: relativ zum Kopf mitnehmen
kopfAlt = JW[jidx['Bip01 Head']][:3, 3].copy()
neueWelt = []
for k, n in enumerate(jn):
    M = JW[k].copy()
    if n in ZIEL: M[:3, 3] = ZIEL[n]
    neueWelt.append(M)
for k, n in enumerate(jn):
    if n not in ZIEL:
        # Abstand zum naechsten verschobenen Vorfahren beibehalten
        p = jpar[k]
        while p is not None and jn[p] not in ZIEL: p = jpar[p]
        if p is not None:
            neueWelt[k][:3, 3] = neueWelt[p][:3, 3] + (JW[k][:3, 3] - JW[p][:3, 3])
# lokale Transformationen
jlok = []
for k in range(len(jn)):
    P = neueWelt[jpar[k]] if jpar[k] is not None else np.eye(4)
    jlok.append(np.linalg.inv(P) @ neueWelt[k])
IBM = [np.linalg.inv(M) for M in neueWelt]

# ---------------------------------------------------------------- Gewichte
def unter(n, anc):
    while n:
        if n == anc: return True
        n = eltern.get(n)
    return False
def rbknochen(gname):
    if gname not in eltern: return None
    s = 'L' if gname.endswith('.L') else 'R' if gname.endswith('.R') else ''
    b = gname[:-2] if s else gname
    S = f'Bip01 {s} '
    if b in ('root', 'spine05', 'pelvis'): return 'Bip01 Pelvis'
    if b in ('spine04', 'spine03'): return 'Bip01 Spine'
    if b == 'spine02': return 'Bip01 Spine1'
    if b in ('spine01', 'breast'): return 'Bip01 Spine2'
    if b.startswith('neck'): return 'Bip01 Neck'
    if b == 'clavicle': return S + 'Clavicle'
    if b in ('shoulder01', 'upperarm01', 'upperarm02'): return S + 'UpperArm'
    if b in ('lowerarm01', 'lowerarm02'): return S + 'Forearm'
    if b == 'wrist' or b.startswith('metacarpal'): return S + 'Hand'
    if b.startswith('finger'):
        f, gg = b[6:].split('-'); return S + f'Finger{int(f)-1}' + ('' if gg == '1' else str(int(gg) - 1))
    if b in ('upperleg01', 'upperleg02'): return S + 'Thigh'
    if b in ('lowerleg01', 'lowerleg02'): return S + 'Calf'
    if b == 'foot': return S + 'Foot'
    if b.startswith('toe'): return S + 'Toe0'
    if b == 'eye': return f'Bip01 {s}Eye'
    if unter(gname, 'jaw'): return 'Bip01 MJaw'
    if unter(gname, 'head'): return 'Bip01 Head'
    raise ValueError(gname)

def gewichte(liste):
    W = np.zeros((len(liste), 4), np.float32); J = np.zeros((len(liste), 4), np.uint16)
    for i, gw in enumerate(liste):
        acc = {}
        for gname, w in gw:
            r = rbknochen(gname)
            if r: acc[r] = acc.get(r, 0) + w
        e = sorted(acc.items(), key=lambda x: -x[1])[:4]
        if not e: e = [('Bip01 Head', 1.0)]
        s = sum(x[1] for x in e)
        for k, (n, w) in enumerate(e): J[i, k] = jidx[n]; W[i, k] = w / s
    return J, W

# ---------------------------------------------------------------- GLB-Schreiber
class GLB:
    def __init__(self):
        self.j = {'asset': {'version': '2.0', 'generator': 'morgenfels-mh'}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [],
                  'meshes': [], 'materials': [], 'accessors': [], 'bufferViews': [], 'buffers': [], 'skins': []}
        self.bin = bytearray(); self.mat = {}
    def view(self, data, target=None):
        while len(self.bin) % 4: self.bin.append(0)
        o = len(self.bin); self.bin += data
        bv = {'buffer': 0, 'byteOffset': o, 'byteLength': len(data)}
        if target: bv['target'] = target
        self.j['bufferViews'].append(bv); return len(self.j['bufferViews']) - 1
    def acc(self, arr, typ, target=None, minmax=False):
        arr = np.ascontiguousarray(arr)
        ct = {np.float32: 5126, np.uint16: 5123, np.uint32: 5125, np.uint8: 5121}[arr.dtype.type]
        a = {'bufferView': self.view(arr.tobytes(), target), 'componentType': ct, 'count': len(arr), 'type': typ}
        if minmax: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        self.j['accessors'].append(a); return len(self.j['accessors']) - 1
    def sparse(self, delta):
        idx = np.nonzero(np.abs(delta).max(1) > 2e-5)[0]
        n = len(delta)
        if len(idx) > n * 0.4:
            return self.acc(delta.astype(np.float32), 'VEC3', minmax=True)
        it = np.uint16 if n < 65536 else np.uint32
        iv = self.view(idx.astype(it).tobytes()); vv = self.view(delta[idx].astype(np.float32).tobytes())
        a = {'componentType': 5126, 'count': n, 'type': 'VEC3', 'min': delta.min(0).tolist() if len(idx) else [0, 0, 0],
             'max': delta.max(0).tolist() if len(idx) else [0, 0, 0],
             'sparse': {'count': int(max(1, len(idx))), 'indices': {'bufferView': iv, 'componentType': 5123 if it == np.uint16 else 5125},
                        'values': {'bufferView': vv}}}
        if len(idx) == 0:  # mindestens ein Eintrag noetig
            self.j['bufferViews'][iv]['byteLength'] = 0
            a['sparse']['count'] = 1
            iv2 = self.view(np.zeros(1, it).tobytes()); vv2 = self.view(np.zeros((1, 3), np.float32).tobytes())
            a['sparse']['indices']['bufferView'] = iv2; a['sparse']['values']['bufferView'] = vv2
        self.j['accessors'].append(a); return len(self.j['accessors']) - 1
    def material(self, name, alpha=False):
        if name not in self.mat:
            m = {'name': name, 'pbrMetallicRoughness': {'baseColorFactor': [1, 1, 1, 1], 'metallicFactor': 0, 'roughnessFactor': 0.8}}
            if alpha: m['alphaMode'] = 'MASK'; m['doubleSided'] = True
            self.j['materials'].append(m); self.mat[name] = len(self.j['materials']) - 1
        return self.mat[name]
    def skelett(self):
        base = len(self.j['nodes'])
        for k, n in enumerate(jn):
            M = jlok[k]; T = M[:3, 3]; R = M[:3, :3]
            from scipy.spatial.transform import Rotation
            q = Rotation.from_matrix(R).as_quat()
            self.j['nodes'].append({'name': n, 'translation': T.tolist(), 'rotation': q.tolist()})
        for k in range(len(jn)):
            if jpar[k] is not None:
                self.j['nodes'][base + jpar[k]].setdefault('children', []).append(base + k)
        roots = [base + k for k in range(len(jn)) if jpar[k] is None]
        ibm = np.stack([M.T for M in IBM]).astype(np.float32).reshape(-1, 16)
        self.j['skins'].append({'joints': list(range(base, base + len(jn))), 'inverseBindMatrices': self.acc(ibm, 'MAT4'), 'skeleton': roots[0]})
        self.root = len(self.j['nodes'])
        self.j['nodes'].append({'name': 'Figur', 'children': roots}); self.j['scenes'][0]['nodes'].append(self.root)
    def mesh(self, name, teile, morphs):
        """teile: Liste (material, alpha, pos, nrm, uv, J, W, idx, morph-deltas dict) mit gemeinsamen Morphnamen"""
        prims = []
        for (mname, alpha, pos, nrm, uv, J, W, idx, md) in teile:
            at = {'POSITION': self.acc(pos.astype(np.float32), 'VEC3', 34962, True), 'NORMAL': self.acc(nrm.astype(np.float32), 'VEC3', 34962),
                  'TEXCOORD_0': self.acc(uv.astype(np.float32), 'VEC2', 34962), 'JOINTS_0': self.acc(J, 'VEC4', 34962),
                  'WEIGHTS_0': self.acc(W, 'VEC4', 34962)}
            p = {'attributes': at, 'indices': self.acc(idx.astype(np.uint32 if len(pos) > 65535 else np.uint16), 'SCALAR', 34963), 'material': self.material(mname, alpha)}
            if morphs: p['targets'] = [{'POSITION': self.sparse(md[m])} for m in morphs]
            prims.append(p)
        mesh = {'name': name, 'primitives': prims}
        if morphs: mesh['weights'] = [0.0] * len(morphs); mesh['extras'] = {'targetNames': morphs}
        self.j['meshes'].append(mesh)
        self.j['nodes'].append({'name': name, 'mesh': len(self.j['meshes']) - 1, 'skin': 0})
        self.j['nodes'][self.root]['children'].append(len(self.j['nodes']) - 1)
    def schreibe(self, pfad):
        while len(self.bin) % 4: self.bin.append(0)
        self.j['buffers'] = [{'byteLength': len(self.bin)}]
        if not self.j['skins']: del self.j['skins']
        js = json.dumps(self.j, separators=(',', ':')).encode()
        while len(js) % 4: js += b' '
        tot = 12 + 8 + len(js) + 8 + len(self.bin)
        with open(pfad, 'wb') as f:
            f.write(struct.pack('<III', 0x46546C67, 2, tot)); f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
            f.write(struct.pack('<II', len(self.bin), 0x004E4942)); f.write(bytes(self.bin))
        return tot

# ---------------------------------------------------------------- Objekte aufbereiten
hoehe = lambda co: co[:, 2].max()
hB = hoehe(B['koerper__co'])
def variante_co(v, key):
    co = VD[v][key + '__co'].astype(np.float64)
    if v in NORMIERT:
        f = hB / hoehe(VD[v]['koerper__co'])
        co = co * f
    return co

def baue(key, matname=None, keep=None, matwahl=None):
    co = B[key + '__co'].astype(np.float64)
    polys = json.loads(str(B[key + '__polys'])); puv = json.loads(str(B[key + '__puv']))
    gw = json.loads(str(B[key + '__gew']))
    if keep is not None:
        sel = [i for i, p in enumerate(polys) if all(keep[x] for x in p)]
        polys = [polys[i] for i in sel]; puv = [puv[i] for i in sel]
    # Normalen pro Original-Vertex
    P = t3(co)
    nrm = np.zeros_like(P)
    for p in polys:
        for a in range(1, len(p) - 1):
            v0, v1, v2 = P[p[0]], P[p[a]], P[p[a + 1]]
            n = np.cross(v1 - v0, v2 - v0); nrm[p[0]] += n; nrm[p[a]] += n; nrm[p[a + 1]] += n
    nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-12)
    J, W = gewichte(gw)
    morphs = {}
    for v in VARS:
        d = t3(variante_co(v, key)) - P
        if np.abs(d).max() > 5e-5: morphs[v] = d
    # nach Material gruppieren und Vertices nach (v, uv) aufteilen
    gruppen = {}
    for i, (p, uv) in enumerate(zip(polys, puv)):
        m = matwahl(uv) if matwahl else matname
        gruppen.setdefault(m, []).append((p, uv))
    teile = []
    for m, lst in gruppen.items():
        mp = {}; src = []; uvs = []; idx = []
        for p, uv in lst:
            ids = []
            for vi, t in zip(p, uv):
                k = (vi, round(t[0], 5), round(t[1], 5))
                if k not in mp: mp[k] = len(src); src.append(vi); uvs.append((t[0], 1 - t[1]))
                ids.append(mp[k])
            for a in range(1, len(ids) - 1): idx += [ids[0], ids[a], ids[a + 1]]
        src = np.array(src)
        teile.append((m, P[src], nrm[src], np.array(uvs), J[src], W[src], np.array(idx), {k: d[src] for k, d in morphs.items()}))
    return teile, list(morphs.keys())

def schreib_glb(pfad, objekte):
    g = GLB(); g.skelett()
    for name, (teile, morphs) in objekte:
        # Morphs pro Mesh: Vereinigung (Teile teilen sich die Liste)
        for t in teile:
            for m in morphs:
                if m not in t[7]: t[7][m] = np.zeros_like(t[1])
        g.mesh(name, [(t[0], t[0] in ALPHA) + tuple(t[1:]) for t in teile], morphs)
    return g.schreibe(pfad)

ALPHA = {'mh_brauen', 'mh_wimpern', 'mh_haar'}
keep = B['koerper__keep']
# Kleidung in Oberteil und Hose trennen (UV-Bereich; geprueft an der Textur)
GRENZE = json.load(open('/home/claude/mhwork/kleidung_uv.json')) if os.path.exists('/home/claude/mhwork/kleidung_uv.json') else None
def kl_wahl(uv):
    if not GRENZE: return 'mh_kleidung'
    u = sum(t[0] for t in uv) / len(uv); v = sum(t[1] for t in uv) / len(uv)
    for name, boxen in GRENZE.items():
        for (u0, v0, u1, v1) in boxen:
            if u0 <= u <= u1 and v0 <= v <= v1: return name
    return 'mh_hose'

objekte = [('koerper', baue('koerper', 'mh_haut', keep)), ('augen', baue('augen', matwahl=lambda uv: 'mh_hornhaut' if min(t[0] for t in uv) > 0.8 and max(t[1] for t in uv) < 0.2 else 'mh_augen')),
           ('brauen', baue('brauen', 'mh_brauen')), ('wimpern', baue('wimpern', 'mh_wimpern')),
           ('kleidung', baue('kl_male_casualsuit02', matwahl=kl_wahl)), ('schuhe', baue('kl_shoes04', 'mh_schuhe'))]
n = schreib_glb(OUT + '/figur.glb', objekte)
print('figur.glb', n // 1024, 'KB', {k: (sum(len(t[1]) for t in v[0]), v[1]) for k, v in objekte})
HAARE = ['short02', 'short04', 'short01', 'afro01', 'bob01', 'bob02', 'long01', 'braid01', 'ponytail01']
for hn in HAARE:
    n = schreib_glb(f'{OUT}/haar_{hn}.glb', [('haar', baue('haar_' + hn, 'mh_haar'))])
    print(hn, n // 1024, 'KB')
# Daten fuer die Laufzeit
bip = neueWelt[jidx['Bip01']][:3, 3]
alt = json.load(open(OUT + '/info.json')) if os.path.exists(OUT + '/info.json') else {}
alt.update({'bip01Hoehe': float(bip[1]), 'groesse': float(hB), 'haare': HAARE, 'morphs': VARS})
json.dump(alt, open(OUT + '/info.json', 'w'))
print('Bip01', bip, 'Groesse', hB)
