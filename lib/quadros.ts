import type { Modo } from "./pedido.ts";
// Filme avançado pela rolagem: baixa os quadros do mais espaçado para o mais denso e mantém poucos decodificados.
// Entre dois quadros, desloca cada ponto da imagem pelo caminho que ele faz de um para o outro (fluxo.webp, de cena-loja/fluxo.mjs).
// Só misturar os vizinhos dava imagem dupla no meio do caminho, e a rolagem parecia engasgar.

/** pasta das fotos, mapa de movimento e quantidade de quadros. Aberta: da calçada à impressora. Fechada: da calçada ao cardápio na porta; de dia e de madrugada a câmera é a mesma, e o mapa também */
export type Filme = { pasta: string; fluxo: string; total: number };
export type Formato = "retrato" | "paisagem";
export const filmeDe = (modo: Modo, formato: Formato): Filme => (modo === "aberta" ? { pasta: formato, fluxo: `${formato}/fluxo`, total: 150 } : { pasta: `${modo}/${formato}`, fluxo: `fechada-${formato}`, total: 60 });
const JANELA = 9; // quadros prontos de cada lado do atual; 19 quadros em pé ocupam perto de 45 MB

const ESCALA = 0.06, COLUNAS = 12; // iguais às de cena-loja/fluxo.mjs

const VERTICE = "attribute vec2 p; varying vec2 v; void main() { v = vec2(p.x + 1., 1. - p.y) / 2.; gl_Position = vec4(p, 0., 1.); }";
const PIXEL = `precision highp float; varying vec2 v; uniform sampler2D fotoA, fotoB, fluxo; uniform float t, tem, linhas; uniform vec2 lugar, meio;
vec2 anda(vec2 p) { return (texture2D(fluxo, (lugar + clamp(p, meio, 1. - meio)) / vec2(${COLUNAS}., linhas)).rg * 255. - 128.) / 127. * ${ESCALA}; }
float dentro(vec2 p) { vec2 d = step(vec2(0.), p) * step(p, vec2(1.)); return d.x * d.y; }
void main() {
  vec2 a = v, b = v;
  // de onde veio o ponto que está aqui no instante t
  if (tem > .5) { for (int i = 0; i < 3; i++) a = v - t * anda(a); b = a + anda(a); }
  float na = (1. - t) * dentro(a), nb = t * dentro(b);
  gl_FragColor = na + nb > 0. ? vec4((texture2D(fotoA, a).rgb * na + texture2D(fotoB, b).rgb * nb) / (na + nb), 1.) : texture2D(fotoA, v);
}`;

