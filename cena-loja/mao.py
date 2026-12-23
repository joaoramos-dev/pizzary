# Mão enluvada (nitrila preta) e manga. Medidas em milímetros; o objeto sai em metros.
# Mão direita, palma para baixo: +Y aponta para os dedos, -X para o polegar, +Z para o dorso. A origem é o pulso.
# A malha é uma mão escaneada (mao.npz, feito por mao-base.py). Cada junta só dobra para onde a de uma pessoa dobra.
import bpy, math, functools, os
import numpy as np
from mathutils import Vector, Matrix

V = lambda *a: np.array(a, dtype=np.float32)
def rz(v, g): c, s = math.cos(g), math.sin(g); return V(c * v[0] - s * v[1], s * v[0] + c * v[1], v[2])
def uni(v): return v / max(1e-6, np.linalg.norm(v))
def gira(e, g):  # rotação de g radianos em volta de e
    e = uni(np.asarray(e, float)); K = np.array([[0, -e[2], e[1]], [e[2], 0, -e[0]], [-e[1], e[0], 0]]); return np.eye(3) + math.sin(g) * K + (1 - math.cos(g)) * K @ K
def quadro3(d, lado): d = uni(np.asarray(d, float)); x = uni(lado - d * (lado @ d)); return np.stack([x, d, np.cross(x, d)], 1)   # colunas: lado, direção, dorso

_D = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "mao.npz"))
MV, MF, MW, NOMES = _D["v"].astype(np.float64), _D["f"], _D["w"].astype(np.float64), [str(n) for n in _D["nomes"]]
JR = {k: _D["j_" + k].astype(np.float64) for k in ("ind", "med", "ane", "min", "pol")}; CARPO = dict(zip(("ind", "med", "ane", "min"), _D["carpo"].astype(np.float64)))
DEDOS = ("ind", "med", "ane", "min"); ABRE = {"ind": 3, "med": 0, "ane": -3, "min": -8}    # abertura da mão em repouso, em graus
def _normais(v, f):
    a, b, c, d = (v[f[:, i]] for i in range(4)); n = np.cross(c - a, d - b); r = np.zeros_like(v)
    for i in range(4): np.add.at(r, f[:, i], n)
    return r / np.linalg.norm(r, axis=1)[:, None]
def _apruma(v):  # antebraço no eixo da manga: tira a inclinação que ele tem no escaneamento
    b = v[:, 1] < -15; y = v[b, 1]; k = np.clip((8 - v[:, 1]) / 45, 0, 1); k = k * k * (3 - 2 * k); v = v.copy(); faixas = np.arange(-72, -15, 6)
    for e, alvo in ((0, 0.), (2, -1.)): c = [(v[b][np.abs(y - f) < 4, e].max() + v[b][np.abs(y - f) < 4, e].min()) / 2 for f in faixas]; p = np.polyfit(faixas, c, 1); v[:, e] -= k * (np.polyval(p, np.minimum(v[:, 1], -15)) - alvo)
    return v
MV = _apruma(MV); MN = _normais(MV, MF); MV = MV + MN * .45                                              # a luva tem espessura
_r = {k: JR[k][1:] - JR[k][:-1] for k in JR}; COMPR = {k: np.linalg.norm(_r[k], axis=1) for k in JR}
def _polpa(k, dorso, onde):
    """vértice no meio da polpa: na ponta do dedo, do lado oposto à unha"""
    a, b = JR[k][2], JR[k][3]; d = uni(b - a); L = np.linalg.norm(b - a); t = (MV - a) @ d; perto = (np.abs(t - onde * L) < 2.6) & (np.linalg.norm(MV - a - np.outer(t, d), axis=1) < 14)
    i = np.flatnonzero(perto); return int(i[np.argmin(MV[i] @ uni(dorso - d * (dorso @ d)))])
def _unha():  # o polegar é mais largo que grosso: a direção fina é a da unha
    a, b = JR["pol"][2], JR["pol"][3]; d = uni(b - a); t = (MV - a) @ d; p = MV[(t > 4) & (t < 24) & (np.linalg.norm(MV - a - np.outer(t, d), axis=1) < 16)]; p = p - p.mean(0); p = p - np.outer(p @ d, d)
    n = np.linalg.svd(p, full_matrices=False)[2][1]; return n if n[2] - n[0] > 0 else -n
