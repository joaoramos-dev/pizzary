// Renderizador de relevo visto de cima: cada item é um mapa de altura + cor + brilho.
import sharp from "sharp";

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const hex = (s) => [1, 3, 5].map((i) => (parseInt(s.slice(i, i + 2), 16) / 255) ** 2.2);

export function rng(seed) {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y, s) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
// per: período do ruído, para texturas que se repetem sem emenda
export function noise(x, y, s = 0, per = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const w = (n) => (per ? ((n % per) + per) % per : n);
  return mix(
    mix(hash(w(xi), w(yi), s), hash(w(xi + 1), w(yi), s), u),
    mix(hash(w(xi), w(yi + 1), s), hash(w(xi + 1), w(yi + 1), s), u), v);
}
export function fbm(x, y, s = 0, oct = 4, per = 0) {
  let a = 0.5, t = 0, n = 0;
  for (let i = 0; i < oct; i++) {
    t += a * noise(x, y, s + i * 17, per);
    n += a; a *= 0.5; x *= 2; y *= 2; per *= 2;
  }
  return t / n;
}
export function worley(x, y, s = 0, per = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const w = (n) => (per ? ((n % per) + per) % per : n);
  let a = 9, b = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = w(xi + i), cy = w(yi + j);
    const d = Math.hypot(xi + i + hash(cx, cy, s) - x, yi + j + hash(cx, cy, s + 9) - y);
    if (d < a) { b = a; a = d; id = hash(cx, cy, s + 21); } else if (d < b) b = d;
  }
  return [a, b, id];
}

