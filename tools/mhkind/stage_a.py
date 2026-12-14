# Stufe A (Blender + MPFB): MakeHuman-Kind in Varianten erzeugen, in die Rocketbox-Ruhepose bringen
# und Geometrie, UVs, Gewichte und Gelenkpositionen als npz speichern.
# Aufruf: python3 stage_a.py <variante>   (variante = basis | weiblich | ... )
import sys, os, json, numpy as np
exec(open('/home/claude/mhwork/boot.py').read())
import bpy, mathutils
from mathutils import Vector, Quaternion, Matrix

VAR = sys.argv[1] if len(sys.argv) > 1 else 'basis'
OUT = '/home/claude/mhwork/out'; os.makedirs(OUT, exist_ok=True)
TGT = LocationService.get_mpfb_data('targets')
RB = json.load(open('/home/claude/mhwork/rb_richtungen.json'))  # Zielrichtungen (Blender-Koordinaten)

HAARE = ['short02', 'short04', 'short01', 'afro01', 'bob01', 'bob02', 'long01', 'braid01', 'ponytail01']
KLEIDUNG = ['male_casualsuit02', 'shoes04']

# Variantendefinition: Makros und Targets
MAKRO = {'age': 0.1875, 'gender': 0.5, 'weight': 0.5, 'muscle': 0.5}
TARGETS = []
def eu(n):
    return [(f'expression/units/caucasian/{n}.target.gz', 1.0)]
V = {
    'basis': {},
    'weiblich': {'makro': {'gender': 1.0}},
    'maennlich': {'makro': {'gender': 0.0}},
    'schlank': {'makro': {'weight': 0.0}},
    'kraeftig': {'makro': {'weight': 1.0}},
    'gesicht_rund': {'t': [('head/head-round.target.gz', 1.0), ('head/head-fat-incr.target.gz', 0.5)]},
    'gesicht_schmal': {'t': [('head/head-oval.target.gz', 1.0), ('head/head-scale-horiz-decr.target.gz', 0.5)]},
    'nase_klein': {'t': [('nose/nose-scale-horiz-decr.target.gz', 0.6), ('nose/nose-scale-vert-decr.target.gz', 0.6), ('nose/nose-volume-decr.target.gz', 0.6)]},
    'nase_markant': {'t': [('nose/nose-scale-vert-incr.target.gz', 0.6), ('nose/nose-volume-incr.target.gz', 0.7), ('nose/nose-hump-incr.target.gz', 0.5)]},
    'mund_schmal': {'t': [('mouth/mouth-scale-horiz-decr.target.gz', 0.7)]},
    'mund_breit': {'t': [('mouth/mouth-scale-horiz-incr.target.gz', 0.7), ('mouth/mouth-lowerlip-volume-incr.target.gz', 0.4)]},
    'blinzeln': {'t': eu('eye-left-closure') + eu('eye-right-closure')},
    'laecheln': {'t': [(p, 0.9) for p, _ in eu('mouth-corner-puller')] + [(p, 0.25) for p, _ in eu('eye-left-slit') + eu('eye-right-slit')]},
    'staunen': {'t': eu('eyebrows-left-up') + eu('eyebrows-right-up') + [(p, 0.2) for p, _ in eu('eye-left-opened-up') + eu('eye-right-opened-up')]},
    'skeptisch': {'t': eu('eyebrows-left-down') + [(p, 0.6) for p, _ in eu('eyebrows-right-extern-up')] + [(p, 0.3) for p, _ in eu('mouth-compression')]},
    'traurig': {'t': eu('eyebrows-left-inner-up') + eu('eyebrows-right-inner-up') + [(p, 0.6) for p, _ in eu('mouth-depression')]},
    'mund_auf': {'t': [(p, 0.6) for p, _ in eu('mouth-open')]},
}
v = V[VAR]
h = HumanService.create_human()
for k, x in {**MAKRO, **v.get('makro', {})}.items():
    HumanObjectProperties.set_value(k, x, entity_reference=h)
