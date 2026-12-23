// Imagens PROVISÓRIAS. Troque os arquivos em public/img por fotos reais com o mesmo nome.
// Uso: npm run imagens            -> tudo, em paralelo
//      npm run imagens -- tomate  -> só um item
import { spawn } from "node:child_process";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { Mapa, capsula, clamp, fbm, hex, mix, mix3, noise, rng, smooth, worley } from "./render.mjs";

const DIR = fileURLToPath(new URL("../public/img/", import.meta.url));
const FOTOS = fileURLToPath(new URL("../fotos/", import.meta.url));
const VAR = 4;
const PPC = 80; // px por cm antes de reduzir pela metade
const cupula = (d, r) => Math.sqrt(clamp(1 - (d / r) ** 2));
const gira = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const borda = (d) => smooth(0.02, -0.02, d);

const cores = (l) => l.map(hex);
const calabresa = (r00, a, b, gr, tg) => { const [c1, c2] = cores([a, b]); return (m, s, R) => {
    const r0 = r00 + R() * 0.2, an = R() * 6.28, ov = 0.93 + R() * 0.1;
    m.pintar((x, y) => {
      [x, y] = gira(x, y, an); x *= ov;
      const r = Math.hypot(x, y), t = Math.atan2(y, x);
      const e = r0 + 0.09 * (noise(t * 2 + 9, s, s) - 0.5) + 0.03 * noise(t * 9 + 30, 2, s);
      const [w1, w2, id] = worley(x * gr + fbm(x * 3, y * 3, s) * 0.9, y * gr + s, s);
      const gord = smooth(0.02, 0.2, tg - w1 + (id > 0.55 ? 0.05 : -0.3));
      const f = fbm(x * 5, y * 5, s + 3), fino = fbm(x * 16, y * 16, s + 4, 3);
      let c = mix3(c1, c2, f * 0.9 + fino * 0.3);
      c = mix3(c, hex("#5e150c"), smooth(0.6, 0.8, fbm(x * 7, y * 7, s + 8)) * 0.6);
      c = mix3(c, hex("#eab58c"), gord * (0.65 + fino * 0.3));
      c = mix3(c, hex("#5a140b"), smooth(e - 0.13, e - 0.03, r) * 0.85);
      return { h: 0.24 + 0.1 * smooth(1.1, e, r) + 0.05 * fino + 0.025 * gord - 0.012 * smooth(0.05, 0, w2 - w1)
        - 0.14 * smooth(e - 0.08, e, r), c, a: borda(r - e), g: 0.5 + f * 0.2, k: 0.4 };
    });
  }; };
const fatia = (tam, ...l) => { const [c1, c2, c3, c4] = cores(l); return (m, s, R) => {
    const an = R() * 6.28, L = (1.75 + R() * 0.2) * tam, l = (1.25 + R() * 0.3) * tam, dobra = R() * 2 - 1;
    m.pintar((x, y) => {
      [x, y] = gira(x, y, an);
      x += 0.16 * (fbm(y * 1.3, s, s) - 0.5) * 2; y += 0.16 * (fbm(x * 1.3, s + 5, s) - 0.5) * 2;
      const qx = Math.abs(x) - L + 0.16, qy = Math.abs(y) - l + 0.16;
      const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 0.16;
      const on = Math.sin(x * 1.7 + dobra * 2 + y * 0.7) * 0.11 + 0.1 * fbm(x * 1.2, y * 1.2, s);
      const f = fbm(x * 2.5, y * 6, s), p = fbm(x * 14, y * 14, s, 3);
      let c = mix3(c1, c2, f);
      c = mix3(c, c3, smooth(0.62, 0.78, fbm(x * 3, y * 9, s + 2)) * 0.6);
      c = mix3(c, c4, smooth(-0.1, 0, d) * 0.5);
      return { h: 0.2 + on + 0.02 * p, c, a: borda(d), g: 0.55, k: 0.3 };
    }, null);
  }; };
const desfiado = (n, comp, esp, ...l) => { const [c1, c2, c3] = cores(l); return (m, s, R) => {
    const an = R() * 6.28;
    for (let i = 0; i < n; i++) {
      const t = an + (R() - 0.5) * 1.3, L = comp * (0.45 + R()), w = esp * (0.55 + R() * 0.95);
      const cx = (R() + R() - 1) * 0.85, cy = (R() + R() - 1) * 0.7, cur = (R() - 0.5) * 0.4;
      const ax = cx - Math.cos(t) * L, ay = cy - Math.sin(t) * L, bx = cx + Math.cos(t) * L, by = cy + Math.sin(t) * L;
      const z = 0.05 + i * 0.012, tom = R();
      m.pintar((x, y, h0) => {
        const [, k] = capsula(x, y, ax, ay, bx, by);
        const ox = -Math.sin(t) * cur * k * (1 - k) * 4, oy = Math.cos(t) * cur * k * (1 - k) * 4;
        const [d, k2] = capsula(x - ox, y - oy, ax, ay, bx, by);
        const ww = w * (0.55 + 0.45 * Math.sin(clamp(k2, 0.05, 0.95) * 3.14)) + 0.02 * noise(k2 * 12, i, s);
        if (d > ww) return null;
        const h = z + ww * cupula(d, ww) * 1.3;
        if (h < h0) return null;
        const lado = (x - ax) * -Math.sin(t) + (y - ay) * Math.cos(t);
        const f = noise(lado * 34, k2 * 4 + i, s);
        const c = mix3(mix3(c1, c2, tom), c3, f * 0.4);
        return { h: h + f * 0.025, c, a: borda(d - ww + 0.02), g: 0.35, k: 0.2 };
      }, [Math.min(ax, bx) - 0.7, Math.min(ay, by) - 0.7, Math.max(ax, bx) + 0.7, Math.max(ay, by) + 0.7]);
    }
  }; };

// tira de creme saindo da bisnaga: ondulada, com altura e brilho
const tira = (a, b, esp, g, k) => { const c1 = hex(a), c2 = hex(b); return (m, s, R) => {
  const f1 = R() * 6, f2 = R() * 6, v = 0.10 + R() * 0.14;
  m.pintar((x, y) => {
    const yy = y + v * Math.sin(x * 1.1 + f1) + 0.05 * Math.sin(x * 3.1 + f2), w = esp * (0.92 + 0.16 * noise(x * 1.3 + 9, 1, s) + 0.1 * Math.sin(x * 2 + f2));
    const px = Math.max(0, Math.abs(x) - 3.25), d = Math.hypot(px, yy);
    if (d > w) return null;
    const q = cupula(d, w), fi = fbm(x * 3, y * 6, s, 3);
    return { h: 0.36 * q ** 0.85 + 0.02 * fi, c: mix3(c2, c1, 0.25 + 0.75 * q + 0.15 * (fi - 0.5)), a: borda(d - w), g, k };
  });
}; };

