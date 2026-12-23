# Loja da PizzAry, à noite. Medidas em metros, tiradas da foto. A calçada fica em y<0 e a cozinha em y>0.
# blender -b --factory-startup -P cena-loja/loja.py -- <retrato|paisagem> <pasta> <quadros: 0-149 ou 0,40,80> <largura> <amostras> [maos|entrega|dia|madrugada] [rapido]
# Sem nome de cena, faz o filme da rolagem (150 quadros), que termina na impressora. "maos" segue daí (165 quadros) e "entrega" faz a caixa (132 quadros),
# as duas em tempo real, 30 quadros por segundo. "dia" e "madrugada" são a loja fechada (60 quadros): a rolagem vai da calçada ao cardápio colado na porta de aço. "fluxo" grava só o mapa de movimento do filme (largura 240 ou 120), sem renderizar. "rapido" usa uma mão mais grossa, só para prévias.
import bpy, math, random, sys, os
from mathutils import Vector, Quaternion
AQUI = os.path.dirname(os.path.abspath(__file__))
FORMATO, SAIDA, QUADROS, LARG, AMOSTRAS, *RESTO = sys.argv[sys.argv.index("--") + 1:]
ENTREGA, MAOS = "entrega" in RESTO, "maos" in RESTO; FILME = not (ENTREGA or MAOS); FECHADA = "dia" in RESTO or "madrugada" in RESTO
FPS = 30; TOTAL = 132 if ENTREGA else 165 if MAOS else 60 if FECHADA else 150; PASSO = 1.6 if "rapido" in RESTO else 1.
sys.path.insert(0, AQUI)
from mao import *
random.seed(4); np.random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
C = bpy.context; sc = C.scene

# ---------- materiais ----------
def mat(nome, cor=(.5, .5, .5), rug=.5, metal=0., emit=None, forca=0., img=None, ruido=None, relevo=0., verniz=0., escala=(1, 1, 1), objeto=True):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = next(x for x in n if x.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*cor, 1); b.inputs["Roughness"].default_value = rug; b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = verniz; b.inputs["Coat Roughness"].default_value = .12
    if emit: b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = forca
    if img:
        t = n.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(os.path.join(AQUI, "tex", img)); l.new(t.outputs[0], b.inputs["Base Color"])
        if emit: l.new(t.outputs[0], b.inputs["Emission Color"])
        if relevo:
            bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = relevo; bp.inputs["Distance"].default_value = .002
            l.new(t.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], b.inputs["Normal"])
    if ruido:  # (escala, cor2, contraste)
        esc, cor2, ct = ruido
        co = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = escala
        l.new(co.outputs["Object" if objeto else "Generated"], mp.inputs[0])
        t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = esc; t.inputs["Detail"].default_value = 9; t.inputs["Roughness"].default_value = .62
        l.new(mp.outputs[0], t.inputs["Vector"])
        r = n.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .5 - ct; r.color_ramp.elements[1].position = .5 + ct
        r.color_ramp.elements[0].color = (*cor, 1); r.color_ramp.elements[1].color = (*cor2, 1)
        l.new(t.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs["Base Color"])
        rr = n.new("ShaderNodeMapRange"); rr.inputs["To Min"].default_value = max(0, rug - .15); rr.inputs["To Max"].default_value = min(1, rug + .18)
        l.new(t.outputs[0], rr.inputs[0]); l.new(rr.outputs[0], b.inputs["Roughness"])
        if relevo:
            bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = relevo; bp.inputs["Distance"].default_value = .01
            l.new(t.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], b.inputs["Normal"])
    return m

CONCRETO = mat("concreto", (.07, .06, .052), .85, ruido=(1.7, (.2, .165, .135), .22), relevo=.35)
REBOCO = mat("reboco", (.035, .031, .028), .9, ruido=(2.2, (.085, .07, .058), .25), relevo=.3)
MARQUISE = mat("marquise", (.36, .29, .22), .8, ruido=(2.6, (.62, .53, .42), .25), relevo=.15)
PISO = mat("piso", (.045, .043, .040), .42, ruido=(1.5, (.15, .142, .13), .2), relevo=.5)
MADEIRA = mat("madeira", (.17, .048, .016), .36, ruido=(5, (.42, .16, .055), .2), relevo=.12, verniz=.45, escala=(3, 22, 22))
TAMPO = mat("tampo", (.33, .15, .055), .34, ruido=(4, (.6, .33, .14), .2), relevo=.08, verniz=.5, escala=(2, 26, 26))
AZUL = mat("azulejo", rug=.2, img="azulejo.png", relevo=.25, verniz=.4)
PLACA = mat("placa", rug=.42, img="placa.png", emit=(1, 1, 1), forca=.12)
FERRO = mat("ferro", (.012, .012, .013), .42, .6)
INOX = mat("inox", (.60, .62, .63), .3, 1.)
BRANCO = mat("branco", (.72, .74, .74), .4)
PAREDE = mat("parede", (.62, .65, .64), .35)
GRANITO = mat("granito", (.018, .018, .02), .16, ruido=(90, (.09, .09, .095), .2))
PAPELAO = mat("caixa", (.70, .66, .58), .72, ruido=(8, (.8, .77, .7), .3))
FENDA = mat("fenda", (.05, .035, .02), .9)
PLASTICO = mat("plastico", (.016, .016, .018), .36, ruido=(400, (.024, .024, .026), .3), relevo=.05)
VERM = mat("verm", (.5, .02, .02), .35)
VERDE = mat("verde", (.05, .18, .04), .5)
VIDRO = mat("vidro", (.01, .012, .016), .08, emit=(.5, .62, .8), forca=.0015)
LED = mat("led", (1, 1, 1), emit=(.86, .95, 1.), forca=9)
TUBO = mat("tubo", (1, 1, 1), emit=(.95, .98, 1.), forca=16)
LAMP = mat("lampada", (1, .7, .35), emit=(1., .56, .2), forca=26)
PAPEL = mat("papel", rug=.6, img="papel.png", emit=(1, 1, 1), forca=.5)

# ---------- peças ----------
def caixa(x, y, z, l, p, a, m, rot=(0, 0, 0), quina=.004, pai=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=rot); o = C.object
    o.scale = (l, p, a); o.data.materials.append(m)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if quina:
        b = o.modifiers.new("q", "BEVEL"); b.width = quina; b.segments = 2; b.limit_method = "NONE"
    if pai: o.parent = pai
    return o
def cil(p1, p2, r, m, pai=None, v=14):
    a, b = Vector(p1), Vector(p2); d = b - a
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d.length, location=(a + b) / 2, vertices=v); o = C.object
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler(); o.data.materials.append(m)
    for f in o.data.polygons: f.use_smooth = len(f.vertices) == 4
    if pai: o.parent = pai
    return o
def plano(cantos, uv, m):
    me = bpy.data.meshes.new("p"); me.from_pydata(cantos, [], [(0, 1, 2, 3)]); u = me.uv_layers.new()
    for i, c in enumerate(uv): u.data[i].uv = c
    o = bpy.data.objects.new("p", me); sc.collection.objects.link(o); me.materials.append(m); return o
def azulejo(x0, x1, z0, z1, y, d=(0, 0)):  # peças de 15 cm; a arte tem 12x12
    f = lambda x, z: ((x + d[0]) / 1.8, (z + d[1]) / 1.8)
    return plano([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], [f(x0, z0), f(x1, z0), f(x1, z1), f(x0, z1)], AZUL)
def viga(a, b, larg, esp, m, pai):  # ripa entre dois pontos no plano yz
    a, b = Vector(a), Vector(b); d = b - a
    return caixa(*((a + b) / 2), larg, esp, d.length, m, rot=(math.atan2(-d.y, d.z), 0, 0), pai=pai)
def grupo(x, y, giro):
    bpy.ops.object.empty_add(location=(0, 0, 0)); e = C.object; return e, (x, y, giro)
def pousar(e, t): e.location = (t[0], t[1], 0); e.rotation_euler = (0, 0, math.radians(t[2]))

def cadeira(x, y, giro):
    e, t = grupo(x, y, giro)
    for s in (-1, 1):
        viga((s * .2, -.23, 0), (s * .2, .2, .84), .022, .045, MADEIRA, e)
        viga((s * .176, .24, 0), (s * .176, -.2, .45), .022, .042, MADEIRA, e)
    for i in range(6): caixa(0, -.2 + i * .068, .455, .40, .056, .018, MADEIRA, pai=e)
    for z, yy in ((.70, .128), (.80, .18)): caixa(0, yy - .012, z, .42, .018, .07, MADEIRA, rot=(-.47, 0, 0), pai=e)
    for z, yy in ((.1, .18), (.12, -.17)): caixa(0, yy, z, .36, .02, .03, MADEIRA, pai=e)
    pousar(e, t)