UNHA = _unha(); POLPA = {k: _polpa(k, np.array([0, 0, 1.]), .62) for k in DEDOS}; POLPA["pol"] = _polpa("pol", UNHA, .60)
# referências de repouso: lado e direção de cada osso
_lado = {k: uni(np.cross(uni(JR[k][3] - JR[k][0]) * [1, 1, 0], [0, 0, 1.])) for k in DEDOS}
QR = {k: [quadro3(r, _lado[k]) for r in _r[k]] for k in DEDOS}
_u = [uni(r) for r in _r["pol"]]; EIXO = uni(np.cross(_u[1], -UNHA))                    # dobradiça do polegar: leva a ponta para o lado da polpa
PALMAR = uni(np.cross(_u[0], [0, 0, -1.])); ADUZ = np.array([0, 0, -1.])

def dobrar(pose):
    """rotação de cada osso e lugar de cada junta. pose, por dedo: (abre, dobra1, dobra2, dobra3) em graus, a partir da palma. pulso: quanto o punho estende (para o dorso)"""
    R, P = {"punho": gira([1, 0, 0], -math.radians(pose.get("pulso", 0)))}, {"punho": np.zeros(3)}; J = {}
    for k in DEDOS:
        a, *d = pose[k]; arco_ = {"ane": .07, "min": .14}.get(k, 0) * max(0, d[0] - 15)      # a palma fecha em concha do lado do mindinho
        Rm = gira([1, 0, 0], -math.radians(arco_)); R["mc_" + k], P["mc_" + k] = Rm, CARPO[k]
        g = math.radians(ABRE[k] + a); lado = rz((1, 0, 0), g).astype(float); t = 0; p = CARPO[k] + Rm @ (JR[k][0] - CARPO[k]); J[k] = [p]
        for i, x in enumerate(d):
            t += math.radians(x); alvo = rz((0, math.cos(t), -math.sin(t)), g).astype(float); R[f"{k}{i}"] = quadro3(alvo, lado) @ QR[k][i].T; P[f"{k}{i}"] = JR[k][i]; p = p + alvo * COMPR[k][i]; J[k].append(p)
    aduz, palmar, torce, d1, d2 = (math.radians(x) for x in pose["pol"])
    R0 = gira(ADUZ, aduz) @ gira(PALMAR, palmar) @ gira(_u[0], torce); R1 = R0 @ gira(EIXO, d1); R2 = R1 @ gira(EIXO, d2); p = JR["pol"][0]; J["pol"] = [p]
    for i, r in enumerate((R0, R1, R2)): R[f"pol{i}"] = r; p = p + r @ _r["pol"][i]; J["pol"].append(p)
    J["R"] = R; return J
def ponto_de(J, k):  # polpa do dedo e para onde ela olha
    r = J["R"][k + "2"]; return J[k][2] + r @ (MV[POLPA[k]] - JR[k][2]), r @ MN[POLPA[k]]
CONFORTO = np.array([24, 38, -10, 14, 26.]); PESO = np.array([.03, .03, .02, .05, .04]); MIN, MAX = np.array([-15, -8, -60, -4, -2.]), np.array([60, 72, 45, 50, 70.])
def _polegar(x):  # ponta do polegar sem calcular o resto da mão: (polpa, para onde ela olha)
    a, b, t, d1, d2 = (math.radians(v) for v in x); R0 = gira(ADUZ, a) @ gira(PALMAR, b) @ gira(_u[0], t); R1 = R0 @ gira(EIXO, d1); R2 = R1 @ gira(EIXO, d2)
    return JR["pol"][0] + R0 @ _r["pol"][0] + R1 @ _r["pol"][1] + R2 @ (MV[POLPA["pol"]] - JR["pol"][2]), R2 @ MN[POLPA["pol"]]
def _procura(alvo, n, ini, voltas):
    """dobras do polegar que encostam a polpa dele no alvo, sem sair da faixa de cada junta"""
    def erro(x): p, m = _polegar(x); return np.concatenate([p - alvo, (m + n) * 7, (x - CONFORTO) * PESO])
    x = np.array(ini, float); e = erro(x); c = e @ e; freio = 1e-2
    for _ in range(voltas):
        D = np.stack([(erro(x + h) - e) / .25 for h in np.eye(5) * .25], 1); H = D.T @ D; g = D.T @ e; k = np.flatnonzero(~(((x <= MIN) & (g > 0)) | ((x >= MAX) & (g < 0))))   # junta no fim do curso não entra na conta
        passo = np.zeros(5)
        if len(k): passo[k] = -np.linalg.solve(H[np.ix_(k, k)] + np.diag(np.diag(H)[k] * freio + 1e-9), g[k])
        y = np.clip(x + np.clip(passo, -15, 15), MIN, MAX); f = erro(y); d = f @ f
        if d < c:
            fim = c - d < 1e-7; x, e, c, freio = y, f, d, max(1e-6, freio / 4)
            if fim: break
        else: freio *= 6
    return c, x