// punhado de pedaços pequenos. forma: cubo, grao ou fio
const punhado = (n, area, [tmin, tmax], forma, lista, { g = 0.4, k = 0.2, alto = 0.8, veio = 0 } = {}) => { const cs = cores(lista); return (m, s, R) => {
  for (let i = 0; i < n; i++) {
    const rr = Math.sqrt(R()) * area, t0 = R() * 6.28, cx = rr * Math.cos(t0), cy = rr * Math.sin(t0), T = tmin + (tmax - tmin) * R() ** 1.6, an = R() * 6.28, el = forma === "fio" ? 0.16 : 0.62 + R() * 0.38;
    const c0 = cs[Math.floor(R() * cs.length)], z = 0.02 + 0.05 * R(), sm = s + i * 13, cur = (R() - 0.5) * 1.2, inc = (R() - 0.5) * 0.5;
    m.pintar((x, y, h0) => {
      let [u, v] = gira(x - cx, y - cy, an);
      if (forma === "fio") v += cur * u * u / T * 0.5;
      const ru = T > 0.12 ? 0.12 * T * (noise(u / T * 3 + 7, v / T * 3 + 7, sm) - 0.5) * 2 : 0;
      const d = forma === "cubo" ? Math.max(Math.abs(u) - T, Math.abs(v) - T * el, (Math.abs(u) + Math.abs(v)) * 0.75 - T) + ru : (Math.hypot(u / T, v / (T * el)) - 1) * T * el + ru;
      if (d > 0) return null;
      const bx = T * el, q = forma === "cubo" ? smooth(0, -Math.min(0.12, bx * 0.5), d) : cupula(Math.max(0, bx + d), bx);
      const h = z + bx * alto * q * (1 + inc * u / T);
      if (h < h0) return null;
      const f = fbm(u * 6, v * 6, sm, 3);
      let c = mix3(c0, hex("#1c0d06"), 0.32 * (f - 0.3) + 0.22 * (1 - q));
      if (veio) c = mix3(c, cs[(i + 1) % cs.length], smooth(0.5, 0.62, fbm(u * 1.4, v * 7, sm + 5, 3)) * veio);
      return { h: h + 0.03 * f * Math.min(1, T * 3), c, a: borda(d + 0.015), g, k };
    }, [cx - T * 1.3, cy - T * 1.3, cx + T * 1.3, cy + T * 1.3]);
  }
}; };
const junto = (...fs) => (m, s, R) => fs.forEach((f, i) => f(m, s + i * 1000, R));

