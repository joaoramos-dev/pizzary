import type { Filme } from "./quadros.ts";
// Filme avançado pela rolagem: baixa primeiro os quadros à frente da câmera e mantém poucos decodificados.
// A câmera só anda por onde os quadros já estão prontos: na dúvida ela chega um pouco depois, mas nunca pula.
// Entre dois quadros, desloca cada ponto da imagem pelo caminho que ele faz de um para o outro (fluxo.webp, de cena-loja/fluxo.mjs).
// Só misturar os vizinhos dava imagem dupla no meio do caminho, e a rolagem parecia engasgar.

const JANELA = 9; // quadros prontos de cada lado do atual; 19 quadros em pé ocupam perto de 45 MB

const CORRIDA = 130; // quadros por segundo no máximo, para alcançar a rolagem sem parecer um corte
const PACIENCIA = 0.6; // segundos parada à espera de um quadro; depois disso, segue com os que tem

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
type Tela = HTMLCanvasElement | OffscreenCanvas;
class Pintor {
  private gl: WebGLRenderingContext;
  private vagas: { foto: number; textura: WebGLTexture; uso: number }[] = [];
  private mapa: WebGLTexture | null = null;
  private onde: Record<string, WebGLUniformLocation | null> = {};
  private vez = 0;
  subiu = false; // a última pintura precisou subir foto
  private constructor(private tela: Tela, gl: WebGLRenderingContext) {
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
    for (let i = 0; i < 8; i++) this.vagas.push({ foto: -1, textura: this.nova(), uso: 0 });
  }
  /** null quando o aparelho não tem WebGL */
  static criar(tela: Tela) {
    const gl = tela.getContext("webgl", { alpha: false, antialias: false, depth: false }) as WebGLRenderingContext | null;
    if (!gl || gl.isContextLost()) return null;
    try { return new Pintor(tela, gl); } catch (e) { console.warn("Rolagem sem o movimento entre as fotos", e); return null; }
  }
  private nova() {
    const { gl } = this, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  private subir(b: ImageBitmap) { this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA, this.gl.RGBA, this.gl.UNSIGNED_BYTE, b); }
  private prender(lugar: number, foto: number, b: ImageBitmap) {
    const { gl } = this; let v = this.vagas.find((x) => x.foto === foto);
    gl.activeTexture(gl.TEXTURE0 + lugar);
    if (v) gl.bindTexture(gl.TEXTURE_2D, v.textura);
    else { v = this.vagas.reduce((x, y) => (y.uso < x.uso ? y : x)); v.foto = foto; gl.bindTexture(gl.TEXTURE_2D, v.textura); this.subir(b); this.subiu = true; }
    v.uso = ++this.vez;
  }
  /** subir uma foto toma quase um quadro inteiro da tela: vai antes da hora, uma por vez. Diz se subiu */
  adiantar(foto: number, b: ImageBitmap) {
    if (this.gl.isContextLost() || this.vagas.some((x) => x.foto === foto)) return false;
    this.prender(3, foto, b); return true;
  }
  guardarMapa(b: ImageBitmap, linhas: number) {
    const { gl } = this; if (b.width > gl.getParameter(gl.MAX_TEXTURE_SIZE) || b.height > gl.getParameter(gl.MAX_TEXTURE_SIZE)) return;
    gl.activeTexture(gl.TEXTURE2); this.mapa = this.nova(); this.subir(b);
    gl.uniform2f(this.onde.meio, (COLUNAS / b.width) * 0.5, (linhas / b.height) * 0.5); gl.uniform1f(this.onde.linhas, linhas);
  }
  pintar(a: number, fotoA: ImageBitmap, b: number, fotoB: ImageBitmap, t: number) {
    const { gl } = this; this.subiu = false; if (gl.isContextLost()) return;
    if (this.tela.width !== fotoA.width || this.tela.height !== fotoA.height) { this.tela.width = fotoA.width; this.tela.height = fotoA.height; }
    gl.viewport(0, 0, this.tela.width, this.tela.height);
    this.prender(0, a, fotoA); this.prender(1, b, fotoB);
    gl.uniform1f(this.onde.t, t); gl.uniform1f(this.onde.tem, this.mapa && b === a + 1 ? 1 : 0); gl.uniform2f(this.onde.lugar, a % COLUNAS, Math.floor(a / COLUNAS));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/** roda no worker (lib/filme-worker.ts) ou, onde não dá, na própria página */
export class Motor {
  private arquivos: (Blob | undefined)[] = [];
  private prontos = new Map<number, ImageBitmap>();
  private decodificando = new Set<number>();
  private destino = 0; // para onde a rolagem aponta
  private pos = 0; // onde a câmera está, indo atrás do destino
  private alvo = 0;
  private naTela = "";
  private espera = 0; // há quanto tempo a câmera está presa num quadro que não chegou
  private falhou = new Set<number>();
  private corte = new AbortController();
  private pintor: Pintor | null = null;
  private cx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null = null; // sem WebGL, só mistura as fotos
  private mapa: ImageBitmap | null = null;

  /** peso: quanto a câmera corre atrás da rolagem. raiz: endereço do site, porque no worker o caminho curto pode não valer. aviso: recebe o quadro que está na tela */
  constructor(private tela: Tela, private filme: Filme, private poupar: boolean, private peso: number, private raiz: string, private aviso: (quadro: number) => void) {
    this.pintor = Pintor.criar(tela);
    if (!this.pintor) this.cx = tela.getContext("2d", { alpha: false }) as typeof this.cx;
    // o aparelho pode tomar a placa de vídeo de volta; quando devolve, monta tudo de novo
    const alvo: EventTarget = tela;
    alvo.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.pintor = null; });
    alvo.addEventListener("webglcontextrestored", () => { this.pintor = Pintor.criar(tela); if (this.mapa) this.pintor?.guardarMapa(this.mapa, this.linhas); this.naTela = ""; this.pintar(); });
    this.seguir();
  }