@functools.lru_cache(None)
def _guia():  # uma pinça de referência, achada de várias partidas. As outras saem dela, para o polegar não pular de um quadro para o outro
    onde, n = ponto_de(dobrar(POSES["pinca"]), "ind"); return min((_procura(onde, n, i, 60) for i in (CONFORTO, (5, 55, -40, 10, 20), (45, 25, 0, 10, 40), (30, 60, -20, 25, 10))), key=lambda r: r[0])[1]
@functools.lru_cache(None)
def _pinca(chave, folga):
    onde, n = ponto_de(dobrar({**dict(chave), "pol": tuple(CONFORTO)}), "ind"); return _procura(onde + n * folga, n, _guia(), 25)[1]
@functools.lru_cache(4096)
def _ossos(chave, junto, folga, pulso):
    pose = {**dict(chave), "pulso": pulso}
    if junto > 0: d = tuple((k, pose[k]) for k in DEDOS); pose["pol"] = tuple(np.array(pose["pol"]) * (1 - junto) + _pinca(d, folga) * junto)
    return dobrar(pose)
def ossos(pose): return _ossos(tuple((k, tuple(float(x) for x in pose[k])) for k in (*DEDOS, "pol")), float(pose.get("junto", 0)), float(pose.get("folga", 0)), float(pose.get("pulso", 0)))

def _quat(R):
    q = Matrix(R.tolist()).to_quaternion(); return np.array([q.w, q.x, q.y, q.z])
def _vezes(a, b): return np.stack([a[..., 0] * b[..., 0] - a[..., 1] * b[..., 1] - a[..., 2] * b[..., 2] - a[..., 3] * b[..., 3], a[..., 0] * b[..., 1] + a[..., 1] * b[..., 0] + a[..., 2] * b[..., 3] - a[..., 3] * b[..., 2],
                                      a[..., 0] * b[..., 2] - a[..., 1] * b[..., 3] + a[..., 2] * b[..., 0] + a[..., 3] * b[..., 1], a[..., 0] * b[..., 3] + a[..., 1] * b[..., 2] - a[..., 2] * b[..., 1] + a[..., 3] * b[..., 0]], -1)
def malha_mao(pose, passo=1., sem=0.):
    """mistura os ossos por quatérnios duplos: a junta dobra sem afinar"""
    J = ossos(pose); R = J["R"]; qs, qd = [], []
    for n in NOMES:
        if n == "punho": a = b = np.zeros(3)
        elif n.startswith("mc_"): a = b = CARPO[n[3:]]
        else: a, b = JR[n[:3]][int(n[3])], J[n[:3]][int(n[3])]
        q = _quat(R[n]); q = q if q[0] >= 0 else -q; t = b - R[n] @ a; qs.append(q); qd.append(_vezes(np.array([0, *t]) * .5, q))
    Q, D = MW @ np.array(qs), MW @ np.array(qd); L = np.linalg.norm(Q, axis=1)[:, None]; Q, D = Q / L, D / L; w, u = Q[:, :1], Q[:, 1:]
    v = MV + 2 * np.cross(u, np.cross(u, MV) + w * MV); t = 2 * (w * D[:, 1:] - D[:, :1] * u + np.cross(u, D[:, 1:]))
    return (v + t, MF), J

def malha(nome, vs, fs, mat):
    me = bpy.data.meshes.new(nome); me.vertices.add(len(vs)); me.vertices.foreach_set("co", (np.asarray(vs, np.float32) / 1000).ravel())
    fs = np.asarray(fs, np.int32); me.loops.add(fs.size); me.loops.foreach_set("vertex_index", fs.ravel()); me.polygons.add(len(fs))
    me.polygons.foreach_set("loop_start", np.arange(len(fs), dtype=np.int32) * 4)
    me.update(calc_edges=True); me.validate(); me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool)); me.materials.append(mat); return me