const itens = {
  calabresa: [4.8, calabresa(1.85, "#8e2413", "#c4492a", 2.6, 0.36)],
  peperone: [4.4, calabresa(1.62, "#7d160d", "#b5301c", 3.6, 0.27)],
  presunto: [4.6, fatia(1, "#dd8d86", "#f0b9ae", "#f8dcd0", "#c87468")],
  "peito-de-peru": [5, fatia(1.12, "#dcbd9c", "#efd9c0", "#f8ecdc", "#b98d62")],
  frango: [4, desfiado(26, 0.75, 0.13, "#e0b27a", "#f6e3c0", "#c4813f")],
  atum: [4, desfiado(24, 0.42, 0.2, "#a77a5c", "#d8b596", "#7c553c")],
  "calabresa-picada": [4, punhado(10, 1.35, [0.22, 0.42], "cubo", ["#a5301b", "#b8432a", "#8b2414", "#c9694a"], { veio: 0.35, g: 0.5, k: 0.35 })],
  "presunto-picado": [4, punhado(10, 1.35, [0.22, 0.42], "cubo", ["#e09a92", "#eeb5aa", "#d98880"], { g: 0.5, k: 0.25 })],
  "bacon-em-cubos": [3.6, punhado(7, 1.15, [0.3, 0.48], "cubo", ["#8b2a18", "#a8452b", "#e2b184", "#9c3a22"], { veio: 0.9, g: 0.6, k: 0.45 })],
  "ovo-picado": [4, junto(punhado(9, 1.35, [0.2, 0.42], "cubo", ["#f7f3e8", "#fbf8f0", "#efe9da"], { g: 0.5, k: 0.2 }), punhado(9, 1.3, [0.12, 0.3], "grao", ["#efb52f", "#f3c44d", "#e2a01f"], { g: 0.15, k: 0.05 }))],
  "cebola-crispy": [4, desfiado(17, 0.5, 0.1, "#a8621f", "#dfa04a", "#6d3710")],
  oregano: [6, punhado(46, 2.6, [0.06, 0.17], "grao", ["#4c5a2a", "#5f6b33", "#3c4a20", "#73703c"], { g: 0.1, k: 0.04, alto: 0.5 })],
  alho: [4, punhado(20, 1.6, [0.08, 0.17], "cubo", ["#e8cf96", "#d9b46c", "#f0dfb5", "#c79847"], { g: 0.35, k: 0.15 })],
  parmesao: [5, punhado(46, 2.1, [0.18, 0.42], "fio", ["#f0dc9e", "#f7e9bd", "#e6c97c"], { g: 0.35, k: 0.12, alto: 1.4 })],
  provolone: [5, punhado(34, 2.1, [0.3, 0.62], "fio", ["#ecd193", "#f3e0b0", "#dcb868"], { g: 0.45, k: 0.18, alto: 1.4 })],
  gorgonzola: [3.4, junto(punhado(5, 0.8, [0.35, 0.7], "grao", ["#f1ead6", "#e9e3cf", "#f6f1e3"], { g: 0.35, k: 0.15, alto: 0.6 }), punhado(9, 0.85, [0.07, 0.2], "grao", ["#5d7a74", "#4a6a6b", "#7b9384"], { g: 0.2, k: 0.05, alto: 0.3 }))],
  canela: [6, junto(punhado(150, 2.8, [0.03, 0.08], "grao", ["#8a4a1c", "#6f3812", "#a5622c"], { g: 0.1, k: 0.03 }), punhado(80, 2.8, [0.03, 0.06], "cubo", ["#fbf4e4", "#fffaf0"], { g: 0.8, k: 0.5 }))],
  ninho: [6.6, (m, s, R) => {
    m.pintar((x, y) => {
      const r = Math.hypot(x, y) / 3.2, n = fbm(x * 1.5, y * 1.5, s), f = fbm(x * 13, y * 13, s + 2, 3), a = clamp(smooth(0.42, 0.75, n + 0.28 * (1 - r) + (f - 0.5) * 0.7) * smooth(1, 0.6, r));
      return a < 0.02 ? null : { h: 0.03 + 0.09 * a + 0.05 * f * a, c: mix3(hex("#f3e8cc"), hex("#fffbf0"), f), a: a * 0.95, g: 0.1, k: 0.02 };
    });
    punhado(60, 2.8, [0.03, 0.09], "grao", ["#fffaf0", "#f6ecd2"], { g: 0.1, k: 0.02 })(m, s, R);
  }],
  pacoca: [5, punhado(90, 2.2, [0.05, 0.24], "grao", ["#c99a5b", "#dcb377", "#b58345", "#e7c895"], { g: 0.1, k: 0.03 })],
  amendoim: [4, punhado(20, 1.6, [0.1, 0.27], "grao", ["#d9a45c", "#c98d43", "#e7bd7c", "#b87634"], { g: 0.4, k: 0.18 })],
  ovomaltine: [5, punhado(64, 2.2, [0.05, 0.22], "cubo", ["#8f5324", "#a96a33", "#6e3a15", "#c08447"], { g: 0.35, k: 0.18 })],
  coco: [5, punhado(56, 2.2, [0.16, 0.42], "fio", ["#fffdf6", "#f8f4e8", "#ffffff"], { g: 0.4, k: 0.15, alto: 1.3 })],
  confete: [4, (m, s, R) => {
    const cs = cores(["#c8161d", "#f0b400", "#1c7c3a", "#1f5fb0", "#e8641b", "#6b3417", "#d7447a"]), i0 = Math.floor(R() * 7);
    for (let i = 0; i < 4; i++) {
      const t0 = i * 1.57 + R(), rr = 0.75 + R() * 0.45, cx = Math.cos(t0) * rr, cy = Math.sin(t0) * rr, r0 = 0.5, c0 = cs[(i0 + i * 2) % 7], el = 0.86 + R() * 0.14, an = R() * 6;
      m.pintar((x, y) => { const [u, v] = gira(x - cx, y - cy, an), d = Math.hypot(u, v / el);
        return d > r0 ? null : { h: 0.06 + 0.34 * cupula(d, r0) ** 0.8, c: mix3(c0, hex("#ffffff"), 0.05 * fbm(u * 5, v * 5, s)), a: borda(d - r0), g: 0.85, k: 0.5 }; }, [cx - 0.6, cy - 0.6, cx + 0.6, cy + 0.6]);
    }
  }],
  oreo: [4.4, junto(punhado(5, 1.35, [0.42, 0.78], "cubo", ["#2a1a14", "#33211a", "#231510"], { g: 0.25, k: 0.12, alto: 0.6 }), punhado(5, 1.4, [0.15, 0.32], "grao", ["#f7f2e6", "#efe8d8"], { g: 0.35, k: 0.12, alto: 0.7 }), punhado(26, 1.9, [0.05, 0.14], "cubo", ["#2a1a14", "#3a2620"], { g: 0.2, k: 0.06 }))],
  goiabada: [3.8, punhado(3, 0.95, [0.55, 0.8], "cubo", ["#8d1713", "#a3211a", "#7b100f"], { g: 0.85, k: 0.5, alto: 0.7 })],
  catupiry: [7.6, tira("#fff6e0", "#eed9a8", 0.42, 0.7, 0.3)],
  "cream-cheese": [7.6, tira("#fffdf6", "#e9e2d0", 0.4, 0.6, 0.22)],
  cheddar: [7.6, tira("#f9a51f", "#dd7a08", 0.38, 0.8, 0.42)],
  barbecue: [7.6, tira("#5a1a0b", "#30100a", 0.3, 0.88, 0.5)],
  "chocolate-branco": [7.6, tira("#fbeecb", "#e2c88e", 0.36, 0.72, 0.32)],
  "chocolate-ao-leite": [7.6, tira("#6b341a", "#3d1a0b", 0.36, 0.82, 0.42)],
  "doce-de-leite": [7.6, tira("#c47a2c", "#8d4a12", 0.38, 0.85, 0.45)],
  "calda-de-morango": [7.6, tira("#c3141f", "#7d0812", 0.32, 0.92, 0.55)],
  ovo: [5.4, (m, s, R) => {
    const an = R() * 6.28, r0 = 2.0 + R() * 0.25, el = 0.8 + R() * 0.12, gx = (R() - 0.5) * 0.5, gy = (R() - 0.5) * 0.3, rg = 1.02 + R() * 0.14;
    m.pintar((x, y) => {
      [x, y] = gira(x, y, an); const t = Math.atan2(y, x), r = Math.hypot(x, y / el), e = r0 * (1 + 0.025 * (noise(t * 1.4 + 9, 2, s) - 0.5) * 2);
      const q = Math.hypot(x - gx, (y - gy) / 0.94), gema = smooth(rg + 0.03, rg - 0.03, q), f = fbm(x * 5, y * 5, s), fi = fbm(x * 15, y * 15, s, 2);
      let c = mix3(hex("#f6f2e6"), hex("#fffdf7"), f); c = mix3(c, hex("#b9b98c"), smooth(0.1, 0, Math.abs(q - rg - 0.03)) * 0.4);
      c = mix3(c, mix3(hex("#e9a61f"), hex("#f7cd58"), f * 0.7 + fi * 0.5), gema);
      return { h: 0.26 + 0.02 * f - 0.14 * smooth(e - 0.12, e, r) + gema * (0.03 * fi - 0.02), c, a: borda(r - e), g: mix(0.65, 0.2, gema), k: mix(0.28, 0.06, gema) };
    });
  }],
  lombo: [5, (m, s, R) => {
    const an = R() * 6.28, r0 = 1.95 + R() * 0.2, el = 0.82 + R() * 0.12;
    m.pintar((x, y) => {
      [x, y] = gira(x, y, an); const t = Math.atan2(y, x), r = Math.hypot(x, y / el), e = r0 * (1 + 0.05 * (noise(t * 1.5 + 9, 4, s) - 0.5) * 2);
      const f = fbm(x * 2.2, y * 5, s), p = fbm(x * 12, y * 12, s, 3), v = smooth(0.56, 0.66, fbm(x * 1.6, y * 1.6, s + 4));
      let c = mix3(hex("#cf9a80"), hex("#e8c1a8"), f); c = mix3(c, hex("#f3ddc8"), v * 0.55); c = mix3(c, hex("#7d3f20"), smooth(e - 0.22, e - 0.04, r) * 0.85);
      return { h: 0.24 + 0.09 * fbm(x * 0.9, y * 0.9, s) + 0.03 * p - 0.13 * smooth(e - 0.1, e, r), c, a: borda(r - e), g: 0.5, k: 0.26 };
    });
  }],
  sardinha: [6.6, (m, s, R) => {
    const an = (R() - 0.5) * 0.9, L = 2.75 + R() * 0.25, cv = (R() - 0.5) * 0.3;
    m.pintar((x, y) => {
      [x, y] = gira(x, y, an); y += cv * (1 - (x / L) ** 2); const k = (x + L) / (2 * L); if (k <= 0 || k >= 1) return null;
      const w = 0.98 * Math.sin(Math.PI * k ** 0.8) ** 0.55 + 0.05 * (noise(x * 4, 1, s) - 0.5), d = Math.abs(y) - w; if (d > 0) return null;
      const u = y / w, f = fbm(x * 2, y * 7, s), p = fbm(x * 9, y * 9, s, 3), esc = Math.sin(x * 9 + Math.abs(u) * 5), meio = smooth(0.09, 0.02, Math.abs(y));
      let c = mix3(hex("#9a7f68"), hex("#d3c0a8"), f); c = mix3(c, hex("#5b6872"), smooth(0.25, 0.75, u) * 0.75); c = mix3(c, hex("#dfe3e2"), smooth(0.3, -0.5, u) * smooth(0.45, 0.65, p) * 0.5); c = mix3(c, hex("#4f3a2c"), meio * 0.7);
      return { h: 0.1 + 0.5 * cupula(Math.abs(u), 1) + 0.03 * esc * (1 - Math.abs(u)) + 0.04 * p - 0.1 * meio, c, a: borda(d), g: 0.7, k: 0.45 };
    });
  }],
  banana: [4, (m, s, R) => {
    const an = R() * 6.28, r0 = 1.38 + R() * 0.14, el = 0.86 + R() * 0.12;
    m.pintar((x, y) => {
      [x, y] = gira(x, y, an); const t = Math.atan2(y, x), r = Math.hypot(x, y / el), e = r0 * (1 + 0.02 * Math.cos(t * 5)), f = fbm(x * 4, y * 4, s), raios = Math.sin(t * 21) * smooth(0.4, 0.8, r) * smooth(e - 0.1, e - 0.5, r);
      const tri = smooth(0.42, 0.2, r * (1 + 0.35 * Math.cos(t * 3))); let c = mix3(hex("#f1d489"), hex("#fbeec2"), f); c = mix3(c, hex("#e2bb62"), 0.18 * raios + smooth(e - 0.25, e, r) * 0.6); c = mix3(c, hex("#cda04c"), tri * 0.6);
      const sem = smooth(0.07, 0.04, Math.hypot(r - 0.3, Math.sin(t * 1.5) * 0.3)); c = mix3(c, hex("#4a3319"), sem * 0.8);
      return { h: 0.34 + 0.03 * f + 0.012 * raios - 0.04 * tri - 0.16 * smooth(e - 0.12, e, r), c, a: borda(r - e), g: 0.62, k: 0.3 };
    });
  }],
  morango: [4, (m, s, R) => {
    const an = R() * 6.28, L = 1.55 + R() * 0.2;
    m.pintar((x, y) => {
      [x, y] = gira(x, y, an); const k = (x + L) / (2 * L); if (k <= 0 || k >= 1) return null;
      const w = 1.28 * Math.sin(Math.PI * k ** 0.62) ** 0.7 * (1 - 0.12 * k), d = Math.abs(y) - w; if (d > 0) return null;
      const u = Math.hypot((x + 0.25) / L, y / w), f = fbm(x * 4, y * 4, s), t = Math.atan2(y, x + 0.3); let c = mix3(hex("#d8202a"), hex("#ee5a4e"), f);
      c = mix3(c, hex("#fbd3c4"), smooth(0.62, 0.2, u) * 0.75); c = mix3(c, hex("#fff0e6"), smooth(0.7, 1, Math.sin(t * 13 + f * 2)) * smooth(0.2, 0.45, u) * smooth(0.85, 0.6, u) * 0.55); c = mix3(c, hex("#a80d17"), smooth(-0.16, -0.02, d));
      return { h: 0.36 + 0.03 * f - 0.06 * smooth(0.35, 0.1, u) - 0.17 * smooth(-0.14, 0, d), c, a: borda(d), g: 0.78, k: 0.45 };
    });
  }],
  bacon: [3.6, (m, s, R) => {
    const an = R() * 6.28, L = 1.15 + R() * 0.3, l = 0.42 + R() * 0.12, fase = R() * 6;
    m.pintar((x, y) => {
      [x, y] = gira(x, y, an); y += 0.14 * Math.sin(x * 2.1 + fase);
      const e = 0.05 * (fbm(x * 5, y * 5, s) - 0.5) * 2;
      const d = Math.max(Math.abs(x) - L, Math.abs(y) - l) + e;
      const faixa = fbm(x * 0.8 + 4, y * 5.5, s + 1, 3), p = fbm(x * 9, y * 14, s, 3);
      let c = mix3(hex("#7d2114"), hex("#b04a2c"), p);
      c = mix3(c, hex("#e8bd8a"), smooth(0.5, 0.62, faixa));
      c = mix3(c, hex("#4d1a0c"), smooth(-0.16, 0, d) * 0.6);
      return { h: 0.24 + 0.12 * Math.sin(x * 3.2 + fase) + 0.07 * faixa + 0.04 * p - 0.1 * smooth(-0.1, 0, d), c,
        a: borda(d), g: 0.6, k: 0.5 };
    });
  }],
  cebola: [5, (m, s, R) => {
    const an = R() * 6.28, r0 = 1.45 + R() * 0.5, ab = 1.1 + R() * 1.6, el = 0.8 + R() * 0.2;
    m.pintar((x, y) => {
      [x, y] = gira(x, y, an);
      const t = Math.atan2(y * 1, x), r = Math.hypot(x, y / el) + 0.1 * (noise(t * 1.5 + 8, 1, s) - 0.5);
      const w = 0.15 * smooth(ab, ab - 0.5, Math.abs(t)) + 0.02, d = Math.abs(r - r0);
      if (Math.abs(t) > ab) return null;
      const fora = smooth(-0.12, 0.13, r - r0), f = noise(t * 40, r * 5, s);
      let c = mix3(hex("#f4ecdf"), hex("#e3cfd6"), f * 0.5);
      c = mix3(c, hex("#8c2a5c"), fora * 0.85);
      return { h: 0.13 + 0.24 * cupula(d, w) + 0.06 * Math.sin(t * 3), c, a: borda(d - w) * 0.96, g: 0.75, k: 0.4 };
    });
  }],
  tomate: [6, (m, s, R) => {
    const an = R() * 6.28, r0 = 2.35 + R() * 0.2, n = 5 + Math.floor(R() * 2);
    m.pintar((x, y) => {
      [x, y] = gira(x, y, an);
      const t = Math.atan2(y, x), r = Math.hypot(x, y);
      const e = r0 * (1 + 0.02 * Math.cos(t * n) + 0.02 * (noise(t * 2 + 9, 3, s) - 0.5));
      const dob = (0.5 + 0.35 * (noise(t * 1.3 + 9, 7, s) - 0.5));
      const set = ((t / 6.2832) * n + 50 + 0.12 * Math.sin(r * 3)) % 1;
      const paredeR = Math.min(set, 1 - set) * r * (6.28 / n);
      const cav = smooth(0.1, 0.24, paredeR) * smooth(0.55, 0.8, r) * smooth(e - 0.42 - dob * 0.15, e - 0.62, r);
      const f = fbm(x * 4, y * 4, s), fi = fbm(x * 14, y * 14, s, 2);
      let c = mix3(hex("#c62a16"), hex("#e5523a"), f * 0.8 + fi * 0.3);
      c = mix3(c, hex("#ef8d6d"), smooth(0.7, 0.1, r) * 0.6);
      c = mix3(c, hex("#b8320f"), cav * 0.75);
      const [w1, , id] = worley(x * 3.1, y * 3.1, s);
      const sem = id > 0.35 ? smooth(0.3, 0.2, w1) * smooth(0.5, 0.95, cav) : 0;
      c = mix3(c, hex("#eac069"), sem * 0.9);
      c = mix3(c, hex("#a5130b"), smooth(e - 0.12, e - 0.04, r));
      return { h: 0.34 - 0.13 * cav + 0.09 * sem + 0.03 * f - 0.12 * smooth(e - 0.08, e, r), c, a: borda(r - e),
        g: 0.62 + cav * 0.25, k: 0.45 + cav * 0.25 };
    });
  }],
  azeitona: [2.4, (m, s, R) => {
    const an = R() * 6.28, r0 = 0.62 + R() * 0.06, el = 0.88 + R() * 0.12;
    m.pintar((x, y) => {
      [x, y] = gira(x, y, an);
      const r = Math.hypot(x, y / el), w = 0.29, d = Math.abs(r - r0), f = fbm(x * 9, y * 9, s, 3);
      let c = mix3(hex("#2a1a20"), hex("#4b2c33"), f);
      c = mix3(c, hex("#7a5548"), smooth(0.05, -0.2, r - r0) * 0.55);
      return { h: 0.1 + 0.36 * cupula(d, w) ** 0.7, c, a: borda(d - w), g: 0.78, k: 0.42 };
    });
  }],
  manjericao: [4.8, (m, s, R) => {
    const an = R() * 6.28, L = 1.7 + R() * 0.35, l = 0.88 + R() * 0.16, cv = (R() - 0.5) * 0.35;
    m.pintar((x, y) => {
      [x, y] = gira(x, y, an); y += cv * (1 - (x / L) ** 2);
      const k = (x + L) / (2 * L);
      if (k <= 0 || k >= 1) return Math.abs(y - 0) < 0.06 && x < 0 && x > -L - 0.3 ? { h: 0.2, c: hex("#5f8a35"), a: 1, g: 0.5, k: 0.3 } : null;
      const w = l * Math.sin(Math.PI * k ** 0.78) ** 0.72 + 0.03 * Math.sin(k * 40);
      const u = y / w, v = Math.sin((k * 7.5 - Math.abs(u) * 1.35) * 6.28);
      const nerv = smooth(0.86, 1, v) * smooth(0.02, 0.2, Math.abs(u)), meio = smooth(0.05, 0.015, Math.abs(y));
      const f = fbm(x * 3, y * 3, s);
      let c = mix3(hex("#1f5a16"), hex("#4c8f2a"), f);
      c = mix3(c, hex("#8fbb5a"), Math.max(meio * 0.8, nerv * 0.35));
      return { h: 0.22 + 0.32 * (1 - u * u) * Math.sin(3.14 * k) + 0.05 * (1 - Math.abs(v)) - 0.07 * meio - 0.035 * nerv
        + 0.12 * Math.sin(k * 5 + s), c, a: borda(Math.abs(y) - w), g: 0.55, k: 0.32 };
    });
  }],
  cogumelo: [4, (m, s, R) => {
    const an = R() * 6.28, r0 = 1.25 + R() * 0.15;
    m.pintar((x, y) => {
      [x, y] = gira(x, y, an);
      x += 0.14 * (noise(x * 1.6, y * 1.6, s) - 0.5) * 2; y += 0.12 * (noise(x * 1.4, y * 1.4, s + 4) - 0.5) * 2;
      const ch = Math.max(Math.hypot(x, (y + 0.1) * 1.25) - r0, y - 0.42 + 0.16 * Math.cos(x * 2.4));
      const cabo = Math.max(Math.abs(x) - 0.34 - 0.12 * smooth(0.4, 1.1, y), Math.hypot(x * 0.8, y - 0.55) - 0.68, -y - 0.3);
      const q = clamp(0.5 + (cabo - ch) / 0.5), d = mix(cabo, ch, q) - 0.25 * q * (1 - q);
      const f = fbm(x * 4, y * 4, s), p = fbm(x * 18, y * 18, s, 2);
      let c = mix3(hex("#ead7b8"), hex("#faf0dc"), f);
      const lam = smooth(0.13, 0.03, Math.abs(y - 0.28 + 0.14 * Math.cos(x * 2.4))) * smooth(0.36, 0.5, Math.abs(x)) * smooth(r0, r0 - 0.25, Math.abs(x));
      c = mix3(c, hex("#6d4a30"), lam * 0.85);
      c = mix3(c, hex("#9d7248"), smooth(-0.14, 0, d) * 0.75);
      return { h: 0.26 + 0.03 * f + 0.02 * p - 0.06 * lam - 0.1 * smooth(-0.08, 0, d), c, a: borda(d), g: 0.45, k: 0.2 };
    });
  }],
  pimentao: [4.6, (m, s, R) => {
    const an = R() * 6.28, r0 = 1.5 + R() * 0.35, ab = 0.85 + R() * 0.5;
    m.pintar((x, y) => {
      [x, y] = gira(x, y, an); x += r0 * 0.6;
      const t = Math.atan2(y, x), r = Math.hypot(x, y) + 0.12 * Math.sin(t * 5 + s);
      const d = Math.max(Math.abs(r - r0) - 0.2, (Math.abs(t) - ab) * r0);
      const fora = smooth(-0.2, 0.2, r - r0), f = fbm(x * 5, y * 5, s);
      const c = mix3(mix3(hex("#b5cf7a"), hex("#7dab3f"), f), hex("#1f6a1d"), smooth(0.45, 0.8, fora));
      return { h: 0.22 + 0.17 * fora + 0.03 * f - 0.1 * smooth(-0.08, 0, d), c, a: borda(d), g: 0.72, k: 0.45 };
    });
  }],
};