/** desenha a passagem entre duas fotos na placa de vídeo */
class Pintor {
  private gl: WebGLRenderingContext;
  private vagas: { foto: number; textura: WebGLTexture; uso: number }[] = [];
  private mapa: WebGLTexture | null = null;
  private onde: Record<string, WebGLUniformLocation | null> = {};
  private vez = 0;
  private constructor(private tela: HTMLCanvasElement, gl: WebGLRenderingContext) {
    this.gl = gl;
    const programa = gl.createProgram()!;
    for (const [tipo, codigo] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, PIXEL]] as const) {
      const s = gl.createShader(tipo)!; gl.shaderSource(s, codigo); gl.compileShader(s); gl.attachShader(programa, s);
    }
    gl.linkProgram(programa);
    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(programa) ?? "programa da rolagem");
    gl.useProgram(programa);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(programa, "p"); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    for (const n of ["fotoA", "fotoB", "fluxo", "t", "tem", "linhas", "lugar", "meio"]) this.onde[n] = gl.getUniformLocation(programa, n);
    gl.uniform1i(this.onde.fotoA, 0); gl.uniform1i(this.onde.fotoB, 1); gl.uniform1i(this.onde.fluxo, 2);
    for (let i = 0; i < 4; i++) this.vagas.push({ foto: -1, textura: this.nova(), uso: 0 });
  }
  /** null quando o aparelho não tem WebGL */
  static criar(tela: HTMLCanvasElement) {
    const gl = tela.getContext("webgl", { alpha: false, antialias: false, depth: false });
    if (!gl || gl.isContextLost()) return null;
    try { return new Pintor(tela, gl); } catch (e) { console.warn("Rolagem sem o movimento entre as fotos", e); return null; }
  }
  private nova() {
    const { gl } = this, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  private subir(b: ImageBitmap) { this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGB, this.gl.RGB, this.gl.UNSIGNED_BYTE, b); }
  private prender(lugar: number, foto: number, b: ImageBitmap) {
    const { gl } = this; let v = this.vagas.find((x) => x.foto === foto);
    gl.activeTexture(gl.TEXTURE0 + lugar);
    if (v) gl.bindTexture(gl.TEXTURE_2D, v.textura);
    else { v = this.vagas.reduce((x, y) => (y.uso < x.uso ? y : x)); v.foto = foto; gl.bindTexture(gl.TEXTURE_2D, v.textura); this.subir(b); }
    v.uso = ++this.vez;
  }
  guardarMapa(b: ImageBitmap, linhas: number) {
    const { gl } = this; if (b.width > gl.getParameter(gl.MAX_TEXTURE_SIZE) || b.height > gl.getParameter(gl.MAX_TEXTURE_SIZE)) return;
    gl.activeTexture(gl.TEXTURE2); this.mapa = this.nova(); this.subir(b);
    gl.uniform2f(this.onde.meio, (COLUNAS / b.width) * 0.5, (linhas / b.height) * 0.5); gl.uniform1f(this.onde.linhas, linhas);
  }
  pintar(a: number, fotoA: ImageBitmap, b: number, fotoB: ImageBitmap, t: number) {
    const { gl } = this; if (gl.isContextLost()) return;
    if (this.tela.width !== fotoA.width || this.tela.height !== fotoA.height) { this.tela.width = fotoA.width; this.tela.height = fotoA.height; }
    gl.viewport(0, 0, this.tela.width, this.tela.height);
    this.prender(0, a, fotoA); this.prender(1, b, fotoB);
    gl.uniform1f(this.onde.t, t); gl.uniform1f(this.onde.tem, this.mapa && b === a + 1 ? 1 : 0); gl.uniform2f(this.onde.lugar, a % COLUNAS, Math.floor(a / COLUNAS));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

export class Quadros {
  private arquivos: (Blob | undefined)[] = [];
  private prontos = new Map<number, ImageBitmap>();
  private decodificando = new Set<number>();
  private destino = 0; // para onde a rolagem aponta
  private pos = 0; // onde a câmera está, indo atrás do destino
  private alvo = 0;
  private naTela = "";
  private corte = new AbortController();
  private pintor: Pintor | null = null;
  private cx: CanvasRenderingContext2D | null = null; // sem WebGL, só mistura as fotos
  private mapa: ImageBitmap | null = null;
  // a roda do mouse já chega suavizada pelo Lenis; o dedo rola aos saltos e pede mais peso
  private peso = matchMedia("(pointer: fine)").matches ? 30 : 11;

  constructor(private tela: HTMLCanvasElement, private filme: Filme, private poupar: boolean) {
    this.pintor = Pintor.criar(tela);
    if (!this.pintor) this.cx = tela.getContext("2d", { alpha: false });
    // o aparelho pode tomar a placa de vídeo de volta; quando devolve, monta tudo de novo
    tela.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.pintor = null; });
    tela.addEventListener("webglcontextrestored", () => { this.pintor = Pintor.criar(tela); if (this.mapa) this.pintor?.guardarMapa(this.mapa, this.linhas); this.naTela = ""; this.pintar(); });
    this.seguir();
  }

  private get linhas() { return Math.ceil((this.filme.total - 1) / COLUNAS); }

  // começa a baixar, ou retoma o que faltou depois de parar()
  seguir() {
    this.corte.abort();
    const TOTAL = this.filme.total, { signal } = (this.corte = new AbortController());
    // rede lenta ou economia de dados: só cinco fotos paradas
    const passos = this.poupar ? [38] : [32, 16, 8, 4, 2, 1], ordem = [0, TOTAL - 1];
    for (const p of passos) for (let i = 0; i < TOTAL; i += p) if (!ordem.includes(i)) ordem.push(i);
    const fila = ordem.filter((i) => !this.arquivos[i]);
    const vaga = async () => {
      for (let i; (i = fila.shift()) !== undefined && !signal.aborted; ) {
        try {
          const r = await fetch(`/filme/${this.filme.pasta}/${String(i).padStart(3, "0")}.webp`, { signal });
          if (r.ok) { this.arquivos[i] = await r.blob(); this.preparar(); }
        } catch { /* sem este quadro, o vizinho aparece no lugar */ }
      }
    };
    if (this.pintor && !this.mapa && !this.poupar) void this.buscarMapa(signal);
    for (let i = 0; i < 6; i++) void vaga();
    this.preparar();
  }

  private async buscarMapa(signal: AbortSignal) {
    try {
      const r = await fetch(`/filme/${this.filme.fluxo}.webp`, { signal }); if (!r.ok) return;
      this.mapa = await createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" }); // são números, não cores
      this.pintor?.guardarMapa(this.mapa, this.linhas); this.naTela = ""; this.pintar();
    } catch { /* sem o mapa, mistura as fotos vizinhas */ }
  }

  private maisPerto(tem: (i: number) => boolean) {
    for (let d = 0; d < this.filme.total; d++) { if (tem(this.alvo - d)) return this.alvo - d; if (tem(this.alvo + d)) return this.alvo + d; }
    return -1;
  }
  private preparar() {
    const perto = this.maisPerto((i) => !!this.arquivos[i]), quer = new Set([perto]);
    for (let d = 0; d <= JANELA; d++) for (const i of [this.alvo + d, this.alvo - d]) if (this.arquivos[i]) quer.add(i);
    for (const [i, b] of this.prontos) if (!quer.has(i)) { b.close(); this.prontos.delete(i); }
    for (const i of quer) {
      if (i < 0 || this.prontos.has(i) || this.decodificando.has(i) || this.decodificando.size > 3) continue;
      this.decodificando.add(i);
      createImageBitmap(this.arquivos[i]!).then((b) => {
        this.decodificando.delete(i);
        if (this.corte.signal.aborted) return b.close();
        this.prontos.set(i, b); this.pintar(); this.preparar();
      }, () => { this.decodificando.delete(i); this.arquivos[i] = undefined; });
    }
  }
  private pintar() {
    // os dois vizinhos da posição; enquanto faltam quadros no meio, mistura os mais próximos que já chegaram
    const TOTAL = this.filme.total; let a = Math.floor(this.pos), b = Math.min(TOTAL - 1, a + 1);
    while (a >= 0 && !this.prontos.has(a)) a--;
    while (b < TOTAL && !this.prontos.has(b)) b++;
    if (a < 0 || b >= TOTAL || b - a > 2) a = b = this.maisPerto((n) => this.prontos.has(n));
    if (a < 0 || (!this.naTela && Math.abs(a - this.pos) > 8)) return; // na chegada, a foto fixa segura a tela até o quadro certo baixar
    const parte = b > a ? Math.round(((this.pos - a) / (b - a)) * 256) / 256 : 0, chave = `${a} ${b} ${parte}`;
    if (chave === this.naTela) return;
    const base = this.prontos.get(a)!;
    if (this.pintor) this.pintor.pintar(a, base, b, this.prontos.get(b)!, parte);
    else if (this.cx) {
      if (this.tela.width !== base.width) { this.tela.width = base.width; this.tela.height = base.height; }
      this.cx.globalAlpha = 1; this.cx.drawImage(base, 0, 0);
      if (parte) { this.cx.globalAlpha = parte; this.cx.drawImage(this.prontos.get(b)!, 0, 0); }
    } else return;
    this.naTela = chave; this.tela.dataset.quadro = String(parte < 0.5 ? a : b);
  }
  ir(progresso: number) { this.destino = Math.min(1, Math.max(0, progresso)) * (this.filme.total - 1); }
  // chamado a cada quadro da tela. A câmera segue a rolagem com um pouco de peso
  andar(dt: number) {
    const falta = this.destino - this.pos; if (!falta) return;
    this.pos = Math.abs(falta) < 0.02 ? this.destino : this.pos + falta * (1 - Math.exp(-Math.min(dt, 0.1) * this.peso));
    this.pintar();
    const n = Math.round(this.pos); if (n !== this.alvo) { this.alvo = n; this.preparar(); }
  }
  get chegou() { return this.pos > this.filme.total - 1.4; }
  // quem pula para o pedido não baixa o resto
  parar() { this.corte.abort(); for (const b of this.prontos.values()) b.close(); this.prontos.clear(); this.naTela = ""; }
}