def malha_manga(sem=0., y0=-34, comp=330, dobra=0.):
    """tubo de tecido com pregas; começa por cima da luva e segue até o cotovelo. dobra: curva do braço em graus"""
    A, N = 160, 200; a = np.linspace(0, 2 * np.pi, A, endpoint=False, dtype=np.float32); t = np.linspace(0, 1, N, dtype=np.float32)[:, None]
    y = y0 - comp * t; rx, rz_ = 30 + 23 * t ** .7, 25 + 23 * t ** .7
    f = np.clip(t * 7, 0, 1); p = np.sin(y * .1 + 2.7 * np.sin(a + sem) + 1.3 * np.sin(2 * a - sem * 2 + y * .021)) * (.65 + .5 * np.sin(a + y * .013 + sem))
    g = f * (2.3 * p * np.abs(p) + 1.5 * np.sin(y * .23 + 2.2 * np.sin(a * 1. - 1.1 + sem) + sem) * np.exp(-t * 2) + 1.1 * np.sin(3 * a + y * .045 + sem)) + (1 - f) * .5 * np.sin(5 * a + sem)
    g = g + 1.0 * np.exp(-((y - y0 + 24) / 1.3) ** 2) * -1
    x, z = (rx + g) * np.cos(a), (rz_ + g) * np.sin(a) - 1
    k = math.radians(dobra) * np.clip(t, 0, 1) ** 1.5; vs = np.stack([x, y0 + (y - y0) * np.cos(k) + z * np.sin(k) * 0, z + (y - y0) * np.sin(k)], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(N - 1), np.arange(A), indexing="ij"); j2 = (j + 1) % A
    return vs, np.stack([i * A + j, i * A + j2, (i + 1) * A + j2, (i + 1) * A + j], -1).reshape(-1, 4)

def material_luva():
    m = bpy.data.materials.new("nitrila"); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = next(x for x in n if x.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (.011, .011, .012, 1); b.inputs["Roughness"].default_value = .4; b.inputs["Specular IOR Level"].default_value = .55
    co = n.new("ShaderNodeTexCoord"); f = n.new("ShaderNodeTexNoise"); f.inputs["Scale"].default_value = 1500; f.inputs["Detail"].default_value = 3
    g = n.new("ShaderNodeTexNoise"); g.inputs["Scale"].default_value = 170; g.inputs["Detail"].default_value = 5; g.inputs["Distortion"].default_value = 1.1
    for t in (f, g): l.new(co.outputs["Object"], t.inputs["Vector"])
    b1 = n.new("ShaderNodeBump"); b1.inputs["Strength"].default_value = .22; b1.inputs["Distance"].default_value = .0003; l.new(f.outputs[0], b1.inputs["Height"])
    b2 = n.new("ShaderNodeBump"); b2.inputs["Strength"].default_value = .55; b2.inputs["Distance"].default_value = .0011; l.new(g.outputs[0], b2.inputs["Height"]); l.new(b1.outputs[0], b2.inputs["Normal"])
    l.new(b2.outputs[0], b.inputs["Normal"]); r = n.new("ShaderNodeMapRange"); r.inputs["To Min"].default_value = .3; r.inputs["To Max"].default_value = .52
    l.new(g.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs["Roughness"]); return m
def material_tecido(nome, cor):
    m = bpy.data.materials.new(nome); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = next(x for x in n if x.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*cor, 1); b.inputs["Roughness"].default_value = .88; b.inputs["Sheen Weight"].default_value = .06; b.inputs["Sheen Roughness"].default_value = .5
    co = n.new("ShaderNodeTexCoord"); s = None
    for g in (math.pi / 4, -math.pi / 4):  # sarja
        mp = n.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (0, 0, g); l.new(co.outputs["Object"], mp.inputs[0])
        w = n.new("ShaderNodeTexWave"); w.inputs["Scale"].default_value = 520 if g > 0 else 260; w.inputs["Distortion"].default_value = .6; l.new(mp.outputs[0], w.inputs["Vector"])
        if s: a = n.new("ShaderNodeMath"); a.operation = "ADD"; l.new(s.outputs[0], a.inputs[0]); l.new(w.outputs[0], a.inputs[1]); s = a
        else: s = w
    bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .3; bp.inputs["Distance"].default_value = .0004; l.new(s.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], b.inputs["Normal"]); return m