// ---- pizza inteira, 35 cm ----
const RP = 17;
const raio = (t) => RP * (1 + 0.018 * (fbm(Math.cos(t) * 2 + 5, Math.sin(t) * 2 + 5, 3) - 0.5) * 2);
const LADO = 36.8, PB = 38;

const base = {
  async bola() {
    const m = new Mapa(16, 16, 60);
    m.pintar((x, y) => {
      const t = Math.atan2(y, x), r = Math.hypot(x, y), e = 6 * (1 + 0.03 * (fbm(Math.cos(t) + 3, Math.sin(t) + 3, 1) - 0.5) * 2);
      const f = fbm(x * 1.2, y * 1.2, 2), far = smooth(0.35, 0.8, fbm(x * 2.5 + f, y * 2.5, 8, 6)) * (0.5 + 0.5 * fbm(x * 14, y * 14, 6, 3));
      const dob = Math.exp(-(((x * 0.6 + y * 0.8 + 1.4 + Math.sin(x)) / 0.25) ** 2)) * smooth(4.5, 2, r);
      return { h: 4.2 * cupula(r, e) ** 0.9 + 0.25 * f - 0.12 * dob + 0.03 * far, c: mix3(hex("#ecd9b4"), hex("#fffaf0"), far * 0.4),
        a: borda(r - e), g: 0.3, k: 0.08 };
    });
    await m.salvar(DIR + "bola.webp", { escala: 0.75, sss: 0.45, alcance: 5 });
  },
  async massa() {
    const m = new Mapa(LADO, LADO, PB);
    m.pintar((x, y) => {
      const t = Math.atan2(y, x), r = Math.hypot(x, y), e = raio(t);
      if (r > e + 0.1) return null;
      const an = smooth(e - 3, e - 1.5, r) * cupula(Math.max(0, r - e + 1.1), 1.12);
      const f = fbm(x * 0.6, y * 0.6, 2), far = smooth(0.35, 0.8, fbm(x * 1.4 + f, y * 1.4, 8, 6)) * (0.5 + 0.5 * fbm(x * 12, y * 12, 6, 3));
      const [w] = worley(x * 0.42, y * 0.42, 6);
      return { h: 0.35 + 1.15 * an + 0.22 * f + 0.14 * smooth(0, 0.7, w) + 0.03 * fbm(x * 5, y * 5, 4, 3),
        c: mix3(hex("#e9d3a8"), hex("#fffaf0"), far * 0.32), a: borda(r - e), g: 0.3, k: 0.08 };
    });
    await m.salvar(DIR + "massa.webp", { topoMax: 2.2, relevo: 512, escala: 1, sss: 0.4, alcance: 2.2 });
  },
  async molho() {
    const m = new Mapa(LADO, LADO, PB);
    m.pintar((x, y) => {
      const t = Math.atan2(y, x), r = Math.hypot(x, y);
      const e = raio(t) - 2 + 0.7 * (fbm(Math.cos(t) * 5 + 9, Math.sin(t) * 5 + 9, 5) - 0.5);
      if (r > e + 0.1) return null;
      const esp = Math.sin(r * 2.1 + t + fbm(x * 0.5, y * 0.5, 4) * 3), f = fbm(x * 1.6, y * 1.6, 7), p = fbm(x * 7, y * 7, 2, 3);
      let c = mix3(hex("#8a1508"), hex("#b9300f"), f * 0.8 + p * 0.3);
      c = mix3(c, hex("#6f1207"), smooth(0.62, 0.75, fbm(x * 5, y * 5, 14)) * 0.5);
      return { h: 0.2 * smooth(e, e - 0.5, r) + 0.07 * esp + 0.12 * f + 0.08 * p, c, a: smooth(e, e - 0.18, r), g: 0.68, k: 0.42 };
    });
    await m.salvar(DIR + "molho.webp", { topoMax: 2.2, relevo: 512, escala: 0.8, qualidade: 74, sombra: 0.15 });
  },
  async queijo() {
    const m = new Mapa(LADO, LADO, PB), R = rng(5);
    for (let i = 0; i < 2600; i++) {
      const rr = Math.sqrt(R()) * (RP - 2.1), t0 = R() * 6.28, cx = rr * Math.cos(t0), cy = rr * Math.sin(t0);
      const t = R() * 6.28, L = 0.4 + R() * 0.75, w = 0.13 + R() * 0.07, cur = (R() - 0.5) * 0.35, tom = R();
      const ax = cx - Math.cos(t) * L, ay = cy - Math.sin(t) * L, bx = cx + Math.cos(t) * L, by = cy + Math.sin(t) * L;
      const inc = (R() - 0.5) * 0.25;
      m.pintar((x, y, h0) => {
        const [, k] = capsula(x, y, ax, ay, bx, by), q = cur * 4 * k * (1 - k);
        const [d, k2] = capsula(x + Math.sin(t) * q, y - Math.cos(t) * q, ax, ay, bx, by);
        if (d > w) return null;
        const h = Math.max(0.05, h0 * 0.75) + w * 1.1 * cupula(d, w) ** 0.6 + inc * (k2 - 0.5);
        if (h < h0) return null;
        return { h, c: mix3(hex("#f3dfa4"), hex("#fff6da"), tom), a: borda(d - w + 0.02), g: 0.5, k: 0.16 };
      }, [Math.min(ax, bx) - 0.5, Math.min(ay, by) - 0.5, Math.max(ax, bx) + 0.5, Math.max(ay, by) + 0.5]);
    }
    await m.salvar(DIR + "queijo.webp", { topoMax: 2.2, relevo: 512, escala: 0.86, qualidade: 74, sss: 0.45, sombra: 0.45, alcance: 0.8 });
  },
  async assada() {
    const m = new Mapa(LADO, LADO, PB);
    m.pintar((x, y) => {
      const t = Math.atan2(y, x), r = Math.hypot(x, y), e = raio(t);
      if (r > e + 0.1) return null;
      const f = fbm(x * 0.7, y * 0.7, 2), p = fbm(x * 6, y * 6, 4, 3), q = fbm(x * 2, y * 2, 12);
      const lim = e - 2.05 + 0.9 * (fbm(Math.cos(t) * 6 + 9, Math.sin(t) * 6 + 9, 5) - 0.5);
      // borda
      const an = smooth(e - 2.8, e - 1.5, r) * cupula(Math.max(0, r - e + 1.15), 1.17);
      const [b1, , bid] = worley(x * 0.75 + q * 0.6, y * 0.75, 31);
      const bolha = bid > 0.5 ? cupula(Math.min(b1, 0.5), 0.5) : 0;
      let cb = mix3(hex("#cf8b3c"), hex("#edc27c"), clamp(f * 1.2 - 0.1 + smooth(1.2, 0, e - r) * 0.1));
      cb = mix3(cb, hex("#96501c"), smooth(0.45, 0.72, q) * 0.7);
      cb = mix3(cb, hex("#2d150a"), smooth(0.35, 0.95, bolha) * smooth(0.45, 0.6, f + q * 0.25) * 0.85);
      cb = mix3(cb, hex("#fff3da"), smooth(0.66, 0.8, fbm(x * 3, y * 3, 77, 5)) * 0.3);
      const hb = 0.35 + 1.45 * an + 0.22 * bolha * an + 0.12 * f + 0.05 * p;
      // queijo derretido
      const [w1, , id] = worley(x * 0.55 + fbm(x, y, 5) * 0.9, y * 0.55 + fbm(x, y, 6) * 0.9, 9);
      const bq = id > 0.35 ? cupula(Math.min(w1, 0.55), 0.55) : 0;
      const tost = smooth(0.3, 1.0, bq * 0.55 + (fbm(x * 0.8, y * 0.8, 41, 6) - 0.25) * 0.9);
      let cq = mix3(hex("#f0b94f"), hex("#fbe2a0"), smooth(0.2, 0.8, fbm(x * 0.7, y * 0.7, 15, 6)));
      const mol = smooth(0.52, 0.86, fbm(x * 0.6 + q, y * 0.6, 23, 6) + 0.3 * smooth(lim - 1.6, lim, r));
      cq = mix3(cq, hex("#c8441a"), mol * 0.8);
      cq = mix3(cq, hex("#c0752a"), tost * 0.62);
      cq = mix3(cq, hex("#6e3312"), smooth(0.75, 1, tost) * smooth(0.5, 0.7, q) * 0.45);
      const hq = 0.5 + 0.2 * bq + 0.16 * f + 0.05 * p - 0.1 * mol;
      const k = smooth(lim + 0.12, lim - 0.12, r);
      return { h: mix(hb, hq, k), c: mix3(cb, cq, k), a: borda(r - e), g: mix(0.3, 0.7, k), k: mix(0.12, 0.42, k) };
    });
    await m.salvar(DIR + "assada.webp", { topoMax: 2.2, relevo: 512, escala: 0.86, qualidade: 76, sss: 0.3, alcance: 2.2 });
  },
  // ---- forno: medidas em cm, boca em meio círculo de raio 30 ----
  async fachada() {
    const m = new Mapa(200, 120, 9);
    const tij = (u, v, L, A, s) => {
      const fi = Math.floor(v / A), uu = u + (fi & 1 ? L / 2 : 0), co = Math.floor(uu / L);
      const du = Math.min(uu - co * L, (co + 1) * L - uu), dv = Math.min(v - fi * A, (fi + 1) * A - v);
      return [Math.min(du, dv), noise(co * 7.3 + 0.5, fi * 3.7 + 0.5, s), co * 31 + fi];
    };
    m.pintar((x, y) => {
      const alto = 60 - y, r = Math.hypot(x, alto);
      if (r < 30) return null;
      const w = (fbm(x * 0.35, y * 0.35, 3) - 0.5) * 1.1;
      let d, id, k;
      if (r < 43) {
        const n = 17, t = (Math.atan2(alto, x) / Math.PI) * n, q = Math.floor(t);
        d = Math.min(Math.min(t - q, q + 1 - t) * ((Math.PI * r) / n), r - 29.2, 43 - r); id = hashf(q * 5.1, 3); k = q;
      } else [d, id, k] = tij(x + 200, alto + 0.01, 22, 7.2, 4);
      const e = smooth(0.35, 1.0, d + w * 0.45), f = fbm(x * 0.8 + k, y * 0.8, 6, 5), p = fbm(x * 3, y * 3, 8, 3);
      let c = mix3(hex("#7c3a24"), hex("#b8663f"), clamp(id * 0.8 + f * 0.5 - 0.1));
      c = mix3(c, hex("#4a2418"), smooth(0.55, 0.8, f) * 0.5);
      c = mix3(c, hex("#1b1310"), smooth(16, 0, r - 30 + 7 * (fbm(x * 0.12, y * 0.12, 5) - 0.5)) * 0.8);
      c = mix3(hex("#8d8073"), c, e);
      return { h: 1.5 * e + 0.7 * f * e + 0.25 * p, c, a: 1, g: 0.2, k: 0.04 };
    });
    await m.salvar(DIR + "fachada.webp", { escala: 1, qualidade: 78, alcance: 6, sss: 0.1, topoMax: 3 });
  },
  async tijolo() {
    const m = new Mapa(88, 57.6, 11);
    m.pintar((x0, y0) => {
      const x = x0 + 44, y = y0 + 28.8, fi = Math.floor(y / 7.2), uu = x + (fi & 1 ? 11 : 0), co = Math.floor(uu / 22);
      const d = Math.min(uu - co * 22, (co + 1) * 22 - uu, y - fi * 7.2, (fi + 1) * 7.2 - y);
      const id = noise((co % 4) * 7.3 + 0.5, fi * 3.7 + 0.5, 4), f = fbm(x / 88 * 32, y / 57.6 * 32, 6, 5, 32);
      const e = smooth(0.35, 1, d + (f - 0.5));
      const c = mix3(hex("#8d7c6c"), mix3(hex("#8a5038"), hex("#cc9068"), clamp(id * 0.7 + f * 0.5 - 0.1)), e);
      return { h: 1.2 * e + 0.8 * f, c, a: 1, g: 0.2, k: 0.03 };
    });
    await m.salvar(DIR + "tijolo.webp", { escala: 1, qualidade: 74, alcance: 4, sss: 0.1, topoMax: 3 });
  },
  async porta() {
    const m = new Mapa(64, 33, 20);
    m.pintar((x, y) => {
      const v = 16.5 - y, r = Math.hypot(x, v);
      if (r > 31.5 || v < 0) return null;
      const f = fbm(x * 0.5, y * 0.5, 3, 6), p = fbm(x * 4, y * 4, 5, 3);
      const aro = smooth(27.8, 28.3, r) + smooth(2.8, 2.3, v), fx = [8, 19].some((q) => Math.abs(v - q) < 1.5) ? smooth(1.5, 1.2, Math.min(Math.abs(v - 8), Math.abs(v - 19))) : 0;
      let h = 0.4 + 0.5 * clamp(Math.max(aro, fx)) + 0.12 * f + 0.05 * p;
      const reb = (cx, cy) => { const d = Math.hypot(x - cx, v - cy); if (d < 0.85) h = Math.max(h, 0.95 + 0.6 * cupula(d, 0.85)); };
      for (let i = 1; i < 14; i++) reb(Math.cos((i / 14) * Math.PI) * 29.7, Math.sin((i / 14) * Math.PI) * 29.7);
      for (const q of [8, 19]) for (let i = -3; i <= 3; i++) if (Math.abs(i * 7.5) < Math.sqrt(784 - q * q) - 1 && Math.abs(i) > 0) reb(i * 7.5, q);
      const [dp] = capsula(x, v, -7, 13.5, 7, 13.5);
      if (dp < 1.1) h = Math.max(h, 1.8 + 1.1 * cupula(dp, 1.1));
      for (const q of [-6, 6]) if (Math.hypot(x - q, v - 13.5) < 1.7) h = Math.max(h, 1.6);
      let c = mix3(hex("#26272a"), hex("#4c4c4e"), f * 0.9 + p * 0.2);
      c = mix3(c, hex("#6b3b22"), smooth(0.56, 0.78, fbm(x * 0.9, y * 0.9, 17, 6)) * 0.7);
      if (dp < 1.1) c = mix3(c, hex("#8b8a88"), 0.7);
      return { h, c, a: smooth(31.5, 31.4, r), g: 0.5, k: 0.35 };
    });
    await m.salvar(DIR + "porta.webp", { escala: 0.8, alcance: 4, sss: 0.05, topoMax: 3 });
  },
  async madeira() {
    const m = new Mapa(48, 48, 14);
    m.pintar((x, y) => {
      const v = fbm(x * 0.9 + 0.6 * fbm(x * 0.15, y * 0.05, 4), y * 0.035, 3, 6), fio = fbm(x * 9, y * 0.25, 6, 3);
      let c = mix3(hex("#8d5a2c"), hex("#d3a062"), v);
      c = mix3(c, hex("#5a3415"), smooth(0.55, 0.75, Math.abs(Math.sin(v * 22))) * 0.28 + smooth(0.6, 0.8, fio) * 0.3);
      return { h: 0.2 + 0.05 * fio + 0.04 * v, c, a: 1, g: 0.3, k: 0.08 };
    });
    await m.salvar(DIR + "madeira.webp", { escala: 1, qualidade: 76 });
  },
  async granito() {
    const N = 1024, b = Buffer.alloc(N * N * 3);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N;
      const wx = u + 0.006 * fbm(u * 64, v * 64, 3, 2, 64), wy = v + 0.006 * fbm(u * 64, v * 64, 4, 2, 64);
      const [a1, a2, i1] = worley(wx * 120, wy * 120, 1, 120), [c1, , i2] = worley(wx * 170, wy * 170, 2, 170);
      const nuv = fbm(u * 6, v * 6, 9, 5, 6);
      let g = 0.6 + 0.1 * (i1 - 0.5) + 0.12 * (nuv - 0.5) + 0.04 * clamp((a2 - a1) * 3);
      if (i1 > 0.9) g = 0.72 + 0.06 * noise(u * 200, v * 200, 2, 200);
      const esc = (i2 > 0.8 ? smooth(0.62, 0.4, c1) : 0) * smooth(0.36, 0.52, nuv);
      g = mix(g, 0.3 + 0.1 * i1, esc * 0.8);
      g += (hashf(x, y) - 0.5) * 0.045;
      const q = (y * N + x) * 3;
      b[q] = 255 * clamp(g * 1.0); b[q + 1] = 255 * clamp(g * 0.995); b[q + 2] = 255 * clamp(g * 0.985);
    }
    await sharp(b, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 62 }).toFile(DIR + "granito.webp");
  },
};
const hashf = (x, y) => noise(x * 1.37, y * 1.71, 5);