def mesa(x, y, giro):
    e, t = grupo(x, y, giro)
    for i in range(6): caixa(0, -.292 + i * .117, .745, .7, .114, .022, TAMPO, pai=e)
    for s in (-1, 1):
        caixa(s * .27, 0, .72, .04, .64, .03, MADEIRA, pai=e)
        viga((s * .27, -.3, 0), (s * .27, .28, .71), .024, .05, MADEIRA, e); viga((s * .244, .3, 0), (s * .244, -.28, .71), .024, .05, MADEIRA, e)
    for yy in (-.2, .2): caixa(0, yy, .2, .5, .025, .035, MADEIRA, pai=e)
    pousar(e, t)
def ponto(x, y, z, w, cor, r=.03):
    d = bpy.data.lights.new("l", "POINT"); d.energy = w; d.color = cor; d.shadow_soft_size = r
    o = bpy.data.objects.new("l", d); o.location = (x, y, z); sc.collection.objects.link(o); return o
def area(x, y, z, lx, ly, w, cor, rot=(0, 0, 0)):
    d = bpy.data.lights.new("a", "AREA"); d.shape = "RECTANGLE"; d.size = lx; d.size_y = ly; d.energy = w; d.color = cor
    o = bpy.data.objects.new("a", d); o.location = (x, y, z); o.rotation_euler = rot; sc.collection.objects.link(o); return o

# ---------- rua e prédio ----------
caixa(0, -3, -.05, 24, 18, .1, PISO, quina=0)
for y in (-2.2, -4.6): caixa(0, y, .001, 24, .012, .004, FERRO, quina=0)
for x in (-3.2, 1.3): caixa(x, -5, .001, .012, 10, .004, FERRO, quina=0)
caixa(0, .15, 5.4, 16, .3, 4.5, CONCRETO, quina=0)              # parede de cima
caixa(-4.9, .1, 1.6, 6.3, .3, 3.2, REBOCO, quina=0)            # à esquerda da porta
caixa(2.05, .1, 1.6, .7, .3, 3.2, REBOCO, quina=0)
caixa(0, .06, 3.08, 4.0, .1, .1, REBOCO, quina=0)
caixa(0, -.62, 3.16, 7.4, 1.56, .16, MARQUISE, quina=.01)       # marquise
caixa(0, -1.41, 3.2, 7.4, .03, .22, CONCRETO, quina=.005)
for cx, l in ((-1.05, 1.9), (1.15, 1.7)):                       # janelas altas de vidro
    caixa(cx, -.012, 3.62, l, .02, .34, VIDRO, quina=0)
    for i in range(int(l / .17) + 1): caixa(cx - l / 2 + i * .17, -.03, 3.62, .016, .03, .34, FERRO, quina=0)
    for z in (3.45, 3.62, 3.79): caixa(cx, -.03, z, l, .03, .018, FERRO, quina=0)
caixa(-.2, .0, 5.05, 1.1, .1, 1.2, VIDRO, quina=0)
for x in (-.75, -.2, .35): caixa(x, -.05, 5.05, .035, .05, 1.2, FERRO)
for z in (4.46, 5.2, 5.64): caixa(-.2, -.05, z, 1.14, .05, .035, FERRO)
caixa(1.25, -.2, 4.25, .62, .34, .4, CONCRETO, quina=.02); caixa(1.25, -.375, 4.25, .52, .01, .3, FERRO)
for i in range(7):
    a, b = Vector((1.9 + i * .05, -.1, 6.6)), Vector((2.35 + i * .06, -.3 - i * .03, 3.3)); ant = a
    for k in range(1, 13):
        p = a.lerp(b, k / 12); p.x += math.sin(k * .8 + i) * .05; p.y -= .25 * math.sin(k / 12 * math.pi); cil(ant, p, .007, FERRO, v=6); ant = p
caixa(-.2, -.05, 4.4, 1.3, .25, .06, CONCRETO)
# muro e portão à direita
caixa(5.2, .1, .55, 5.2, .22, 1.1, CONCRETO, quina=.01)
for i in range(24):
    x = 2.75 + i * .135; cil((x, .1, 1.1), (x, .1, 2.1), .009, FERRO)
    bpy.ops.mesh.primitive_cone_add(radius1=.022, depth=.09, location=(x, .1, 2.14)); C.object.data.materials.append(FERRO)
for z in (1.25, 1.95): caixa(4.3, .1, z, 3.3, .02, .03, FERRO, quina=0)

# ---------- placa e treliça ----------
caixa(0, -.12, 2.55, 3.4, .12, .78, BRANCO, quina=.006)
plano([(-1.69, -.183, 2.165), (1.69, -.183, 2.165), (1.69, -.183, 2.935), (-1.69, -.183, 2.935)], [(0, 0), (1, 0), (1, 1), (0, 1)], PLACA)
for z in (2.0, 2.14): caixa(-.27, .02, z, 2.86, .03, .02, FERRO, quina=0)
for i in range(15):
    x = -1.66 + i * .2; cil((x, .02, 2.0), (x + (.1 if i % 2 else -.1) + .1, .02, 2.14), .006, FERRO, v=6)
caixa(.20, .02, 1.0, .07, .07, 2.0, FERRO)                      # coluna
cil((-.62, -.36, 3.045), (.62, -.36, 3.045), .013, TUBO); caixa(0, -.36, 3.068, 1.3, .06, .03, BRANCO)
area(0, -.37, 3.02, 1.24, .05, 7, (.93, .97, 1.), (math.radians(-24), 0, 0))

# ---------- balcão ----------
BX0, BX1, BY, BH = -1.72, .44, .5, 1.08
caixa((BX0 + BX1) / 2, BY + .31, BH / 2, BX1 - BX0, .6, BH, REBOCO, quina=0)
azulejo(BX0, BX1, .02, BH - .005, BY + .004)
plano([(BX1 + .004, BY, .02), (BX1 + .004, BY + .6, .02), (BX1 + .004, BY + .6, BH), (BX1 + .004, BY, BH)], [(.1, 0), (.433, 0), (.433, .6), (.1, .6)], AZUL)
caixa((BX0 + BX1) / 2, BY + .3, BH + .012, BX1 - BX0 + .06, .68, .026, GRANITO, quina=.006)
caixa(-.1, BY - .14, .80, 1.12, .3, .028, TAMPO, quina=.005)     # prateleira de madeira do balcão
for x in (-.55, .35): caixa(x, BY - .1, .74, .03, .2, .1, FERRO)
caixa(-1.28, BY - .12, .42, .42, .2, .8, PLASTICO, quina=.02)    # vão escuro da foto
def pilha(x, y, n, l=.40):
    for i in range(n):
        r = random.uniform(-.05, .05); dx = random.uniform(-.008, .008)
        caixa(x + dx, y, BH + .046 + i * .037, l, l, .034, PAPELAO, rot=(0, 0, r), quina=.003)
        caixa(x + dx, y, BH + .063 + i * .037, l * .985, l * .985, .003, FENDA, rot=(0, 0, r), quina=0)
pilha(-1.42, BY + .36, 14); pilha(-.98, BY + .38, 16)
caixa(-.62, BY + .42, BH + .1, .2, .16, .15, INOX, quina=.01)
caixa(.3, BY + .42, BH + .075, .14, .14, .1, VERM, quina=.02)