TargetService.reapply_macro_details(h)
for rel, w in v.get('t', []):
    p = os.path.join(TGT, rel)
    assert os.path.exists(p), p
    TargetService.load_target(h, p, weight=w)
bpy.context.view_layer.update()

rig = HumanService.add_builtin_rig(h, 'default')
objs = {'koerper': h}
def asset(name, sub, typ):
    p = AssetService.find_asset_absolute_path(name + '.mhclo', asset_subdir=sub)
    assert p, name
    return HumanService.add_mhclo_asset(p, h, asset_type=typ, subdiv_levels=0)
objs['augen'] = asset('high-poly', 'eyes', 'Eyes')
objs['brauen'] = asset('eyebrow001', 'eyebrows', 'Eyebrows')
objs['wimpern'] = asset('eyelashes01', 'eyelashes', 'Eyelashes')
for k in KLEIDUNG: objs['kl_' + k] = asset(k, 'clothes', 'Clothes')
for k in HAARE: objs['haar_' + k] = asset(k, 'hair', 'Hair')
bpy.context.view_layer.update()

# ---------------------------------------------------------------- Pose an Rocketbox angleichen
pb = rig.pose.bones
def kopf(n):
    return rig.matrix_world @ pb[n].head
def ende(n):
    return rig.matrix_world @ pb[n].tail
def mitte(*ns):
    s = Vector((0, 0, 0))
    for n in ns: s += kopf(n)
    return s / len(ns)
def drehe(bone, von, ziel_richtung):
    """Dreht pose bone so, dass die Strecke (Kopf des Knochens -> von()) in ziel_richtung zeigt."""
    bpy.context.view_layer.update()
    h0 = kopf(bone)
    ist = (von() - h0).normalized()
    soll = Vector(ziel_richtung).normalized()
    q = ist.rotation_difference(soll)
    M = Matrix.Translation(h0) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h0)
    pbn = pb[bone]
    welt = rig.matrix_world @ pbn.matrix
    welt = M @ welt
    pbn.matrix = rig.matrix_world.inverted() @ welt
    bpy.context.view_layer.update()
def rolle(bone, a, b, ziel, achse_von):
    """Dreht pose bone um die Achse (Kopf -> achse_von()) so, dass Vektor a->b zu ziel passt (projiziert)."""
    bpy.context.view_layer.update()
    h0 = kopf(bone); ax = (achse_von() - h0).normalized()
    ist = (b() - a()); ist = (ist - ax * ist.dot(ax)).normalized()
    soll = Vector(ziel); soll = (soll - ax * soll.dot(ax)).normalized()
    ang = ist.angle(soll)
    if ist.cross(soll).dot(ax) < 0: ang = -ang
    q = Quaternion(ax, ang)
    M = Matrix.Translation(h0) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h0)
    pbn = pb[bone]
    pbn.matrix = rig.matrix_world.inverted() @ (M @ (rig.matrix_world @ pbn.matrix))
    bpy.context.view_layer.update()

R = RB
drehe('spine05', lambda: kopf('neck01'), R['wirbel'])
drehe('neck01', lambda: kopf('head'), R['hals'])
for s in 'LR':
    drehe(f'upperleg01.{s}', lambda s=s: kopf(f'lowerleg01.{s}'), R[f'oberschenkel_{s}'])
    drehe(f'lowerleg01.{s}', lambda s=s: kopf(f'foot.{s}'), R[f'unterschenkel_{s}'])
    drehe(f'foot.{s}', lambda s=s: mitte(f'toe2-1.{s}', f'toe3-1.{s}', f'toe4-1.{s}'), R[f'fuss_{s}'])
    drehe(f'clavicle.{s}', lambda s=s: kopf(f'upperarm01.{s}'), R[f'schluessel_{s}'])
    drehe(f'upperarm01.{s}', lambda s=s: kopf(f'lowerarm01.{s}'), R[f'oberarm_{s}'])
    drehe(f'lowerarm01.{s}', lambda s=s: kopf(f'wrist.{s}'), R[f'unterarm_{s}'])
    drehe(f'wrist.{s}', lambda s=s: kopf(f'finger3-1.{s}'), R[f'hand_{s}'])
    rolle(f'wrist.{s}', lambda s=s: kopf(f'finger2-1.{s}'), lambda s=s: kopf(f'finger5-1.{s}'), R[f'handquer_{s}'], lambda s=s: kopf(f'finger3-1.{s}'))
    for f in range(1, 6):
        for g in (1, 2, 3):
            n = f'finger{f}-{g}.{s}'
            nach = (lambda f=f, g=g, s=s: kopf(f'finger{f}-{g+1}.{s}')) if g < 3 else (lambda n=n: ende(n))
            drehe(n, nach, R[f'finger{f}_{g}_{s}'])