# ---- poses ----
POSES = {   # pol: (aproxima da palma, desce, torce, dobra1, dobra2)
    "solta": dict(ind=(0, 16, 24, 12), med=(0, 22, 30, 16), ane=(0, 27, 34, 18), min=(0, 30, 34, 18), pol=(16, 16, 0, 10, 16)),
    # papel ou aba entre o polegar e o indicador
    "pinca": dict(ind=(0, 66, 32, 6), med=(0, 62, 36, 10), ane=(0, 62, 40, 14), min=(1, 62, 42, 16), pol=(20, 28, 0, 12, 20), junto=1., folga=11.),
    "abre": dict(ind=(1, 48, 28, 6), med=(0, 48, 32, 10), ane=(0, 52, 38, 14), min=(2, 54, 40, 16), pol=(20, 28, 0, 12, 20), junto=1., folga=24.),
    "oferece": dict(ind=(0, 68, 30, 5), med=(0, 62, 32, 8), ane=(0, 60, 36, 10), min=(1, 58, 38, 12), pol=(20, 28, 0, 12, 20), junto=1., folga=5.5, pulso=42.),
    "ofereceu": dict(ind=(0, 56, 26, 4), med=(0, 52, 28, 6), ane=(0, 52, 32, 8), min=(1, 50, 34, 10), pol=(20, 28, 0, 12, 20), junto=1., folga=22., pulso=38.),
    # dedos apoiados numa superfície
    "plana": dict(ind=(3, 12, 12, 6), med=(0, 12, 14, 6), ane=(-2, 13, 14, 6), min=(-4, 14, 14, 6), pol=(6, 10, 0, 6, 10), pulso=12.),
}
_PELE = {}
for _k in DEDOS:
    _w = MW[:, [NOMES.index(f"{_k}{i}") for i in (1, 2)]]; _i = np.flatnonzero(_w.sum(1) > .6)[::3]; _PELE[_k] = (MV[_i], _w[_i] / _w[_i].sum(1, keepdims=True))
def _fundo(k, angulos, cima):
    """ponto mais baixo das duas últimas falanges, medido na direção cima"""
    a, *d = angulos; Rm = gira([1, 0, 0], -math.radians({"ane": .07, "min": .14}.get(k, 0) * max(0, d[0] - 15))); g = math.radians(ABRE[k] + a); lado = rz((1, 0, 0), g).astype(float); t = 0; p = CARPO[k] + Rm @ (JR[k][0] - CARPO[k]); v, w = _PELE[k]; soma = 0
    for i, x in enumerate(d):
        t += math.radians(x); alvo = rz((0, math.cos(t), -math.sin(t)), g).astype(float)
        if i: soma = soma + w[:, i - 1] * (((v - JR[k][i]) @ (quadro3(alvo, lado) @ QR[k][i].T).T + p) @ cima)
        p = p + alvo * COMPR[k][i]
    return float(soma.min())
def _encosta(k, angulos, cima, altura):  # dobra o dedo na base até a pele chegar à altura pedida
    a, d1, d2, d3 = angulos; lo, hi = d1 - 45., d1 + 30.
    for _ in range(13): m = (lo + hi) / 2; lo, hi = (m, hi) if _fundo(k, (a, m, d2, d3), cima) > altura else (lo, m)
    return (a, lo, d2, d3)
def assenta(p, sobra=0.):
    """mesma pose com os quatro dedos no plano do indicador: a mão segura uma folha ou placa sem atravessá-la. sobra: folga dos outros três, em mm"""
    p = dict(p); n = ponto_de(dobrar({**p, "pol": CONFORTO}), "ind")[1]; h = _fundo("ind", p["ind"], -n)
    for k in ("med", "ane", "min"): p[k] = _encosta(k, p[k], -n, h + sobra)
    return p
POSES["pinca"] = assenta(POSES["pinca"], 2.5)
for k, f in (("oferece", 7.), ("ofereceu", 12.)): POSES[k] = assenta(POSES[k], f)          # por baixo do papel, sem furá-lo
POSES["aba"] = assenta(dict(ind=(0, 46, 40, 16), med=(0, 46, 38, 16), ane=(0, 46, 38, 16), min=(2, 46, 36, 16), pol=(20, 28, 0, 12, 20), junto=1., folga=3.), 3.2); POSES["abaabre"] = assenta(dict(ind=(1, 36, 34, 12), med=(0, 38, 34, 12), ane=(0, 40, 34, 12), min=(2, 42, 32, 12), pol=(20, 28, 0, 12, 20), junto=1., folga=24.), 14.)
def achar(p): return POSES[p] if isinstance(p, str) else p
def mistura(a, b, t):
    a, b = achar(a), achar(b); r = {k: tuple(np.array(a[k], float) * (1 - t) + np.array(b[k], float) * t) for k in ("ind", "med", "ane", "min", "pol")}
    for k in ("junto", "folga", "pulso"): r[k] = a.get(k, 0) * (1 - t) + b.get(k, 0) * t
    return r