export class Mapa {
  constructor(wcm, hcm, ppc) {
    this.ppc = ppc; this.W = Math.round(wcm * ppc); this.H = Math.round(hcm * ppc);
    const n = this.W * this.H;
    this.h = new Float32Array(n); this.a = new Float32Array(n);
    this.c = new Float32Array(n * 3); this.g = new Float32Array(n); this.k = new Float32Array(n);
  }
  // fn(x, y) em cm a partir do centro -> { h, c, a, g: polimento, k: força do brilho }
  pintar(fn, caixa) {
    const { W, H, ppc } = this;
    const [x0, y0, x1, y1] = caixa
      ? [Math.max(0, Math.floor(caixa[0] * ppc + W / 2)), Math.max(0, Math.floor(caixa[1] * ppc + H / 2)),
         Math.min(W, Math.ceil(caixa[2] * ppc + W / 2)), Math.min(H, Math.ceil(caixa[3] * ppc + H / 2))]
      : [0, 0, W, H];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * W + x;
      const r = fn((x + 0.5 - W / 2) / ppc, (y + 0.5 - H / 2) / ppc, this.h[i], this.a[i]);
      if (!r || r.a <= 0) continue;
      const a = r.a ?? 1;
      this.h[i] = mix(this.h[i], r.h, a);
      for (let q = 0; q < 3; q++) this.c[i * 3 + q] = this.a[i] ? mix(this.c[i * 3 + q], r.c[q], a) : r.c[q];
      this.g[i] = r.g ?? 0.4; this.k[i] = r.k ?? 0.3;
      this.a[i] = Math.max(this.a[i], a);
    }
  }
  borrar(src, r) {
    const { W, H } = this;
    let a = Float32Array.from(src), b = new Float32Array(a.length);
    r = Math.max(1, Math.round(r));
    const d = 2 * r + 1;
    for (let p = 0; p < 2; p++) {
      for (let y = 0; y < H; y++) {
        let s = 0;
        for (let x = -r; x <= r; x++) s += a[y * W + clamp(x, 0, W - 1)];
        for (let x = 0; x < W; x++) {
          b[y * W + x] = s / d;
          s += a[y * W + Math.min(W - 1, x + r + 1)] - a[y * W + Math.max(0, x - r)];
        }
      }
      for (let x = 0; x < W; x++) {
        let s = 0;
        for (let y = -r; y <= r; y++) s += b[clamp(y, 0, H - 1) * W + x];
        for (let y = 0; y < H; y++) {
          a[y * W + x] = s / d;
          s += b[Math.min(H - 1, y + r + 1) * W + x] - b[Math.max(0, y - r) * W + x];
        }
      }
    }
    return a;
  }
  async salvar(arq, { escala = 0.5, sss = 0.25, sombra = 0.6, qualidade = 86, alcance = 1.4, topoMax = 1, relevo = 128 } = {}) {
    const { W, H, ppc, h, a, c } = this;
    // relevo em tons de cinza, usado pela cena 3D (branco = topoMax cm)
    const alt = Buffer.alloc(W * H);
    for (let i = 0; i < alt.length; i++) alt[i] = Math.round(255 * clamp(h[i] / topoMax));
    const nome = arq.split(/[\\/]/).pop().replace(".webp", ".png");
    await sharp(alt, { raw: { width: W, height: H, channels: 1 } }).blur(1.2)
      .resize(Math.min(W, relevo)).png().toFile(new URL("./alturas/" + nome, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
    if (process.env.SO_RELEVO) return;
    const b1 = this.borrar(h, 0.08 * ppc), b2 = this.borrar(h, 0.35 * ppc);
    const out = Buffer.alloc(W * H * 4);
    const luzes = [];
    for (let i = 0; i < 7; i++) {
      const an = Math.atan2(-0.72, -0.6) + (((i * 0.618) % 1) - 0.5) * 0.5;
      luzes.push([Math.cos(an), Math.sin(an), 0.75 + (i / 6) * 0.75]);
    }
    const L = [-0.46, -0.56, 0.69], Hv = [-0.25, -0.304, 0.919];
    const nl = Math.hypot(...Hv);
    let topo = 0;
    for (const v of h) if (v > topo) topo = v;
    const passos = 18, total = alcance * ppc;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, o = i * 4;
      let vis = 0;
      for (const [dx, dy, tg] of luzes) {
        let livre = 1;
        for (let p = 1; p <= passos; p++) {
          const t = total * (p / passos) ** 1.7 + 0.8;
          if (h[i] + (t / ppc) * tg > topo) break;
          const sx = Math.round(x + dx * t), sy = Math.round(y + dy * t);
          if (sx < 0 || sy < 0 || sx >= W || sy >= H) break;
          const dif = h[sy * W + sx] - h[i] - (t / ppc) * tg;
          if (dif > 0) { livre = Math.min(livre, 1 - clamp(dif * 14)); if (livre <= 0) break; }
        }
        vis += livre;
      }
      vis /= luzes.length;
      const ao = clamp(1 - 2.4 * Math.max(0, b1[i] - h[i]) - 1.0 * Math.max(0, b2[i] - h[i]), 0.25);
      const al = a[i];
      const sAlpha = sombra * (1 - vis * (0.55 + 0.45 * ao)) * smooth(0, 1, 1);
      if (al <= 0.003) { out[o + 3] = Math.round(255 * clamp(sAlpha)); continue; }
      const l = x ? i - 1 : i, r = x < W - 1 ? i + 1 : i, u = y ? i - W : i, d = y < H - 1 ? i + W : i;
      // na borda recortada, não usar a queda até o chão como normal
      const hh = (j) => (a[j] > 0.5 ? h[j] : h[i]);
      let nx = -((hh(r) - hh(l)) * ppc) / 2, ny = -((hh(d) - hh(u)) * ppc) / 2, nz = 1;
      const m = Math.hypot(nx, ny, nz); nx /= m; ny /= m; nz /= m;
      const nd = nx * L[0] + ny * L[1] + nz * L[2];
      const dif = clamp((nd + sss) / (1 + sss));
      const sp = clamp((nx * Hv[0] + ny * Hv[1] + nz * Hv[2]) / nl);
      const pot = 6 + this.g[i] ** 2 * 260;
      const espec = this.k[i] * (sp ** pot * (0.35 + this.g[i] * 1.5) * (0.15 + 0.85 * vis) + 0.05 * (1 - nz) * ao);
      const v = mix(sss * 0.6, 1, vis);
      const al2 = clamp(al + sAlpha * (1 - al));
      for (let q = 0; q < 3; q++) {
        const key = [2.05, 1.93, 1.76][q], sky = [0.62, 0.68, 0.78][q];
        const sang = 1 + (q === 0 ? 0.18 : 0) * (1 - dif) * sss * 2;
        let val = c[i * 3 + q] * (key * dif * v * sang + sky * ao * (0.6 + 0.4 * nz)) * 0.62 + espec;
        val = val < 0.7 ? val : 0.7 + 0.3 * (1 - Math.exp(-(val - 0.7) / 0.3));
        out[o + q] = Math.round(255 * clamp(val) ** (1 / 2.2) * (al / al2));
      }
      out[o + 3] = Math.round(255 * al2);
    }
    await sharp(out, { raw: { width: W, height: H, channels: 4 } })
      .resize(Math.round(W * escala), Math.round(H * escala), { kernel: "lanczos3" })
      .webp({ quality: qualidade, alphaQuality: 90, effort: 4 }).toFile(arq);
  }
}

// distância até um segmento com espessura
export function capsula(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1));
  return [Math.hypot(px - ax - dx * t, py - ay - dy * t), t];
}