bpy.context.view_layer.update()

# ---------------------------------------------------------------- Ausgabe
dg = bpy.context.evaluated_depsgraph_get()
daten = {}
for key, o in objs.items():
    for m in o.modifiers:
        if m.type in ('MASK', 'SUBSURF'): m.show_viewport = False
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
for key, o in objs.items():
    ev = o.evaluated_get(dg)
    me = ev.to_mesh()
    co = np.array([o.matrix_world @ vv.co for vv in me.vertices], dtype=np.float32)
    daten[key + '__co'] = co
    if VAR == 'basis':
        n0 = len(o.data.vertices)
        assert len(me.vertices) == n0, (key, len(me.vertices), n0)
        # Flaechen und UVs (pro Ecke)
        polys = [list(p.vertices) for p in o.data.polygons]
        uvl = o.data.uv_layers.active.data
        puv = [[tuple(uvl[li].uv) for li in p.loop_indices] for p in o.data.polygons]
        daten[key + '__polys'] = np.array(json.dumps(polys))
        daten[key + '__puv'] = np.array(json.dumps(puv))
        # Gewichte
        gn = [g.name for g in o.vertex_groups]
        gw = [[(gn[g.group], g.weight) for g in vv.groups if g.weight > 1e-4] for vv in o.data.vertices]
        daten[key + '__gew'] = np.array(json.dumps(gw))
        daten[key + '__mat'] = np.array(json.dumps([o.data.materials[p.material_index].name if o.data.materials else '' for p in o.data.polygons]))
    ev.to_mesh_clear()
if VAR == 'basis':
    # Sichtbare Koerper-Vertices: Gruppe 'body' ohne die von Kleidung verdeckten
    keep = np.zeros(len(h.data.vertices), bool)
    gi = {g.name: g.index for g in h.vertex_groups}
    masken = [m.vertex_group for m in h.modifiers if m.type == 'MASK']
    print('MASKEN', masken, [m.invert_vertex_group for m in h.modifiers if m.type == 'MASK'])
    inv = {m.vertex_group: m.invert_vertex_group for m in h.modifiers if m.type == 'MASK'}
    for vv in h.data.vertices:
        gs = {h.vertex_groups[g.group].name: g.weight for g in vv.groups}
        ok = True
        for mg in masken:
            drin = gs.get(mg, 0) > 0.5
            if inv[mg]: ok = ok and not drin
            else: ok = ok and drin
        keep[vv.index] = ok
    daten['koerper__keep'] = keep
    # Gelenke (Welt, Blender-Koordinaten) und Elternbeziehungen
    gel = {b.name: list(kopf(b.name)) for b in pb}
    gel.update({b.name + '#ende': list(ende(b.name)) for b in pb})
    eltern = {b.name: (b.parent.name if b.parent else None) for b in rig.data.bones}
    daten['gelenke'] = np.array(json.dumps(gel))
    daten['eltern'] = np.array(json.dumps(eltern))
    daten['materialien'] = np.array(json.dumps({k: [m.name for m in o.data.materials] for k, o in objs.items()}))
np.savez_compressed(f'{OUT}/{VAR}.npz', **daten)
print('FERTIG', VAR, {k: len(o.data.vertices) for k, o in objs.items()})