async function item(nome) {
  if (base[nome]) return base[nome]();
  const [lado, fn] = itens[nome], idx = Object.keys(itens).indexOf(nome) + 1;
  for (let v = 0; v < VAR; v++) {
    const m = new Mapa(lado, lado, PPC), s = idx * 100 + v;
    fn(m, s, rng(s));
    await m.salvar(`${FOTOS}${nome}-${v}.webp`, { sss: /catupiry|cream|branco|cebola|ovo|coco|banana/.test(nome) ? 0.5 : 0.25 });
  }
}

const pedidos = process.argv.slice(2);
if (pedidos.length) for (const p of pedidos) await item(p);
else {
  const fila = [...Object.keys(base), ...Object.keys(itens)];
  const vaga = async () => {
    for (let n; (n = fila.shift()); ) {
      const t = Date.now();
      await new Promise((ok, erro) =>
        spawn(process.execPath, [fileURLToPath(import.meta.url), n], { stdio: "inherit" })
          .on("exit", (c) => (c ? erro(new Error(`falhou: ${n}`)) : ok())));
      console.log(n, ((Date.now() - t) / 1000).toFixed(1) + "s");
    }
  };
  await Promise.all(Array.from({ length: Math.min(6, Math.max(1, availableParallelism() - 2)) }, vaga));
}