def base(a, b):  # eixos: a, a parte de b que é perpendicular a ele, e o terceiro
    a = Vector(a).normalized(); b = Vector(b); b = (b - a * b.dot(a)).normalized(); return Matrix((a, b, a.cross(b))).transposed()

# ---- movimento ----
def mj(t, a, b):
    """de 0 a 1 entre a e b, do jeito que um braço se move: sai e chega com velocidade e aceleração zero"""
    u = max(0., min(1., (t - a) / (b - a))); return u * u * u * (10 - 15 * u + 6 * u * u)
def arco(t, a, b): m = mj(t, a, b); return 4 * m * (1 - m)
def vago(t, s): return (math.sin(t * 1.9 + s) + .6 * math.sin(t * 3.1 + 2.3 * s) + .35 * math.sin(t * 5.3 + 1.7 * s)) / 1.95   # oscilação lenta, sem repetir à vista
ATRASO = {"ind": 0., "med": .030, "ane": .055, "min": .080, "pol": .012}    # os dedos não mexem juntos
def dedos_vivos(f, t, sem=0., solto=1.):
    """pose no instante t, com cada dedo um pouco atrás do vizinho e um resto de vida nas juntas"""
    r = dict(f(t))
    for i, k in enumerate(("ind", "med", "ane", "min")):
        v = np.array(f(t - ATRASO[k])[k], float); n = solto * (.5 + .35 * i)
        r[k] = tuple(v + np.array([.5 * vago(t, sem + i), 1.6 * vago(t, sem + i * 1.3 + 4), 1.4 * vago(t, sem + i * 1.7 + 9), .7 * vago(t, sem + i + 2)]) * n)
    r["pol"] = f(t - ATRASO["pol"])["pol"]; return r