area(-.25, -.02, 2.0, .7, .3, 5, (1., .97, .93), (math.radians(16), 0, 0))
# impressora de cupom
PX, PY, PZ = -.25, BY + .14, BH + .026
corpo = caixa(PX, PY + .02, PZ + .065, .145, .2, .13, PLASTICO, quina=.012)
caixa(PX, PY - .012, PZ + .1312, .092, .010, .003, FENDA, quina=0)
caixa(PX, PY + .035, PZ + .132, .125, .075, .006, PLASTICO, quina=.003)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.003, location=(PX + .055, PY - .055, PZ + .131)); C.object.data.materials.append(mat("luz", (0, 1, .2), emit=(.1, 1, .25), forca=5))
PL = .08; SEG = 60
me = bpy.data.meshes.new("papel"); vs = [(0, 0, 0)] * ((SEG + 1) * 2)
me.from_pydata(vs, [], [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(SEG)])
uvp = me.uv_layers.new()
for p in me.polygons:
    p.use_smooth = True
    for li in p.loop_indices: v = me.loops[li].vertex_index; uvp.data[li].uv = (v % 2, 1 - (v // 2) / SEG)
papel = bpy.data.objects.new("papel", me); sc.collection.objects.link(papel); me.materials.append(PAPEL); chaves(papel)
COMP = .18
def curva(u):  # posição do papel a u metros da fenda
    if u <= 0: return (PY - .012, PZ + .13 + u)
    a = .10 + 1.0 * max(0, u - .10) ** 2 * 30  # sobe reto e tomba para o cliente no fim
    y = PY - .012 + .22 * u - .9 * u * u * .55; z = PZ + .13 + u * (1 - .28 * u)
    return (y, z)
MEIO = .45                                                        # quanto do papel já saiu quando a rolagem termina
def linha(t): k = max(0, min(1, t)) * 14; return (math.floor(k) + suave(min(1, (k % 1) * 1.6))) / 14
def impresso(t, liso=False):  # t: de 0 a 1. sai linha a linha; na rolagem (liso) sobe sem parar, senão parece que a página engasga, e termina na mesma altura
    k = max(0, min(1, t)) * linha(MEIO) / MEIO if liso else linha(t); L = COMP * (.03 + .97 * min(1, k)); r = []
    for i in range(SEG + 1):   # dentro da impressora as fileiras se apertam, mas nunca no mesmo ponto: face sem área faz o papel sumir no render
        u = L - COMP * i / SEG; y, z = curva(u if u > -.03 else -.03 + (u + .03) * .08); r += [(PX - PL / 2, y, z), (PX + PL / 2, y, z)]
    return r

# ---------- cozinha ----------
caixa(-.35, 4.6, 1.4, 3.6, .1, 2.8, PAREDE, quina=0); caixa(-1.86, 2.4, 1.4, .1, 4.4, 2.8, PAREDE, quina=0); caixa(1.62, 2.4, 1.4, .1, 4.4, 2.8, PAREDE, quina=0)
caixa(-.2, 2.4, 2.82, 3.8, 4.6, .06, PAREDE, quina=0)
azulejo(-1.8, .2, 1.0, 2.1, 4.54, (.6, .4))
TETO = []
for x, y in ((-1.1, 1.5), (-.35, 1.7), (.45, 1.5), (-1.1, 3.2), (-.35, 3.2), (.45, 3.2)):
    caixa(x, y, 2.785, .3, .3, .012, LED, quina=0); TETO.append(area(x, y, 2.77, .28, .28, 15, (.84, .93, 1.)))
caixa(-.7, 4.15, .45, 2.1, .7, .9, INOX, quina=.01); caixa(-.7, 4.15, .915, 2.2, .76, .03, INOX)
for z in (1.75, 2.05): caixa(-1.6, 2.6, z, .32, 2.2, .025, INOX)
for i in range(16):
    y = 1.65 + (i % 8) * .27; z = 1.76 if i < 8 else 2.06; h = random.uniform(.1, .2)
    cil((-1.6, y, z), (-1.6, y, z + h), random.uniform(.05, .09), random.choice([BRANCO, INOX, BRANCO, VERDE, TAMPO]))
caixa(-1.1, 2.6, .9, .02, 2.2, .02, INOX); caixa(-1.5, 2.6, .45, .75, 2.3, .9, INOX, quina=.01)
for i in range(8): cil((-1.4 + i * .19, 4.05, .93), (-1.4 + i * .19, 4.05, .93 + random.uniform(.08, .3)), random.uniform(.04, .09), random.choice([INOX, BRANCO, INOX, TAMPO]))
caixa(-.1, 4.3, 1.75, .8, .5, .5, INOX, quina=.02)               # coifa
caixa(.25, 3.6, 1.0, .75, .7, 2.0, BRANCO, quina=.02)             # geladeira
caixa(.05, 3.24, 1.1, .02, .02, .5, INOX)
caixa(.82, 1.35, 1.0, .68, .06, 2.0, BRANCO, quina=.01); caixa(.98, 1.9, 1.05, .1, .9, 2.1, INOX, quina=.01)
caixa(-.45, 1.75, .9, 1.7, .5, .03, INOX); caixa(-.45, 1.75, .45, 1.7, .5, .88, INOX, quina=.01)
for i in range(5): caixa(-1.05 + i * .3, 1.75, .95, .26, .3, .07, random.choice([INOX, BRANCO, VERM]), quina=.01)

# ---------- mesas e varal ----------
if not FECHADA:
    mesa(-.98, -1.75, 4); cadeira(-1.72, -1.95, 78); cadeira(-.35, -1.45, -72); cadeira(-.95, -1.05, 6)
    cadeira(1.62, -1.35, -58); cadeira(1.95, -.8, -80); mesa(2.45, -1.75, -8); cadeira(2.4, -2.45, 176)
    mesa(-3.1, -2.6, 12); cadeira(-2.6, -3.2, 160); cadeira(-3.9, -2.4, 80)
    cadeira(1.12, -4.25, 152); cadeira(-1.25, -4.75, 205)
def varal(p1, p2, n, queda, luz):
    p1, p2 = Vector(p1), Vector(p2); pts = []
    for i in range(41): t = i / 40; p = p1.lerp(p2, t); p.z -= queda * 4 * t * (1 - t); pts.append(p)
    cu = bpy.data.curves.new("fio", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = .004; s = cu.splines.new("POLY"); s.points.add(40)
    for i, p in enumerate(pts): s.points[i].co = (*p, 1)
    o = bpy.data.objects.new("fio", cu); sc.collection.objects.link(o); cu.materials.append(FERRO)
    for i in range(n):
        p = pts[int((i + .5) / n * 40)]; cil(p, p - Vector((0, 0, .05)), .013, FERRO, v=10)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.03, location=p - Vector((0, 0, .078)), segments=20, ring_count=12); b = C.object; b.scale.z = 1.2; b.data.materials.append(LAMP)
        for f in b.data.polygons: f.use_smooth = True
        b.visible_shadow = False
        ponto(p.x, p.y, p.z - .08, luz, (1., .58, .24), .035)
varal((-3.6, -1.46, 3.06), (3.6, -1.46, 3.06), 13, .03, 5)
varal((-1.0, -6.2, 4.1), (-1.75, -1.46, 3.08), 8, .22, 6)
varal((3.4, -6.6, 4.0), (2.3, -1.46, 3.08), 8, .25, 6)

w = bpy.data.worlds.new("noite"); sc.world = w; w.use_nodes = True
bg = next(x for x in w.node_tree.nodes if x.type == "BACKGROUND"); bg.inputs[0].default_value = (.12, .17, .3, 1); bg.inputs[1].default_value = .035

# ---------- loja fechada ----------
CARTAZ = Vector((-.74, .082, 1.33)); CL, CA = .62, .877           # cardápio colado na porta, à esquerda da coluna
if FECHADA:
    DIA = "dia" in RESTO
    for o in list(sc.objects):                                      # tudo apagado; o que fica atrás da porta não aparece
        if o.type == "LIGHT": bpy.data.objects.remove(o)
        elif o.type == "MESH" and o.matrix_world.translation.y > .3: o.hide_render = True
    papel.hide_render = True
    def apaga(m, cor, rug):
        b = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED"); b.inputs["Emission Strength"].default_value = 0
        if cor: b.inputs["Base Color"].default_value = (*cor, 1); b.inputs["Roughness"].default_value = rug
    apaga(LAMP, (.62, .58, .50), .12); apaga(TUBO, (.72, .74, .74), .3); apaga(PLACA, None, 0); apaga(VIDRO, None, 0)
    ACO = mat("aco", (.20, .205, .21), .42, .55, ruido=(2.4, (.33, .335, .34), .28), relevo=.04, escala=(1, 1, 3.5))
    BARRA = mat("barra", (.13, .133, .137), .45, .6, ruido=(6, (.24, .24, .245), .3), relevo=.1)
    # porta de aço de enrolar: lâminas em meia-cana de 7,5 cm, cada uma um pouco fora do lugar
    PX0, PX1, PZ0, PZ1, PASSO_L, FUNDO = -1.75, 1.70, .10, 2.20, .075, .016; NX, NV = 24, 14; vs, fs = [], []
    n_l = int((PZ1 - PZ0) / PASSO_L) + 1; folga = [(random.uniform(-.0016, .0016), random.uniform(-.0012, .0012)) for _ in range(n_l)]
    for l in range(n_l):
        for k in range(NV + 1):
            u = k / NV; prof = FUNDO * math.sin(math.pi * u) ** .62 if 0 < u < 1 else 0
            for i in range(NX + 1):
                v = i / NX; vs.append((PX0 + (PX1 - PX0) * v, .115 - prof + folga[l][0] + folga[l][1] * math.sin(v * 7 + l) - .003 * math.sin(math.pi * v), PZ0 + (l + u) * PASSO_L))
    for l in range(n_l):
        for k in range(NV):
            for i in range(NX):
                a = (l * (NV + 1) + k) * (NX + 1) + i; fs.append((a, a + 1, a + NX + 2, a + NX + 1))
    me = bpy.data.meshes.new("porta"); me.from_pydata(vs, [], fs); o = bpy.data.objects.new("porta", me); sc.collection.objects.link(o); me.materials.append(ACO)
    for f in me.polygons: f.use_smooth = True
    caixa((PX0 + PX1) / 2, .105, .06, PX1 - PX0, .034, .10, BARRA, quina=.004); caixa((PX0 + PX1) / 2, .105, .008, PX1 - PX0, .03, .016, FERRO, quina=0)
    for x in (PX0 + .02, PX1 - .02): caixa(x, .085, 1.1, .05, .075, 2.2, BARRA, quina=.004)
    for x in (-1.15, 1.0):                                          # alças e, no meio, a fechadura
        cil((x - .07, .062, .075), (x + .07, .062, .075), .007, FERRO)
        for s_ in (-.07, .07): cil((x + s_, .062, .075), (x + s_, .095, .075), .007, FERRO)
    caixa(.62, .082, .98, .13, .022, .09, BARRA, quina=.005); cil((.62, .068, .98), (.62, .08, .98), .014, INOX)
    # o cardápio: folha presa com fita, que acompanha as lâminas de leve e se solta um pouco embaixo
    mc = mat("cardapio", rug=.55, img="cardapio.png"); N = 28; M_ = 40; vs, uv = [], []
    for j in range(M_ + 1):
        for i in range(N + 1):
            u, v = i / N, j / M_; z = CARTAZ.z + (v - .5) * CA; solta = .010 * math.sin(math.pi * u) * (1 - v) ** 2 + .004 * math.sin(math.pi * u) * math.sin(math.pi * v) + .020 * max(0, u - .8) * max(0, .25 - v) * 20 * .5
            vs.append((CARTAZ.x + (u - .5) * CL, CARTAZ.y - solta - .0010 * math.sin((z - PZ0) / PASSO_L * 2 * math.pi), z)); uv.append((u, v))
    fs = [(j * (N + 1) + i, j * (N + 1) + i + 1, (j + 1) * (N + 1) + i + 1, (j + 1) * (N + 1) + i) for j in range(M_) for i in range(N)]
    me = bpy.data.meshes.new("cardapio"); me.from_pydata(vs, [], fs); ul = me.uv_layers.new()
    for li, lo in enumerate(me.loops): ul.data[li].uv = uv[lo.vertex_index]
    for f in me.polygons: f.use_smooth = True
    o = bpy.data.objects.new("cardapio", me); sc.collection.objects.link(o); me.materials.append(mc)
    FITA = mat("fita", (.62, .52, .34), .28, verniz=.3)
    for sx in (-1, 1):
        for sz in (-1, 1): caixa(CARTAZ.x + sx * (CL / 2 - .012), CARTAZ.y - .0035, CARTAZ.z + sz * (CA / 2 - .012), .125, .0008, .042, FITA, rot=(0, sx * sz * math.radians(45 + random.uniform(-7, 7)), 0), quina=0)
    # mesas e cadeiras dobradas, encostadas na parede
    def dobrada(x, y, larg, alt, topo, giro, cai):
        bpy.ops.object.empty_add(location=(0, 0, 0)); e = C.object
        for s_ in (-1, 1): caixa(s_ * (larg / 2 - .011), 0, alt / 2, .022, .042, alt, MADEIRA, pai=e); caixa(s_ * (larg / 2 - .036), .03, alt / 2 - .03, .022, .036, alt - .08, MADEIRA, pai=e)
        if topo:
            for i in range(6): caixa(0, -.034, .12 + i * .117, .7, .022, .114, TAMPO, pai=e)
        else:
            for i in range(6): caixa(0, -.018, .30 + i * .066, larg - .02, .018, .056, MADEIRA, pai=e)
            for z in (.74, .85): caixa(0, -.018, z, larg, .018, .07, MADEIRA, pai=e)
        for z in (.08, .16): caixa(0, .02, z, larg - .06, .02, .03, MADEIRA, pai=e)
        e.location = (x, y, 0); e.rotation_euler = (math.radians(-cai), 0, math.radians(giro))
    for i in range(2): dobrada(-2.95 + i * .05, -.26 - i * .085, .60, .82, True, 2 - i * 3, 13)
    for i in range(4): dobrada(-2.22 + i * .025, -.27 - i * .075, .42, .92, False, random.uniform(-4, 4), 13)
    for i in range(3): dobrada(2.08 + i * .03, -.27 - i * .075, .42, .92, False, random.uniform(-4, 4), 13)
    def sol(rot, w, cor, ang):
        d = bpy.data.lights.new("sol", "SUN"); d.energy = w; d.color = cor; d.angle = math.radians(ang); o = bpy.data.objects.new("sol", d); o.rotation_euler = [math.radians(r) for r in rot]; sc.collection.objects.link(o)
    # por cima do muro: casa vizinha com caixa d'água
    CASA = mat("casa", (.42, .30, .20), .85, ruido=(1.4, (.62, .47, .33), .3), relevo=.15); TELHA = mat("telha", (.20, .07, .035), .8, ruido=(9, (.36, .15, .08), .25), relevo=.3); AGUA = mat("agua", (.03, .13, .36), .45)
    caixa(6.6, 8.5, 1.9, 6.4, 5, 3.8, CASA, quina=0); caixa(6.6, 5.9, 3.86, 6.8, .7, .12, TELHA, rot=(.28, 0, 0), quina=0); caixa(9.4, 10.5, 3.2, 5, 5, 6.4, REBOCO, quina=0)
    for x in (4.7, 7.0): caixa(x, 5.98, 2.55, .95, .06, .9, FERRO, quina=0); caixa(x, 5.94, 2.55, 1.1, .04, .05, MARQUISE, quina=0); caixa(x, 5.94, 2.07, 1.15, .1, .06, MARQUISE, quina=0)
    bpy.ops.mesh.primitive_cone_add(radius1=.50, radius2=.62, depth=.75, location=(5.5, 7.6, 4.35), vertices=40); C.object.data.materials.append(AGUA); cil((5.5, 7.6, 4.72), (5.5, 7.6, 4.80), .66, AGUA, v=40)
    if DIA:
        n, l = w.node_tree.nodes, w.node_tree.links; co = n.new("ShaderNodeTexCoord"); sx = n.new("ShaderNodeSeparateXYZ"); rp = n.new("ShaderNodeValToRGB"); l.new(co.outputs["Generated"], sx.inputs[0]); l.new(sx.outputs[2], rp.inputs[0]); l.new(rp.outputs[0], bg.inputs[0])
        rp.color_ramp.elements[0].color = (.62, .74, .88, 1); rp.color_ramp.elements[1].color = (.13, .30, .72, 1); rp.color_ramp.elements[1].position = .75; bg.inputs[1].default_value = .72
        sol((52, 0, -28), 4.3, (1., .86, .68), .7)
    else:
        bg.inputs[1].default_value = .22
        next(x for x in VIDRO.node_tree.nodes if x.type == "BSDF_PRINCIPLED").inputs["Specular IOR Level"].default_value = .04   # sem o poste refletido na janela
        ponto(-3.2, -6.4, 4.5, 900, (1., .72, .42), .12)            # luz do poste

# ---------- câmera ----------
def suave(t): t = max(0., min(1., t)); return t * t * (3 - 2 * t)
def entre(q, a, b): return suave((q - a) / (b - a))
def trilho(chaves, v0=None, v1=None):
    """curva sem trancos por todos os pontos: velocidade e aceleração contínuas. v0 e v1: velocidade nas pontas; None deixa a ponta solta"""
    x = np.array([k[0] for k in chaves], float); y = np.array([k[1] for k in chaves], float); n = len(x); h = np.diff(x); A = np.zeros((n, n)); B = np.zeros_like(y)
    for i in range(1, n - 1): A[i, i - 1:i + 2] = h[i - 1], 2 * (h[i - 1] + h[i]), h[i]; B[i] = 6 * ((y[i + 1] - y[i]) / h[i] - (y[i] - y[i - 1]) / h[i - 1])
    if v0 is None: A[0, 0] = 1
    else: A[0, :2] = 2 * h[0], h[0]; B[0] = 6 * ((y[1] - y[0]) / h[0] - np.array(v0))
    if v1 is None: A[-1, -1] = 1
    else: A[-1, -2:] = h[-1], 2 * h[-1]; B[-1] = 6 * (np.array(v1) - (y[-1] - y[-2]) / h[-1])
    m = np.linalg.solve(A, B)
    def f(t):
        t = max(x[0], min(x[-1], t)); i = min(n - 2, int(np.searchsorted(x, t, "right")) - 1); a, b = (x[i + 1] - t) / h[i], (t - x[i]) / h[i]
        return a * y[i] + b * y[i + 1] + ((a ** 3 - a) * m[i] + (b ** 3 - b) * m[i + 1]) * h[i] ** 2 / 6
    return f
RET = FORMATO == "retrato"; ASP = .5 if RET else 16 / 9
CORTE = 69                                                        # nas mãos: o papel tapa a lente e a cena passa para a bancada
O = Vector((-.2, 2.2, .9))                                        # meio da massa na bancada; igual à origem de lib/cena.ts
PF = O + (Vector((0, -.60, 0)) if RET else Vector((.53, -.02, 0)))  # onde o papel fica preso, embaixo do papel do site
alvo_y, alvo_z = curva(COMP - .055)
#        x, y, z,   olha x, y, z,   abertura horizontal, foco, diafragma, deslocamento x, y
CHEGA = (PX + .03, PY - .42, PZ + .33, PX, PY, PZ + .17, 36 if RET else 46, .45, .006, 0, 0)
CAM1 = [
    (0,   (.12, -7.1, 1.55, .05, 0, 1.95 if RET else 1.85, 35 if RET else 62, 7.0, .02, 0, 0)),
    (26,  (.38, -4.4, 1.5, .02, 0, 1.72, 37 if RET else 60, 4.6, .025, 0, 0)),
    (48,  (.34, -2.0, 1.45, -.18, .6, 1.38, 40 if RET else 56, 2.7, .02, 0, 0)),
    (66,  (-.10, -.55, 1.44, -.24, .62, 1.2, 38 if RET else 50, 1.22, .012, 0, 0)),
    (80,  CHEGA),
]
T_CORTE = CORTE / FPS; T_FIM = (TOTAL - 1) / FPS
CAM2 = [
    (0, CHEGA),
    (1.15, (PX + .016, alvo_y - .315, alvo_z + .10, PX + .012, alvo_y, alvo_z + .010, 37.5 if RET else 47.5, .315, .005, 0, 0)),
    (T_CORTE, (PX - .004, alvo_y - .275, alvo_z + .075, PX + .016, alvo_y, alvo_z + .026, 38 if RET else 48, .28, .005, 0, 0)),
]
FIM = math.degrees(2 * math.atan(math.tan(math.radians(17.5)) * ASP)); K = 2.03 if RET else 1.
CAM3 = [
    (T_CORTE, (*(PF + Vector((-.10, -.32, .27))), *(PF + Vector((.03, .02, .05))), 42 if RET else 54, .40, .006, 0, 0)),
    (3.35, (*(PF + Vector((-.045, -.27, .42))), *(PF + Vector((.0, .02, .01))), 41 if RET else 54, .49, .006, 0, 0)),
    (T_FIM, (O.x, O.y - .30 * K, O.z + .92 * K, *O, FIM, .97 * K, .004, 0 if RET else .19, -.57 if RET else 0)),
]
CX = -.2; CY = .84                                                # caixa sobre o balcão, na entrega
CAIXA = Vector((CX, CY, BH + .026)); DX, DY = (0, -.44) if RET else (.19, 0)
CAM4 = [
    (0,   (CX - .17, CY - .93, BH + .87, CX, CY - .02, BH + .15, 40 if RET else 60, 1.15, .012, DX, DY)),
    (2.1, (CX - .05, CY - .90, BH + .84, CX, CY - .06, BH + .08, 38.6 if RET else 57.5, 1.13, .011, DX, DY)),
    (T_FIM, (CX + .03, CY - .86, BH + .80, CX, CY - .16, BH + .06, 38 if RET else 56, 1.02, .009, DX, DY)),
]
if FECHADA:  # começa igual à loja aberta e para de frente para o cardápio
    dc = 1.12 if RET else 2.02
    CAM1 = [CAM1[0],
        (30, (.10, -4.5, 1.50, -.22, 0, 1.62, 36 if RET else 58, 4.6, .025, 0, 0)),
        (56, (-.46, -2.5 if RET else -2.9, 1.42, -.62, 0, 1.40, 36 if RET else 51, 2.7, .018, 0, 0)),
        (80, (CARTAZ.x, CARTAZ.y - dc, CARTAZ.z + .01, CARTAZ.x, CARTAZ.y, CARTAZ.z, 36 if RET else 46, dc, .006, 0, 0)),
    ]
if FILME:   # a mesma rolagem anda sempre o mesmo tanto na tela: a curva é percorrida pela velocidade que o olho vê
    c1 = trilho(CAM1); us = np.linspace(0, 80, 3001); ps = np.array([c1(u) for u in us]); dv = np.diff(ps, axis=0); mira = ps[:, 3:6] - ps[:, :3]; dist = np.linalg.norm(mira, axis=1); mira /= dist[:, None]
    olho = np.linalg.norm(dv[:, :3], axis=1) / dist[1:] + 1.1 * np.linalg.norm(np.diff(mira, axis=0), axis=1) + np.abs(dv[:, 6]) / 60
    nu = 60; olho = np.convolve(np.pad(olho, nu, "edge"), np.hanning(2 * nu + 1) / nu, "valid"); S = np.concatenate([[0], np.cumsum(olho)]); S /= S[-1]
    pp = np.linspace(0, 1, 2001); ritmo = np.array([1 - .8 * suave((p - .72) / .28) for p in pp]); R_ = np.concatenate([[0], np.cumsum((ritmo[1:] + ritmo[:-1]) / 2)]); R_ /= R_[-1]   # chega devagar
def camera(q):
    if FILME: return c1(float(np.interp(np.interp(q / (TOTAL - 1), pp, R_), S, us)))
    t = q / FPS
    if ENTREGA: v = trilho(CAM4, v1=[0] * 11)(t); solto = 1 - mj(t, T_FIM - 1, T_FIM)
    elif q < CORTE: v = trilho(CAM2, v0=[0] * 11)(t); solto = mj(t, 0, .8)
    else: v = trilho(CAM3, v1=[0] * 11)(t); solto = 1 - mj(t, 3.8, T_FIM - .2)
    v = v.copy()
    for i in range(3): v[i] += .0028 * solto * vago(t * .8, 11 + i * 3) * v[7] ** .5; v[3 + i] += .0016 * solto * vago(t * .8, 31 + i * 3)   # câmera na mão, bem de leve
    return v
cd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cd); sc.collection.objects.link(cam); sc.camera = cam
cd.sensor_fit = "HORIZONTAL"; cd.clip_start = .01; cd.dof.use_dof = True
for q in range(TOTAL):
    x, y, z, ax, ay, az, ang, foco, diaf, dx, dy = camera(q)
    cam.location = (x, y, z); cam.rotation_euler = (Vector((ax, ay, az)) - Vector((x, y, z))).to_track_quat("-Z", "Y").to_euler()
    cd.angle = math.radians(ang); cd.dof.focus_distance = foco; cd.dof.aperture_fstop = cd.lens / 1000 / (2 * max(diaf, .001)); cd.shift_x, cd.shift_y = dx, dy
    cam.keyframe_insert("location", frame=q); cam.keyframe_insert("rotation_euler", frame=q)
    for c in ("lens", "shift_x", "shift_y"): cd.keyframe_insert(c, frame=q)
    cd.dof.keyframe_insert("focus_distance", frame=q); cd.dof.keyframe_insert("aperture_fstop", frame=q)
def reto(d):  # sem suavizar entre os quadros: no corte, a câmera não pode deslizar
    for cb in d.animation_data.action.layers[0].strips[0].channelbags:
        for fc in cb.fcurves:
            for kp in fc.keyframe_points: kp.interpolation = "CONSTANT" if kp.co[0] == CORTE - 1 and MAOS else "LINEAR"
reto(cam); reto(cd)

# ---------- mãos ----------
LUVA = material_luva(); VERMELHO = material_tecido("camisa", (.21, .006, .009)); DOLMA = material_tecido("dolma", (.70, .69, .66))
def mistura_m(a, b, t):
    pa, ra, _ = a.decompose(); pb, rb, _ = b.decompose(); return Matrix.Translation(pa.lerp(pb, t)) @ ra.slerp(rb, t).to_matrix().to_4x4()
def mover_m(M, d): return Matrix.Translation(Vector(d)) @ M

def folha(t):  # quanto do papel já saiu, nas mãos
    return MEIO + (1 - MEIO) * max(0, min(1, t / .85))
if FECHADA:
    def momento(q): pass
elif FILME:
    def momento(q): f = lambda q: impresso(MEIO * max(0, min(1, (q / (TOTAL - 1) - .80) / .20)), True); mover(papel, f(q - .5), f(q + .5), q)
elif MAOS:
    # o atendente, atrás do balcão, alcança o canto de cima do papel, prende e destaca
    gy, gz = curva(COMP - .017); by, bz = curva(COMP - .03); GA = Vector((PX + .026, gy, gz)); tg = Vector((0, gy - by, gz - bz)).normalized(); nA = Vector((0, -tg.z, tg.y))
    fim2 = trilho(CAM2, v0=[0] * 11)(T_CORTE); LENTE = Vector(fim2[:3]); MIRA = (Vector(fim2[3:6]) - LENTE).normalized(); centro = Vector((PX, *curva(COMP * .56)))
    def solta_v(t): return mj(t, 1.62, 2.62) / mj(T_CORTE, 1.62, 2.62)
    def voo(t):  # papel e mão juntos, depois da pinça: estica, destaca de um lado para o outro e vem para a lente
        puxa = mj(t, 1.36, 1.52); r = mj(t, 1.47, 1.80); v = solta_v(t)
        giro = Matrix.Rotation(math.radians(-1.2 * puxa - 8 * r - 7 * v), 4, "Y") @ Matrix.Rotation(math.radians(4 * r + 8 * v), 4, "X") @ Matrix.Rotation(math.radians(-5 * r + 4 * v), 4, "Z")
        sobe = Vector((.0008, 0, .0016)) * puxa + Vector((.008, .004, .022)) * r; para = LENTE + MIRA * .058 - GA - giro.to_3x3() @ (centro - GA)
        return Matrix.Translation(GA + sobe * (1 - v) + para * v + Vector((.018, .0, .012)) * 4 * min(1, v) * (1 - min(1, v))) @ giro @ Matrix.Translation(-GA)
    mA = Mao("atendente", -1, VERMELHO, LUVA, (PX + .40, 1.36, 1.44), (.6, .1, -1), sem=.4, passo=PASSO, corpo=.35, livre=lambda t: 1 - mj(t, .85, 1.22))
    def poseA(t): return mistura(mistura("solta", "abre", mj(t, .42, .98)), "pinca", mj(t, 1.08, 1.34))
    def estA(q):
        t = q / FPS; pose = dedos_vivos(poseA, t, .4, 1 - mj(t, 1., 1.3)); vem = mj(t, .28, 1.26); leva = solta_v(t)
        M = mA.pinca(pose, GA, nA, Vector((-.75 + .16 * (1 - vem) + .10 * leva, 0, -.66 - .22 * (1 - vem))), .03)
        d = Vector((.16, .24 * (1 - mj(t, .24, 1.0)) / max(1e-6, 1 - vem) if vem < 1 else 0, -.03)) * (1 - vem) + Vector((.015, 0, .055)) * arco(t, .28, 1.26)   # sobe por trás da impressora, passa os dedos à frente do papel e só então desce nele
        return pose, voo(t) @ mover_m(M, d)
    mA.animar(estA, 0, CORTE, ref=38)
    def papelA(t):
        k = arco(t, 1.42, 2.5); m = voo(t); r = []
        for i, p in enumerate(impresso(folha(t))):
            d = COMP * (i // 2) / SEG; p = Vector(p); p.y -= 2.6 * k * max(0, d - .02) ** 2 + .0012 * k * math.sin(d * 46 - t * 21); r.append(tuple(m @ p) if t > 1.36 else tuple(p))   # a ponta de baixo fica para trás
        return r

    # do outro lado do corte: o papel desce da lente para a bancada, o pizzaiolo prende e o atendente solta
    YG = .004                                                     # altura, no papel, onde a mão segura a borda direita
    ini3 = trilho(CAM3, v1=[0] * 11)(T_CORTE); LB = Vector(ini3[:3]); MB = (Vector(ini3[3:6]) - LB).normalized(); QB = Matrix((lado_b := Vector((1, 0, 0)), (-MB).cross(lado_b).normalized(), -MB)).transposed().to_quaternion()
    def pousa(t, b): i0 = mj(T_CORTE, T_CORTE - .42, b); return (mj(t, T_CORTE - .42, b) - i0) / (1 - i0)          # já sai andando do corte
    def vooB(t):
        g, h = pousa(t, 3.42), pousa(t, 3.30); k = 4 * g * (1 - g); rot = QB.slerp(Quaternion(), max(0, min(1, h)))
        return Matrix.Translation(PF + (LB + MB * .060 - PF) * (1 - g) + Vector((.035, .02, .015)) * k) @ (rot @ Quaternion((0, 0, 1), math.radians(5) * k)).to_matrix().to_4x4()
    def perfil(t, arrasta=1):  # linha do meio do papel, de baixo para cima. Os quatro dedos o sustentam por 7 cm; o resto pende. arrasta: os dedos, ao sair, erguem um pouco o papel
        h = pousa(t, 3.30); cai = mj(t, 3.90, 4.07); alt = (.0265 * h) * (1 - cai) + .0009 * cai + arrasta * .0064 * arco(t, 3.66, 3.96); k = arco(t, T_CORTE - .3, 3.6); r = []
        for i in range(SEG + 1):
            y = COMP * (i / SEG - .5); d = y - YG; mole = max(0, d) + min(0, d + .072); z = alt - (.8 + 1.7 * h) * mole * mole * (1 - cai) + 1.6 * k * min(0, d) ** 2 + .0010 * k * math.sin(y * 44 + t * 19); preso = mj(t, 3.44, 3.64) * mj(y, YG + .006, YG + .054); z = z * (1 - preso) + .0008 * preso; r.append((y, z if h < .9 else max(.0008 + .0005 * math.sin(y * 70) ** 2, z)))
        return r
    def alisa(t): return Vector((-.002, -.0035, 0)) * mj(t, 4.0, 4.34)                                                  # o papel cede um pouco debaixo dos dedos
    ACERTO = Vector((.002, .0035, 0))
    def papel_mundo(t):
        pts = perfil(t); m = Matrix.Translation(ACERTO + alisa(t)) @ vooB(t); r = []
        for i in range(SEG + 1):
            y, z = pts[SEG - i]; r += [tuple(m @ Vector((-PL / 2, y, z))), tuple(m @ Vector((PL / 2, y, z)))]
        return r
    mB = Mao("atendente2", 1, VERMELHO, LUVA, PF + Vector((.60, -.26, .50)), (.2, -1, -.3), sem=1.7, passo=PASSO, corpo=.35, livre=lambda t: mj(t, 3.98, 4.25))
    iG = round((YG / COMP + .5) * SEG)
    def poseB(t): return mistura(mistura("oferece", "ofereceu", mj(t, 3.66, 3.84)), "solta", mj(t, 4.0, 4.6))
    def estB(q):
        t = q / FPS; pose = dedos_vivos(poseB, t, 1.7, .06 + .94 * mj(t, 3.95, 4.3)); z = perfil(min(t, 3.80), 0)[iG][1]; sai = mj(t, 3.66, 4.52)
        M = mB.pinca(mistura(pose, pose, 0), Vector((PL / 2 - .014, YG, z - .0011)), (-.24, .05, -.97), (-.94, .22, .25), 0); g = pousa(t, 3.42)
        W = Matrix.Translation(ACERTO) @ vooB(t); M = mover_m(W @ M, Vector((.58, -.16, .02)) * sai - Vector((0, 0, .004)) * mj(t, 3.62, 3.74) + Vector((-.01, -.01, .085)) * arco(t, 3.86, 4.66))
        k = mj(t, 3.77, 3.90)                                                                                          # ao sair de baixo do papel, a mão não entra na bancada
        return pose, mover_m(M, Vector((0, 0, max(0, .904 - mB.baixo(pose, M)))) * k) if k else M
    mB.animar(estB, CORTE - 1, TOTAL, ref=105)
    fP = Vector((.56, -.74, -.27)) if RET else Vector((.36, -.88, -.27))
    mP = Mao("pizzaiolo", 1, DOLMA, LUVA, PF + (Vector((-.50, .56, .52)) if RET else Vector((-.30, .72, .52))), (-1, .3, -.6), sem=3.1, passo=PASSO, corpo=.35, livre=lambda t: 1 - mj(t, 3.35, 3.66) + mj(t, 4.36, 4.62))
    def poseP(t):
        aperta = mj(t, 3.60, 3.74) * (1 - mj(t, 4.28, 4.45)); p = mistura(mistura("solta", "plana", mj(t, 3.02, 3.64)), "solta", mj(t, 4.38, 4.85)); return {**p, "ind": tuple(np.array(p["ind"]) + np.array((0, 3, -4, -5)) * aperta), "med": tuple(np.array(p["med"]) + np.array((0, 3, -4, -5)) * aperta)}
    def estP(q):
        t = q / FPS; vem = mj(t, 2.66, 3.66); vai = mj(t, 4.36, 5.34); pose = dedos_vivos(poseP, t, 3.1, 1 - .85 * mj(t, 3.4, 3.66) + .85 * mj(t, 4.36, 4.6))
        toque = PF + Vector((-.014, .062 - .036 * mj(t, 3.98, 4.38), .0012)); longe = Vector((-.36, .36, .05)) if RET else Vector((-.16, .48, .07))
        frente = fP + Vector((-.18, .10, .10)) * (1 - vem) + Vector((.10, .04, .16)) * vai                                # o punho gira ao chegar e ao sair
        pose = mP.pousa(pose, frente, k=mj(t, 3.3, 3.62) * (1 - mj(t, 4.38, 4.6))); return pose, mover_m(mP.apoio(pose, toque, frente), longe * (1 - vem) + Vector((0, 0, .075)) * arco(t, 2.72, 3.72) + longe * 1.45 * vai + Vector((0, 0, .06)) * arco(t, 4.32, 5.1))
    mP.animar(estP, CORTE - 1, TOTAL, ref=112)

    # a bancada do pizzaiolo só existe depois do corte
    BANC = mat("bancada", rug=.62, img="bancada.png", relevo=.06)
    X0, X1, Y0, Y1 = O.x - 1.30, O.x + 1.40, O.y - 1.35, O.y + .45
    so_b = [plano([(X0, Y0, .9), (X1, Y0, .9), (X1, Y1, .9), (X0, Y1, .9)], [(0, 0), (1, 0), (1, 1), (0, 1)], BANC), caixa((X0 + X1) / 2, (Y0 + Y1) / 2, .448, X1 - X0, Y1 - Y0, .9, INOX, quina=0)]
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=O, segments=96, ring_count=48); bola_m = C.object; bola_m.scale = (.0632, .0628, .056)
    uvb = bola_m.data.uv_layers.active.data
    for p in bola_m.data.polygons:
        p.use_smooth = True
        for li in p.loop_indices: v = bola_m.data.vertices[bola_m.data.loops[li].vertex_index].co; uvb[li].uv = (.5 + v.x * .36, .5 + v.y * .36)
    BOLA = mat("bola", rug=.75, img="../../public/img/bola.webp", relevo=.1); bola_m.data.materials.append(BOLA); so_b.append(bola_m)
    so_b.append(area(O.x, O.y - .1, 2.76, 1.0, .5, 9.5, (1., .87, .70)))
    tira = [o for o in sc.collection.objects if o.type == "MESH" and o not in so_b and -1.45 < o.location.x < 1.3 and 1.2 < o.location.y < 2.7 and o.location.z < 2.2 and max(o.dimensions) < 2.4 and not o.name.startswith(("atend", "pizza"))]
    luz_papel = next(x for x in PAPEL.node_tree.nodes if x.type == "BSDF_PRINCIPLED").inputs["Emission Strength"]
    def momento(q):
        b = q >= CORTE
        for o in so_b: o.hide_render = not b
        for o in tira: o.hide_render = b
        for o in TETO: o.data.energy = 2.2 if b else 15
        t = q / FPS; luz_papel.default_value = .08 + .10 * (1 - mj(t, T_CORTE, 3.0)) if b else .5 - .25 * mj(t, 1.7, T_CORTE)
        mA.ver(t > .2 and not b); mB.ver(b and t < 4.85); mP.ver(b and t > 2.6 and t < 5.3); papel.matrix_world = Matrix()
        f = papel_mundo if b else papelA; mover(papel, f((q - .5) / FPS), f((q + .5) / FPS), q)
        if b: mB.quadro(q); mP.quadro(q)
        elif t > .2: mA.quadro(q)
else:
    # ---------- a caixa ----------
    LADO = .42; ALT = .042; KRAFT = mat("kraft", (.60, .56, .47), .8, ruido=(30, (.68, .64, .55), .3), relevo=.08); TAMPA = mat("tampa", rug=.8, img="tampa.png", relevo=.03)
    for o in list(sc.collection.objects):   # libera o balcão
        if o.type == "MESH" and -.80 < o.location.x < .42 and BY < o.location.y < 1.2 and BH + .03 < o.location.z < 1.4: o.hide_render = True
    raizc = bpy.data.objects.new("caixa", None); sc.collection.objects.link(raizc); tampa = bpy.data.objects.new("eixo", None); sc.collection.objects.link(tampa); tampa.parent = raizc; tampa.location = (0, -LADO / 2, ALT)
    e = .003
    caixa(0, 0, e / 2, LADO, LADO, e, KRAFT, quina=0, pai=raizc)
    for x, y, l, p in ((0, -LADO / 2, LADO, e), (0, LADO / 2, LADO, e), (-LADO / 2, 0, e, LADO), (LADO / 2, 0, e, LADO)): caixa(x, y, ALT / 2, l, p, ALT, KRAFT, quina=.0008, pai=raizc)
    LT = LADO + .008
    caixa(0, LT / 2, .0015, LT, LT, e, KRAFT, quina=.0008, pai=tampa)
    for x, y, l, p in ((0, LT, LT, e), (-LT / 2, LT / 2, e, LT), (LT / 2, LT / 2, e, LT)): caixa(x, y, -.017, l, p, .036, KRAFT, quina=.0008, pai=tampa)
    a = plano([(-LT / 2 + .001, .001, .0036), (LT / 2 - .001, .001, .0036), (LT / 2 - .001, LT - .001, .0036), (-LT / 2 + .001, LT - .001, .0036)], [(0, 0), (1, 0), (1, 1), (0, 1)], TAMPA); a.parent = tampa
    def abertura(q):
        t = q / FPS; return math.radians(86 * (1 - mj(t, .10, 1.42)) + .9 * math.exp(-((t - 1.52) / .09) ** 2) * (t > 1.42))
    def lugar(q): t = q / FPS; e = mj(t, 1.86, 3.0); return CAIXA + Vector((0, -.115 * e, 0)), math.radians(-4 + 5.5 * mj(t, 1.92, 3.04))
    for k in range(-2, 2 * TOTAL + 3):
        q = k / 2; p, g = lugar(q); raizc.location = p; raizc.rotation_euler = (0, 0, g); tampa.rotation_euler = (abertura(q), 0, 0)
        raizc.keyframe_insert("location", frame=q); raizc.keyframe_insert("rotation_euler", frame=q); tampa.keyframe_insert("rotation_euler", frame=q)
    maos = []
    def tronco(q): t = q / FPS; return -.045 * mj(t, .1, 1.3) - .055 * mj(t, 1.8, 2.9) + .10 * mj(t, 2.9, 3.5) + .05 * mj(t, 3.05, 3.8)   # o corpo se inclina para empurrar e depois se afasta
    def sai(q): return -1.0 * mj(q / FPS, 3.0, 4.6)   # e sai andando para o lado: atrás dele há outro balcão
    for s_ in (1, -1):  # a mão direita do atendente fica à esquerda de quem olha
        dt = .0 if s_ > 0 else .085                                          # uma mão sempre um pouco atrás da outra
        m = Mao(f"entrega{s_}", s_, VERMELHO, LUVA, lambda q, s_=s_: (CX - .175 * s_ + sai(q), 1.50 + tronco(q), 1.47), (-.8 * s_, .2, -.6), sem=.7 + s_, passo=PASSO, livre=lambda t, dt=dt: mj(t, 3.02 + dt, 3.35 + dt))
        def est(q, m=m, s_=s_, dt=dt):
            t = q / FPS; p, g = lugar(q); f = abertura(q); B = Matrix.Translation(p) @ Matrix.Rotation(g, 4, "Z") @ Matrix.Translation((0, -LADO / 2, ALT)) @ Matrix.Rotation(f, 4, "X")
            R = B.to_3x3(); n = R @ Vector((0, 0, 1)); d = R @ Vector((.12 * s_, -1, 0)); x = -.125 * s_
            a0, a1 = .62 + dt, 1.34 + dt; muda = mj(t, a0, a1); aperta = mj(t, 1.36 + dt, 1.50 + dt) * (1 - mj(t, 1.56, 1.76)) + .7 * mj(t, 1.78, 1.95) * (1 - mj(t, 2.85, 3.02))
            def ps(t): return mistura(mistura(mistura("aba", "abaabre", mj(t, a0 - .06, a0 + .16)), "plana", mj(t, a0 + .10, a1)), "solta", mj(t, 3.06 + dt, 3.6 + dt))
            pose = dedos_vivos(ps, t, 2.2 + s_, .06 + .94 * mj(t, 3.05, 3.4)); k = .5 * aperta
            pose = {**pose, **{j: tuple(np.array(pose[j]) + np.array((1.2 * (1 if j == "ind" else 0), 5, -5, -6)) * k) for j in ("ind", "med", "ane", "min")}}
            encosto = R @ Vector((.16 * s_, -.95, 0)) + Vector((0, 0, -.30 + .07 * aperta)); pose = m.pousa(pose, encosto, n, mj(t, a0 + .25, a1) * (1 - mj(t, 3.02 + dt, 3.25 + dt)))
            desliza = -.020 * mj(t, 1.45 + dt, 1.80 + dt)                             # as palmas escorregam até onde vão empurrar
            M1 = m.pinca(mistura("aba", "abaabre", mj(t, a0 - .06, a0 + .16)), B @ Vector((x, LT - .022, .0040)), n, d, 0)
            M2 = m.apoio(pose, B @ Vector((x * (.94 if s_ > 0 else .88), LT * (.60 if s_ > 0 else .625) + desliza, .0036)), encosto, n)
            vai = mj(t, 3.04 + dt, 4.2 + dt)
            return pose, mover_m(mistura_m(M1, M2, muda), n * .030 * arco(t, a0, a1) + Vector((sai(q - 2.5) + .03 * s_ * vai, .24 * vai, .05 * vai)) + Vector((0, 0, .075)) * arco(t, 2.98 + dt, 3.95 + dt))
        m.animar(est, 0, TOTAL); maos.append(m)
    # corpo do atendente: camisa e avental, sem rosto
    N, A = 90, 160; h = np.linspace(.78, 1.62, N)[:, None]; an = np.linspace(0, 2 * np.pi, A, endpoint=False); o1 = np.sin(h * 26 + 2.2 * np.sin(an * 2) + an) ; o2 = np.sin(an * 7 + h * 9)
    alarga = 1 + .16 * np.clip((h - 1.05) / .4, 0, 1) - .55 * np.clip((h - 1.50) / .12, 0, 1) ** 2; r = 1 + .012 * o1 + .010 * o2
    vs = np.stack([(CX + .185 * alarga * r * np.cos(an)), 1.50 + .125 * alarga * r * np.sin(an), np.broadcast_to(h, (N, A))], -1).reshape(-1, 3) * 1000
    corpo_a = bpy.data.objects.new("corpo", malha("corpo", vs, grade(N, A), VERMELHO)); sc.collection.objects.link(corpo_a); AVENTAL = material_tecido("avental", (.016, .016, .018)); corpo_a.data.materials.append(AVENTAL)
    for p in corpo_a.data.polygons:
        c = p.center; lx = abs(c.x - CX)
        if c.y < 1.50 and lx < (.165 if c.z < 1.22 else .165 - (c.z - 1.22) * .38) and c.z < 1.43: p.material_index = 1
    for q in range(TOTAL + 1): corpo_a.location.x = sai(q); corpo_a.location.y = tronco(q); corpo_a.keyframe_insert("location", frame=q)
    area(CX, .15, 2.35, 1.0, .4, 5, (1., .95, .88), (math.radians(28), 0, 0))
    def momento(q):
        papel.hide_render = True
        for m in maos: m.quadro(q)

# ---------- saída ----------
if "fluxo" in RESTO:
    # para onde vai cada ponto da imagem entre um quadro e o seguinte. O site desloca as fotos por este mapa, e a câmera anda sem saltos
    W = int(LARG); H = W * 2 if RET else W * 9 // 16; sc.render.resolution_x, sc.render.resolution_y = W, H; vistas = []
    for q in range(TOTAL):
        sc.frame_set(q); dg = C.evaluated_depsgraph_get(); P = cam.calc_matrix_camera(dg, x=W, y=H); vistas.append((cam.matrix_world.copy(), np.array(P @ cam.matrix_world.inverted())))
    f = lambda q: np.array(impresso(MEIO * max(0, min(1, (q / (TOTAL - 1) - .80) / .20)), True)); tudo = np.zeros((TOTAL - 1, H, W, 2), np.float32)
    gx, gy = np.meshgrid((np.arange(W) + .5) / W * 2 - 1, 1 - (np.arange(H) + .5) / H * 2); tela = np.stack([gx, gy], -1).reshape(-1, 2)
    from mathutils.bvhtree import BVHTree
    vs, fs = [], []; dg = C.evaluated_depsgraph_get()                               # a loja inteira numa malha só; o papel, que anda, fica à parte
    for o in sc.objects:
        if o.type not in ("MESH", "CURVE", "FONT") or o.hide_render or o == papel: continue
        e = o.evaluated_get(dg); me = e.to_mesh(); n = len(vs); vs += [o.matrix_world @ v.co for v in me.vertices]; fs += [[n + i for i in p.vertices] for p in me.polygons]; e.to_mesh_clear()
    loja = BVHTree.FromPolygons(vs, fs); fp = [list(p.vertices) for p in papel.data.polygons]; print("FLUXO malha", len(fs), flush=True)
    for q in range(TOTAL - 1):
        folha_ = (f(q - .5) + f(q + .5)) / 2; tp = BVHTree.FromPolygons(folha_.tolist(), fp); M, V0 = vistas[q]; V1 = vistas[q + 1][1]; ori = M.translation
        inv = np.linalg.inv(V0); p = np.concatenate([tela, np.full((len(tela), 1), .5), np.ones((len(tela), 1))], 1) @ inv.T; dirs = p[:, :3] / p[:, 3:] - np.array(ori); dirs /= np.linalg.norm(dirs, axis=1)[:, None]
        anda = (f(q + 1.5) - f(q - .5)) / 2; pontos = np.ones((len(tela), 4)); fundo = np.full((H + 2, W + 2), 1e6)
        for i, d in enumerate(dirs):
            d = Vector(d); onde, _, _, longe = loja.ray_cast(ori, d); no_papel, _, face, perto = tp.ray_cast(ori, d)
            if no_papel or onde is not None: fundo[1 + i // W, 1 + i % W] = min(perto or 1e6, longe or 1e6)
            if no_papel and (onde is None or perto < longe): pontos[i, :3] = np.array(no_papel) + anda[fp[face]].mean(0)
            elif onde is None: pontos[i] = (*d, 0)
            else: pontos[i, :3] = onde
        c = pontos @ V1.T; anda_ = (((c[:, :2] / c[:, 3:]) - tela) * (.5, -.5)).reshape(H, W, 2)       # em fração da imagem, y para baixo
        viz = np.stack([fundo[1 + j:1 + j + H, 1 + i:1 + i + W] for j in (-1, 0, 1) for i in (-1, 0, 1)]); k = viz.argmin(0); jj, ii = np.mgrid[:H, :W]   # a borda segue o que está na frente: peça fina não serrilha
        tudo[q] = anda_[np.clip(jj + k // 3 - 1, 0, H - 1), np.clip(ii + k % 3 - 1, 0, W - 1)]
        if q % 25 == 0: print("FLUXO", q, flush=True)
    tudo.tofile(os.path.join(SAIDA, f"fluxo-{FORMATO}.bin")); print("FLUXO pronto", W, H, float(np.abs(tudo).max()), flush=True); sys.exit()
if not FILME:   # a calçada fica atrás da câmera: sem ela, cada quadro sai na metade do tempo. As luzes continuam
    for o in sc.collection.objects:
        if o.type == "MESH" and o.matrix_world.translation.y < -.6 and not (o.matrix_world.translation.z < .1 and max(o.dimensions) > 2): o.hide_render = True   # menos o piso
pr = C.preferences.addons["cycles"].preferences; pr.compute_device_type = "HIP"; pr.get_devices()
for d in pr.devices: d.use = d.type == "HIP"
sc.render.engine = "CYCLES"; cy = sc.cycles; cy.device = "GPU"; cy.samples = int(AMOSTRAS); cy.use_denoising = True; cy.denoiser = "OPENIMAGEDENOISE"
cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.max_bounces = 6; cy.sample_clamp_indirect = 4; cy.caustics_reflective = cy.caustics_refractive = False
cy.seed = 3; sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .5; sc.render.use_persistent_data = True
W = int(LARG); H = W * 2 if RET else W * 9 // 16
sc.render.resolution_x = W; sc.render.resolution_y = H; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = .35 if "dia" in RESTO else .15
sc.render.image_settings.file_format = "PNG"
lista = range(int(QUADROS.split("-")[0]), int(QUADROS.split("-")[1]) + 1) if "-" in QUADROS else [int(q) for q in QUADROS.split(",")]
for q in lista:
    alvo = os.path.join(SAIDA, f"{q:03d}.png")
    if os.path.exists(alvo) and "-" in QUADROS: continue
    sc.render.use_motion_blur = not MAOS or q not in (CORTE - 1, CORTE)              # no primeiro quadro depois do corte, o borrão misturaria as duas cenas
    sc.render.use_persistent_data = sc.render.use_motion_blur                         # sem isto, a mão do quadro parado fica guardada e segue sem borrão nos seguintes
    momento(q); sc.frame_set(q); sc.render.filepath = alvo; bpy.ops.render.render(write_still=True); print("QUADRO", q, flush=True)