  private get linhas() { return Math.ceil((this.filme.total - 1) / COLUNAS); }

  // começa a baixar, ou retoma o que faltou depois de parar()
  seguir() {
    this.corte.abort();
    const TOTAL = this.filme.total, { signal } = (this.corte = new AbortController());
    // alguns espalhados, para a rede lenta ter o que mostrar em qualquer ponto; o resto sai pela proximidade da câmera
    const faltam = new Set<number>(), espalhados = [0, TOTAL - 1]; this.falhou.clear();
    for (let i = 0; i < TOTAL; i += this.poupar ? 38 : 25) espalhados.push(i);
    for (const i of this.poupar ? espalhados : Array(TOTAL).keys()) if (!this.arquivos[i]) faltam.add(i);
    const proximo = () => {
      let melhor = espalhados.find((i) => faltam.has(i)), menor = Infinity;
      if (melhor === undefined) for (const i of faltam) { const d = i >= this.pos - 1 ? i - this.pos : (this.pos - i) * 3; if (d < menor) { menor = d; melhor = i; } }
      if (melhor !== undefined) faltam.delete(melhor);
      return melhor;
    };
    const vaga = async () => {
      for (let i; !signal.aborted && (i = proximo()) !== undefined; ) {
        try {
          const r = await fetch(`${this.raiz}/filme/${this.filme.pasta}/${String(i).padStart(3, "0")}.webp`, { signal });
          if (r.ok) { this.arquivos[i] = await r.blob(); this.preparar(); } else this.falhou.add(i);
        } catch { if (!signal.aborted) this.falhou.add(i); /* sem este quadro, o vizinho aparece no lugar */ }
      }
    };
    if (this.pintor && !this.mapa && !this.poupar) void this.buscarMapa(signal);
    for (let i = 0; i < 10; i++) void vaga();
    this.preparar();
  }

  private async buscarMapa(signal: AbortSignal) {
    try {
      const r = await fetch(`${this.raiz}/filme/${this.filme.fluxo}.webp`, { signal }); if (!r.ok) return;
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
    const frente = this.destino < this.pos ? -1 : 1; // decodifica antes o lado para onde a câmera vai
    for (let d = 0; d <= JANELA; d++) for (const i of [this.alvo + d * frente, this.alvo - d * frente]) if (this.arquivos[i]) quer.add(i);
    for (const [i, b] of this.prontos) if (!quer.has(i)) { b.close(); this.prontos.delete(i); }
    for (const i of quer) {
      if (i < 0 || this.prontos.has(i) || this.decodificando.has(i) || this.decodificando.size > 3) continue;
      this.decodificando.add(i);
      createImageBitmap(this.arquivos[i]!).then((b) => {
        this.decodificando.delete(i);
        if (this.corte.signal.aborted) return b.close();
        this.prontos.set(i, b); this.pintar(); this.preparar();
      }, () => { this.decodificando.delete(i); this.arquivos[i] = undefined; this.falhou.add(i); });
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
    this.naTela = chave; this.aviso(parte < 0.5 ? a : b);
  }
  ir(progresso: number) { this.destino = Math.min(1, Math.max(0, progresso)) * (this.filme.total - 1); }
  // chamado a cada quadro da tela. A câmera segue a rolagem com um pouco de peso
  andar(dt: number) {
    const falta = this.destino - this.pos; if (!falta) return this.adiantar(1);
    dt = Math.min(dt, 0.1);
    if (!this.naTela && Math.abs(falta) > 12) this.pos = this.destino; // nada na tela ainda (volta do pedido): começa já no lugar
    else {
      const teto = CORRIDA * dt, passo = falta * (1 - Math.exp(-dt * this.peso));
      const quer = Math.abs(falta) < 0.02 ? this.destino : this.pos + Math.max(-teto, Math.min(teto, passo)), vai = this.poupar ? quer : this.atePronto(quer);
      this.espera = vai === quer ? 0 : this.espera + dt;
      this.pos = this.espera > PACIENCIA ? quer : vai;
    }
    if (this.pintor) this.pintor.subiu = false;
    this.pintar(); this.adiantar(falta < 0 ? -1 : 1);
    const n = Math.round(this.pos); if (n !== this.alvo) { this.alvo = n; this.preparar(); }
  }
  private adiantar(lado: 1 | -1) {
    if (!this.pintor || this.pintor.subiu) return;
    for (let d = 1; d <= 4; d++) { const i = Math.floor(this.pos) + (lado > 0 ? 1 + d : -d), b = this.prontos.get(i); if (b && this.pintor.adiantar(i, b)) return; }
  }
  /** até onde dá para ir sem passar por um quadro que ainda não está pronto */
  private atePronto(quer: number) {
    const tem = (i: number) => this.prontos.has(i) || this.falhou.has(i);
    if (quer > this.pos) { let f = Math.floor(this.pos); while (f < quer && tem(f + 1)) f++; return Math.max(this.pos, Math.min(quer, f)); }
    let c = Math.ceil(this.pos); while (c > quer && tem(c - 1)) c--;
    return Math.min(this.pos, Math.max(quer, c));
  }
  /** o filme inteiro já baixou, então a rede e o processador estão livres */
  get completo() { for (let i = 0; i < this.filme.total; i++) if (!this.arquivos[i] && !this.falhou.has(i) && !this.poupar) return false; return true; }
  get chegou() { return this.pos > this.filme.total - 1.4; }
  // quem pula para o pedido não baixa o resto
  parar() { this.corte.abort(); for (const b of this.prontos.values()) b.close(); this.prontos.clear(); this.naTela = ""; }
}