class Mao:
    """mão e manga. lado: 1 direita, -1 esquerda (espelhada). estado(q) devolve (pose, matriz) para o quadro q; ombro: ponto do braço preso ao corpo, fixo ou função de q"""
    def __init__(s, nome, lado, tecido, luva, ombro, cotovelo, sem=0., passo=1., corpo=0., livre=None, fps=30):
        s.lado, s.luva, s.sem, s.passo, s.ombro, s.cot = lado, luva, sem, passo, ombro if callable(ombro) else lambda q: ombro, Vector(cotovelo); s.ultima = None; s.corpo, s.livre, s.fps, s.ref = corpo, livre, fps, None
        s.o = bpy.data.objects.new(nome, bpy.data.meshes.new(nome)); bpy.context.scene.collection.objects.link(s.o); s.o.rotation_mode = "QUATERNION"
        a = s.o.modifiers.new("l", "SUBSURF"); a.levels = 0; a.render_levels = 1
        s.m = tubo_vivo(nome + "-manga", 220, 120, tecido); so = s.m.modifiers.new("e", "SOLIDIFY"); so.thickness = .0013; so.offset = -1
    def ponto(s, v): return Vector((float(v[0]) * s.lado, float(v[1]), float(v[2]))) / 1000
    def dir(s, v): return Vector((float(v[0]) * s.lado, float(v[1]), float(v[2])))
    def pinca(s, pose, onde, normal, dedos, meio=.5):
        """pulso que põe 'onde' entre o polegar e o indicador. normal: do polegar para o indicador; dedos: para onde a ponta aponta; meio=0 encosta a polpa do indicador em vez do meio da pinça"""
        J = ossos(achar(pose)); a, n = ponto_de(J, "ind"); b, _ = ponto_de(J, "pol"); H = base(s.dir(-n), s.ponto(J["ind"][3]) - s.ponto(J["ind"][2]))
        R = base(normal, dedos) @ H.transposed(); return Matrix.Translation(Vector(onde) - R @ s.ponto(a).lerp(s.ponto(b), meio)) @ R.to_4x4()
    def pousa(s, pose, frente, cima=(0, 0, 1), k=1.):
        """a pose com os quatro dedos encostados na superfície, cada um pela própria pele. k: quanto aplicar"""
        if k <= 0: return pose
        pose = achar(pose); f = Vector(frente).normalized(); d = (Vector(cima) - f * f.dot(Vector(cima))).normalized(); c = Vector(cima).normalized(); u = np.array([f.cross(d).dot(c) * s.lado, f.dot(c), d.dot(c)]); h = _fundo("med", pose["med"], u)
        return mistura(pose, {**pose, **{j: _encosta(j, pose[j], u, h) for j in ("ind", "ane", "min")}}, k)
    def apoio(s, pose, onde, frente, cima=(0, 0, 1)):
        """dedo médio encostado em 'onde', com a pele afundando .7 mm"""
        J = ossos(achar(pose)); f = Vector(frente).normalized(); R = Matrix(((x := f.cross(d := (Vector(cima) - f * f.dot(Vector(cima))).normalized())), f, d)).transposed()
        c = Vector(cima).normalized(); u = R.transposed() @ c; u = np.array([u.x * s.lado, u.y, u.z]); polpa = ponto_de(J, "med")[0]
        return Matrix.Translation(Vector(onde) - R @ s.ponto(polpa) + c * (float(polpa @ u) - _fundo("med", achar(pose)["med"], u) - .7) / 1000) @ R.to_4x4()
    def baixo(s, pose, M):
        """altura, em metros, do ponto mais baixo da pele com a mão em M"""
        v = malha_mao(achar(pose))[0][0]; return float((v * (s.lado, 1, 1) / 1000 @ np.array(M)[2, :3]).min() + M[2][3])
    def vivo(s, bruto):
        """punho que fica para trás: com a mão solta, os dedos seguem o braço com atraso. No toque, livre=0 e a mão fica onde foi posta"""
        bruto = functools.lru_cache(None)(bruto)
        def f(q):
            if q in f.feito: return f.feito[q]
            pose, M = bruto(q); k = s.livre(q / s.fps) if s.livre else 0
            if k > .001:
                v = Vector(); soma = 0
                for d in range(-6, 3): w = math.exp(-((d + 1.5) / 2.6) ** 2); v += w * (bruto(q + d + .5)[1].translation - bruto(q + d - .5)[1].translation) * s.fps; soma += w
                v /= soma; R = M.to_3x3(); dedos = (R @ Vector((0, 1, 0))).normalized(); eixo = dedos.cross(-v); a = eixo.length
                t = q / s.fps
                if a > 1e-6: M = Matrix.Translation(M.translation) @ Matrix.Rotation(k * .55 * math.tanh(a * .75), 4, eixo.normalized()) @ Matrix.Translation(-M.translation) @ M
                M = Matrix.Translation(Vector((vago(t, 1 + s.sem), vago(t, 5 + s.sem), vago(t, 8 + s.sem))) * .0022 * k) @ M @ Matrix.Rotation(k * .022 * vago(t, 3 + s.sem), 4, "Y")
            f.feito[q] = (pose, M); return f.feito[q]
        f.feito = {}; return f
    def animar(s, estado, q0, q1, ref=None):
        s.estado = estado = s.vivo(estado); ant = None
        if ref is not None: s.ref = estado(ref)[1].translation.copy()
        for k in range(int(q0 * 2) - 2, int(q1 * 2) + 3):
            q = k / 2; p, r, _ = estado(q)[1].decompose(); r = r.copy()
            if ant and ant.dot(r) < 0: r.negate()
            ant = r; s.o.location = p; s.o.rotation_quaternion = r; s.o.keyframe_insert("location", frame=q); s.o.keyframe_insert("rotation_quaternion", frame=q)
    def ver(s, sim):
        for o in (s.o, s.m): o.hide_render = not sim
    def quadro(s, q):
        p = achar(s.estado(q)[0]); chave = repr(p)
        if chave != s.ultima:
            s.ultima = chave; (vs, fs), _ = malha_mao(p, s.passo, s.sem); velha = s.o.data
            if s.lado < 0: vs, fs = vs * V(-1, 1, 1), fs[:, ::-1]
            s.o.data = malha("mao", vs, fs, s.luva); bpy.data.meshes.remove(velha)
        mover(s.m, s.manga(q - .5), s.manga(q + .5), q)
    def manga(s, q):
        """do punho ao ombro, com o cotovelo dobrado. Fica no espaço da cena"""
        pose, M = s.estado(q); R = M.to_3x3() @ Matrix.Rotation(-math.radians(achar(pose).get("pulso", 0)), 3, "X"); P = M.translation + R @ Vector((0, -.034, -.001)); eixo = -(R @ Vector((0, 1, 0))); S = Vector(s.ombro(q)); S = S + s.corpo * (s.estado(q - 1.5)[1].translation - s.ref) if s.ref else S; L1, L2 = .245, .30
        d = S - P; dist = d.length
        if dist > L1 + L2 - .01: S = P + d * ((L1 + L2 - .01) / dist); d = S - P; dist = d.length
        e = d / dist; x = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist); h = math.sqrt(max(0, L1 * L1 - x * x)); polo = s.cot - e * s.cot.dot(e); E = P + e * x + polo.normalized() * h
        N, A = 220, 120; pts = []                                                  # sai reto do punho, curva no cotovelo
        curva = lambda a, b, c, t: a.lerp(b, t).lerp(b.lerp(c, t), t)
        m0, m1 = P.lerp(E, .5), E.lerp(S, .8)
        for i in range(N):
            t = i / (N - 1) * 3.4; pts.append(curva(P, P + eixo * .05, m0, t) if t < 1 else curva(m0, E, m1, (t - 1) / 2.4))
        tan = [(pts[min(N - 1, i + 1)] - pts[max(0, i - 1)]).normalized() for i in range(N)]
        ex = (R @ Vector((1, 0, 0))).normalized(); comp = 0; V3 = np.zeros((N, A, 3), np.float32); ang = np.linspace(0, 2 * np.pi, A, endpoint=False); C, Se = np.cos(ang), np.sin(ang)
        for i in range(N):
            if i: comp += (pts[i] - pts[i - 1]).length * 1000
            ex = (ex - tan[i] * ex.dot(tan[i])).normalized(); ez = tan[i].cross(ex) * -1; g = prega(ang, comp, s.sem); k = min(1, comp / 260)
            rx, rz_ = 32 + 22 * k ** .7 + g, 28 + 22 * k ** .7 + g; V3[i] = np.array(pts[i]) + (np.outer(rx * C, np.array(ex)) + np.outer(rz_ * Se, np.array(ez))) / 1000
        return V3.reshape(-1, 3)

def prega(a, y, sem):
    f = min(1, y / 45); p = np.sin(-y * .1 + 2.7 * np.sin(a + sem) + 1.3 * np.sin(2 * a - sem * 2 - y * .021)) * (.65 + .5 * np.sin(a - y * .013 + sem))
    return f * (1.9 * p * np.abs(p) + .9 * np.sin(-y * .19 + 3.1 * np.sin(a - 1.1 + sem) + sem) * math.exp(-y / 130) + 1.3 * np.sin(2 * a - y * .031 + sem) + .8 * np.sin(5 * a - y * .02 + 2 * np.sin(y * .03 + sem))) + (1 - f) * .5 * np.sin(5 * a + sem) - math.exp(-((y - 24) / 1.3) ** 2)
def grade(N, A):
    i, j = np.meshgrid(np.arange(N - 1), np.arange(A), indexing="ij"); k = (j + 1) % A
    return np.stack([i * A + j, i * A + k, (i + 1) * A + k, (i + 1) * A + j], -1).reshape(-1, 4)
def tubo_vivo(nome, N, A, mat):
    o = bpy.data.objects.new(nome, malha(nome, np.random.rand(N * A, 3), grade(N, A), mat)); bpy.context.scene.collection.objects.link(o); chaves(o); return o
def chaves(o): o.shape_key_add(name="antes"); o.shape_key_add(name="depois")
def mover(o, antes, depois, q):
    """malha entre duas posições vizinhas, para o borrão de movimento"""
    ks = o.data.shape_keys.key_blocks; ks[0].data.foreach_set("co", np.asarray(antes, np.float32).ravel()); ks[1].data.foreach_set("co", np.asarray(depois, np.float32).ravel()); o.data.vertices.foreach_set("co", np.asarray(antes, np.float32).ravel())
    ks[1].driver_remove("value"); ks[1].value = 0
    if o.data.shape_keys.animation_data: o.data.shape_keys.animation_data_clear()
    for v, f in ((0, q - .5), (1, q + .5)): ks[1].value = v; ks[1].keyframe_insert("value", frame=f)
    ad = o.data.shape_keys.animation_data
    for cb in ad.action.layers[0].strips[0].channelbags:
        for fc in cb.fcurves:
            for kp in fc.keyframe_points: kp.interpolation = "LINEAR"
    o.data.update()
