// Bancada e forno em 3D. Unidades em centímetros; y=0 é a bancada; a boca do forno fica em z=-95.
import * as THREE from "three";
import gsap from "gsap";
import { saborDe } from "./cardapio.ts";
import { celulaDe, COLUNAS, pecaDe, pecasDoces, pecasSalgadas, receita, VARIANTES, type PecaId } from "./camadas.ts";
import { tamanhoDe, type Lado, type Pizza } from "./pedido.ts";

export const Z_FORNO = -148, PASSO = 52; // PASSO: distância entre duas pizzas na bancada
const MAX = 900, LINHAS = [pecasSalgadas, pecasDoces].map((l) => Math.ceil((l.length * VARIANTES) / COLUNAS));

// Tudo que as linhas do tempo animam. A câmera olha de (cx,cy,cz) para (tx,ty,tz).
export const estadoInicial = () => ({
  cx: 0, cy: 92, cz: 30, tx: 0, ty: 0, tz: 0, abertura: 0.3, livre: 1, desvio: 1, tremor: 0, preto: 0, lente: 35,
  sala: 1.22, fogo: 1, desliza: 0, sopro: 0, foco0: 1, foco1: 1,
  paDe: 0, paZ: 170, porta: -1.95,
});
export type Estado = ReturnType<typeof estadoInicial>;
// Estado de cada pizza. vai: 0 na bancada, 1 no lugar dela dentro do forno.
const massaInicial = () => ({ y: 60, z: 0, vai: 0, dx: 0, abrir: 0, cm: 35, amassa: 0, giro: 0, assar: 0, molho0: 0, molho1: 0, queijo0: 0, queijo1: 0, creme0: 0, creme1: 0 });

const RUIDO = /* glsl */ `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ru(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,t=0.; for(int i=0;i<4;i++){ t+=a*ru(p); p=p*2.03+7.1; a*=.5; } return t/.94; }`;
const LUZ = /* glsl */ `
uniform float uSala,uFogo,uTempo; 
vec3 luz(vec3 p, vec3 n){
  float d=length(p.xz-vec2(0.,4.));
  float dentro=smoothstep(-92.,-100.,p.z);
  float poca=mix(.1,1.,exp(-d*d/5200.))*(1.-.93*dentro);
  float tre=.88+.12*sin(uTempo*9.+sin(uTempo*5.3)*2.)*sin(uTempo*3.1);
  vec3 v=vec3(-20.,13.,-176.)-p; float q=dot(v,v);
  float k=uFogo*tre*(.4+.6*max(dot(n,normalize(v)),0.))*mix(5200./(q+2600.),2300./(q+900.),dentro);
  return vec3(1.,.94,.85)*uSala*poca*(.7+.3*n.y)+vec3(1.,.40,.11)*k*1.5;
}`;
const PROJ = `gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);`;

// campo de altura e máscaras da pizza, usado pela pizza e pelos ingredientes que pousam nela
const PIZZA = /* glsl */ `
uniform sampler2D tCrua,tAssadaH; uniform float uAbrir,uCm,uAssar,uTempo2; uniform vec2 uMolho,uQueijo,uCreme;
${RUIDO}
float metade(vec2 v, vec2 q){ return mix(v.x,v.y,smoothstep(-.004,.004,q.x)); }
float espiral(vec2 q, float u){ // q: -1..1 no disco; sai do centro
  float r=length(q)/.9, N=4., th=fract(atan(q.y,q.x)/6.28318+1.);
  float T=max(0.,floor(r*N-th+.5)+th)+(ru(q*9.)-.5)*.35;
  return smoothstep(0.,.18,u*(N+1.4)-T-.1);
}
float mMolho(vec2 q){ return espiral(q,metade(uMolho,q)); }
float mCreme(vec2 q){ return espiral(q,metade(uCreme,q)); }
float mQueijo(vec2 q){ float n=ru(q*17.+3.)*.55+ru(q*42.)*.45; return smoothstep(0.,.12,metade(uQueijo,q)*1.3-.12-n); }
vec2 uvP(vec2 q){ return vec2(.5+q.x*.451,.5-q.y*.451); }
float mAssada(vec2 q){ return smoothstep(0.,.35,uAssar*1.35-ru(q*5.+9.)*.6-.35*(1.-length(q))*.6); }
float altura(vec2 q){
  vec3 c=texture2D(tCrua,uvP(q)).rgb*2.2; float a=texture2D(tAssadaH,uvP(q)).r*2.2;
  float r=length(q);
  float crua=c.r+c.g*.55*max(mMolho(q),mCreme(q)*1.2)+c.b*.8*mQueijo(q);
  float ferve=sin(uTempo2*5.+ru(q*14.)*30.)*.09*uAssar*(1.-uAssar)*4.*smoothstep(.85,.7,r);
  float h=mix(crua,a*1.12,mAssada(q)*mix(.25,1.,max(metade(uQueijo,q),smoothstep(.8,.9,r))))+ferve;
  float bola=5.6*sqrt(max(0.,1.-r*r*.985));
  return mix(bola,h,smoothstep(.0,1.,uAbrir))*sqrt(max(0.,1.-pow(max(r-.88,0.)/.12,2.)));
}`;

const VERT_SIMPLES = /* glsl */ `varying vec2 vUv; varying vec3 vP,vN;
void main(){ vUv=uv; vP=(modelMatrix*vec4(position,1.)).xyz; vN=normalize(mat3(modelMatrix)*normal); ${PROJ} }`;

// Safari antigo ignora o pedido de virar a imagem; nele, usa o carregador comum
let bitmap: Promise<boolean> | undefined;
const viraBitmap = () => (bitmap ??= (async () => {
  try {
    const c = document.createElement("canvas"); c.width = 1; c.height = 2;
    const x = c.getContext("2d", { willReadFrequently: true })!; x.fillStyle = "#f00"; x.fillRect(0, 0, 1, 1);
    const b = await createImageBitmap(c, { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" });
    x.clearRect(0, 0, 1, 2); x.drawImage(b, 0, 0);
    return x.getImageData(0, 1, 1, 1).data[0] > 200;
  } catch { return false; }
})());

export class Cena {
  s = estadoInicial();
  pronta: Promise<void>;
  private r: THREE.WebGLRenderer;
  private cena = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(35, 1, 1, 700);
  private alvo: THREE.WebGLRenderTarget;
  private pos: THREE.ShaderMaterial;
  private telaCena = new THREE.Scene();
  private telaCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private u = {
    uSala: { value: 0 }, uFogo: { value: 1 }, uTempo: { value: 0 }, uTempo2: { value: 0 }, uDesliza: { value: 0 },
    tCrua: { value: null as THREE.Texture | null }, tAssadaH: { value: null as THREE.Texture | null },
    uSombras: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, 9999, 1, 1)) }, uForca: { value: [0, 0, 0, 0, 0] },
    uSopro: { value: 0 }, uEscala: { value: 1 }, uFoco2: { value: new THREE.Vector2(1, 1) },
  };
  private comum!: { corpo: THREE.BufferGeometry; peca: THREE.BufferGeometry; chuva: THREE.InstancedBufferGeometry; tex: Record<string, THREE.IUniform> };
  massas: Massa[] = [];
  private pa = new THREE.Group();
  private porta = new THREE.Group();
  atual = 0;
  // vivo: o fogo aparece e a cena precisa de quadros o tempo todo. Fora disso só desenha quando algo muda.
  vivo = false;
  private ultimo = "";
  versao = 0;
  private depois: (() => Promise<unknown>)[] = [];
  private forno?: Promise<unknown>;
  private doces?: Promise<unknown>;
  private espera: Promise<unknown>[] = [];
  private escalaPx: number; private escalaCheia: number; private lento = 0; private antes = 0;
  private obs: ResizeObserver;
  quieto = false;

  constructor(private tela: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: "high-performance" });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.r.setClearColor(0x050302, 1);
    this.escalaPx = this.escalaCheia = Math.min(devicePixelRatio, innerWidth < 800 ? 1.6 : 1.75);
    this.alvo = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) });
    this.pos = new THREE.ShaderMaterial({
      uniforms: { t: { value: this.alvo.texture }, d: { value: this.alvo.depthTexture }, uFoco: { value: 60 }, uAb: { value: 0 }, uAsp: { value: 1 }, uPreto: { value: 1 }, uTempo: this.u.uTempo },
      vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader: /* glsl */ `varying vec2 v; uniform sampler2D t,d; uniform float uFoco,uAb,uAsp,uPreto,uTempo;
        float zed(vec2 p){ float z=texture2D(d,p).r*2.-1.; return 2.*1.*700./(701.-z*699.); }
        float coc(vec2 p){ float z=zed(p); return clamp(abs(z-uFoco)/z*uAb*.03,0.,.016); }
        void main(){
          float c=coc(v); vec3 s=texture2D(t,v).rgb; float w=1.;
          for(int i=1;i<30;i++){ float f=float(i); float r=sqrt(f/30.)*.016; float a=f*2.39996;
            vec2 q=v+vec2(cos(a)/uAsp,sin(a))*r; float k=smoothstep(r-.0012,r+.0012,max(coc(q),c*.0+min(c,coc(q)+.004)));
            s+=min(texture2D(t,q).rgb,vec3(4.))*k; w+=k; }
          s/=w;
          vec2 e=(v-.5)*vec2(.9,1.); s*=1.-smoothstep(.3,.85,length(e))*.62;
          s=mix(s,vec3(1.)-exp(-s*1.25),smoothstep(.35,1.,s));
          s=pow(max(s,0.),vec3(1./2.2));
          s+=(fract(sin(dot(v*vec2(911.,653.)+fract(uTempo),vec2(12.9898,78.233)))*43758.5453)-.5)*.028;
          gl_FragColor=vec4(s*(1.-uPreto),1.);
        }`, depthTest: false, depthWrite: false,
    });
    this.telaCena.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.pos));
    this.montar();
    this.pronta = Promise.all(this.espera).then(() => this.aquecer());
    this.obs = new ResizeObserver(() => this.medir());
    this.obs.observe(tela);
    this.medir();
  }

  // adiar: só baixa quando alguém pedir (forno e doces)
  private tex(nome: string, cor = true, repete = false, adiar?: (() => Promise<unknown>)[]) {
    const t = new THREE.Texture();
    const baixar = async () => {
      // ImageBitmap já chega decodificado; com <img>, a decodificação acontece no envio à placa e trava a rolagem
      if (await viraBitmap()) {
        const r = await fetch(`/img/${nome}`);
        if (!r.ok) throw new Error(`Textura não carregou: ${nome}`);
        t.image = await createImageBitmap(await r.blob(), { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" });
        t.flipY = false;
      } else t.image = await new THREE.ImageLoader().loadAsync(`/img/${nome}`);
      t.needsUpdate = true; this.versao++;
    };
    if (adiar) adiar.push(baixar); else this.espera.push(baixar());
    if (cor) t.colorSpace = THREE.SRGBColorSpace;
    if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  }
  carregarForno() { return (this.forno ??= Promise.all(this.depois.map((f) => f())).then(() => this.aquecer())); }
  private pedirDoces: (() => Promise<unknown>)[] = [];
  carregarDoces() { return (this.doces ??= Promise.all(this.pedirDoces.map((f) => f()))); }
  private viva = true;

  private mat(vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform> = {}, op: Partial<THREE.ShaderMaterialParameters> = {}) {
    return new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...this.u, ...uniforms }, ...op });
  }
  private superficie(map: THREE.Texture, rep: [number, number] = [1, 1], extra = "", op: Partial<THREE.ShaderMaterialParameters> = {}) {
    return this.mat(VERT_SIMPLES, `varying vec2 vUv; varying vec3 vP,vN; uniform sampler2D map; uniform vec2 rep; ${LUZ}
      void main(){ vec4 c=texture2D(map,vUv*rep); vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.); vec3 cor=c.rgb; ${extra}
        gl_FragColor=vec4(cor*luz(vP,n),1.); }`, { map: { value: map }, rep: { value: new THREE.Vector2(...rep) } }, op);
  }

  private montar() {
    const { cena } = this;
    // bancada
    const mesa = new THREE.Mesh(new THREE.PlaneGeometry(900, 300), this.mat(VERT_SIMPLES, `varying vec2 vUv; varying vec3 vP,vN; uniform sampler2D map;
      uniform vec4 uSombras[5]; uniform float uForca[5]; uniform float uDesliza; ${RUIDO} ${LUZ}
      void main(){ vec2 m=vP.xz+vec2(uDesliza*${PASSO}.,0.); vec3 c=pow(texture2D(map,m/46.).rgb,vec3(1.5))*.62;
        float r=length(vec2(mod(m.x+${PASSO / 2}.,${PASSO}.)-${PASSO / 2}.,vP.z)), f=fbm(m*.16+3.)*.75+fbm(m*1.7)*.35;
        float po=smoothstep(.6,1.05,f+.34-smoothstep(10.,38.,r)*.5);
        c=mix(c,vec3(.8,.77,.71),po*.72); float s=1.;
        for(int i=0;i<5;i++){ vec4 b=uSombras[i]; s*=1.-uForca[i]*smoothstep(b.z+b.w,b.z-b.w*.7,length(vP.xz-b.xy)); }
        vec3 V=normalize(cameraPosition-vP), R=reflect(-V,vec3(0,1,0));
        float br=pow(max(dot(R,normalize(vec3(-10.,12.,-150.)-vP)),0.),26.)*uFogo*.5*(1.-po);
        gl_FragColor=vec4(c*luz(vP,vec3(0,1,0))*s+vec3(1.,.42,.12)*br*s,1.); }`, { map: { value: this.tex("granito.webp", true, true) } }));
    mesa.rotation.x = -Math.PI / 2; mesa.position.z = 55; cena.add(mesa);

    // fachada, porta e câmara do forno
    const fachada = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), this.superficie(this.tex("fachada.webp", true, false, this.depois), [1, 1], "if(c.a<.9) discard; cor*=.85*smoothstep(101.,50.,abs(vP.x))*smoothstep(121.,70.,vP.y);"));
    fachada.position.set(0, 60, -95); cena.add(fachada);
    const tijolo = this.tex("tijolo.webp", true, true, this.depois);
    const fuligem = `cor*=mix(.35,1.,smoothstep(38.,4.,vP.y))*.9;`;
    const garganta = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 16, 48, 1, true, -Math.PI / 2, Math.PI), this.superficie(tijolo, [1.2, 0.3], fuligem, { side: THREE.DoubleSide }));
    garganta.rotation.x = -Math.PI / 2; garganta.position.z = -103; cena.add(garganta);
    const cupula = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), this.superficie(tijolo, [4, 2.4], `if(length(vP.xy)<30.&&vP.z>-135.) discard; ${fuligem}`, { side: THREE.BackSide }));
    cupula.scale.set(56, 40, 56); cupula.position.set(0, 0, -157); cena.add(cupula);
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(120, 124), this.superficie(tijolo, [1.6, 2.4], "cor=mix(vec3(dot(cor,vec3(.33))),cor,.45)*.8;"));
    piso.rotation.x = -Math.PI / 2; piso.position.set(0, 0.03, -157); cena.add(piso);
    const ferro = this.tex("porta.webp", true, false, this.depois);
    const folha = new THREE.Mesh(new THREE.PlaneGeometry(64, 33), this.superficie(ferro, [1, 1], "if(c.a<.8) discard; cor*=1.15;"));
    folha.position.set(32, 16.5, 0.6);
    const verso = new THREE.Mesh(new THREE.PlaneGeometry(64, 33), this.superficie(ferro, [1, 1], "if(c.a<.8) discard; cor*=.35;", { side: THREE.BackSide }));
    verso.position.set(32, 16.5, -0.6);
    this.porta.add(folha, verso); this.porta.position.set(-32, 0, -93.6); cena.add(this.porta);

    // lenha e fogo
    const madeira = this.tex("madeira.webp", true, true, this.depois);
    for (const [x, y, z, g, t] of [[-24, 3.4, -178, 0.5, 0], [-18, 3.2, -183, 0.2, 0.05], [-22, 9, -180, -0.35, 0.12]] as const) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.6, 34, 14), this.mat(VERT_SIMPLES, `varying vec2 vUv; varying vec3 vP,vN; uniform sampler2D map; ${RUIDO} ${LUZ}
        void main(){ vec3 c=texture2D(map,vUv*vec2(1.,2.)).rgb*.16; float b=smoothstep(.5,.75,fbm(vP.xz*.5+vP.y*.4)+.08*sin(uTempo*2.+vP.x));
          gl_FragColor=vec4(c*luz(vP,normalize(vN))+vec3(1.,.22,.03)*b*2.2,1.); }`, { map: { value: madeira } }));
      l.rotation.set(0, g, Math.PI / 2 + t); l.position.set(x, y, z); cena.add(l);
    }
    const chama = new THREE.PlaneGeometry(1, 1);
    [[-25, 32, 36, -181], [-14, 24, 27, -180], [-31, 26, 30, -176], [-20, 26, 22, -173], [-26, 20, 17, -170]].forEach(([x, l, a, z], i) => {
      const m = new THREE.Mesh(chama, this.mat(`varying vec2 vUv; uniform vec2 dim; void main(){ vUv=uv;
          vec3 c=(modelMatrix*vec4(0.,0.,0.,1.)).xyz; vec3 d=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
          gl_Position=projectionMatrix*viewMatrix*vec4(c+d*position.x*dim.x+vec3(0.,(position.y+.5)*dim.y,0.),1.); }`,
        `varying vec2 vUv; uniform float uTempo,uFogo,sem; ${RUIDO}
        void main(){ vec2 p=vec2((vUv.x-.5)*2.,vUv.y); float t=uTempo*1.5+sem*7.;
          p.x+=(fbm(vec2(p.x*1.3+sem,p.y*1.6-t))-.5)*1.1*p.y; float n=fbm(vec2(p.x*2.6+sem*3.,p.y*2.1-t*1.35));
          float f=(1.-abs(p.x)*(1.15+p.y*1.4))*1.25-p.y*1.1+(n-.5)*1.5*(.35+p.y);
          f=smoothstep(.0,.75,f)*smoothstep(0.,.08,vUv.y)*smoothstep(1.,.75,vUv.y);
          vec3 c=mix(vec3(1.,.12,.01),vec3(1.,.55,.12),f); c=mix(c,vec3(1.,.9,.55),smoothstep(.6,1.,f));
          gl_FragColor=vec4(c*f*1.7*uFogo,f); }`, { dim: { value: new THREE.Vector2(l, a) }, sem: { value: i * 1.37 } },
        { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthWrite: false }));
      m.position.set(x, 1.5, z); m.frustumCulled = false; m.renderOrder = 8; cena.add(m);
    });
    this.particulas(90, `float v=fract(uTempo*(.12+.2*a.w)+a.w*9.); vec3 p=vec3(-22.+a.x*16.+sin(uTempo+a.w*40.)*4.*v,3.+v*34.,-177.+a.z*12.);
      vA=smoothstep(0.,.1,v)*(1.-v); vC=vec3(2.6,.8,.15); float tam=.32;`, true);

    // farinha que sobe quando a massa bate na bancada
    this.particulas(900, `float q=uSopro*(.75+.5*a.w); float e=1.-exp(-q*4.5); vec2 d=normalize(a.xz+.001);
      vec3 p=vec3(d.x*(5.+e*(10.+34.*a.w)),max(.2,e*18.*(.2+abs(a.y))-q*q*11.),d.y*(5.+e*(10.+34.*a.w)));
      vA=step(.001,uSopro)*smoothstep(1.,.6,uSopro)*smoothstep(1.05,.25,q); float g=pow(fract(a.w*17.),9.); vA*=mix(.5,.05,smoothstep(0.,.25,g)); vC=vec3(.95,.9,.82)*uSala*.8; float tam=.14+.25*fract(a.w*31.)+13.*g*e;`, false);

    // pizza: disco polar, do centro para a borda; as geometrias e texturas servem para todas
    this.u.tCrua.value = this.tex("relevo-crua.webp", false);
    this.u.tAssadaH.value = this.tex("relevo-assada.webp", false, false, this.depois);
    const A = 180, N = 96, v: number[] = [], ix: number[] = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= A; j++) {
      const r = Math.pow(i / N, 0.85), t = (j / A) * Math.PI * 2;
      v.push(Math.cos(t) * r, 0, Math.sin(t) * r);
      if (i < N && j < A) { const a = i * (A + 1) + j, b = a + A + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    }
    const disco = new THREE.BufferGeometry();
    disco.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); disco.setIndex(ix);
    // chuva de muçarela
    const c0 = new THREE.CapsuleGeometry(0.15, 1.1, 3, 6), ch = new THREE.InstancedBufferGeometry(), Q = 480, b = new Float32Array(Q * 4);
    ch.index = c0.index; ch.attributes.position = c0.attributes.position; ch.attributes.normal = c0.attributes.normal;
    for (let i = 0; i < Q; i++) { const r = Math.sqrt(Math.random()) * 14, t = Math.random() * 6.28; b.set([Math.cos(t) * r, Math.sin(t) * r, Math.random(), Math.random()], i * 4); }
    ch.setAttribute("a", new THREE.InstancedBufferAttribute(b, 4)); ch.instanceCount = Q;
    const T = (n: string, cor = true, adiar?: (() => Promise<unknown>)[]) => ({ value: this.tex(n, cor, false, adiar) });
    this.comum = { corpo: disco, chuva: ch, peca: new THREE.PlaneGeometry(1, 1, 8, 8).rotateX(-Math.PI / 2), tex: {
      tBola: T("bola.webp"), tMassa: T("massa.webp"), tMolho: T("molho.webp"), tQueijo: T("queijo.webp"), tAssada: T("assada.webp", true, this.depois),
      tCor0: T("atlas-salgado.webp"), tRel0: T("atlas-salgado-relevo.webp", false), tCor1: T("atlas-doce.webp", true, this.pedirDoces), tRel1: T("atlas-doce-relevo.webp", false, this.pedirDoces),
    } };

    // pá de madeira
    const f = new THREE.Shape(); f.absarc(0, 0, 19.5, -Math.PI / 2 + 0.14, Math.PI * 1.5 - 0.14, false); f.lineTo(-2.2, -150); f.lineTo(2.2, -150); f.closePath();
    const pg = new THREE.ExtrudeGeometry(f, { depth: 0.7, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.25, bevelSegments: 3, curveSegments: 72 });
    const pm = new THREE.Mesh(pg, this.superficie(madeira, [1 / 48, 1 / 48], "cor*=.95;"));
    pm.rotation.x = -Math.PI / 2; this.pa.add(pm); cena.add(this.pa);

  }

  novaMassa(id: number) {
    const m = massaInicial(), u = {
      uAbrir: { value: 0 }, uCm: { value: 35 }, uAssar: { value: 0 }, uAmassa: { value: 0 }, uMolho: { value: new THREE.Vector2() }, uQueijo: { value: new THREE.Vector2() },
      uCreme: { value: new THREE.Vector2() }, uCorE: { value: new THREE.Vector3(1, 1, 1) }, uCorD: { value: new THREE.Vector3(1, 1, 1) }, uFoco2: { value: new THREE.Vector2(1, 1) },
    };
    const grupo = new THREE.Group(), { tex } = this.comum;
    const corpo = new THREE.Mesh(this.comum.corpo, this.mat(`varying vec2 q; varying vec3 vP; varying mat3 vM; varying float modelMatrixY; uniform float uAmassa; ${PIZZA}
      void main(){ q=position.xz; float r=length(q), an=atan(q.y,q.x);
        float R=mix(6.3*(1.+uAmassa*.35),16.9*uCm/35.,uAbrir)*(1.+.012*sin(an*3.+1.)+.008*sin(an*7.));
        float y=altura(q)*mix(1.-uAmassa*.45,1.,uAbrir);
        modelMatrixY=modelMatrix[3].y; vM=mat3(modelMatrix); vP=(modelMatrix*vec4(q.x*R,y,q.y*R,1.)).xyz; ${PROJ} }`,
      `varying vec2 q; varying vec3 vP; varying mat3 vM; varying float modelMatrixY; uniform sampler2D tBola,tMassa,tMolho,tQueijo,tAssada; uniform vec3 uCorE,uCorD; uniform vec2 uFoco2; ${PIZZA} ${LUZ}
      void main(){ vec2 u=uvP(q); float mm=mMolho(q), mq=mQueijo(q), ma=mAssada(q), mc=mCreme(q), dentro=smoothstep(.9,.8,length(q));
        vec3 c=texture2D(tMassa,u).rgb; c=mix(texture2D(tBola,vec2(.5+q.x*.36,.5-q.y*.36)).rgb,c,smoothstep(.1,.8,uAbrir))*.92;
        c=mix(c,vec3(.72,.60,.40)*(.62+.5*smoothstep(0.,3.6,vP.y-modelMatrixY)),smoothstep(.72,.93,length(q))*(1.-uAbrir)); vec4 mo=texture2D(tMolho,u); c=mix(c,mo.rgb,smoothstep(.45,.9,mo.a)*mm);
        vec3 cr=mix(uCorE,uCorD,smoothstep(-.004,.004,q.x)); c=mix(c,cr*(.82+.36*ru(q*7.)+.2*(ru(q*26.)-.5)),smoothstep(.45,.9,mo.a)*mc);
        vec4 qu=texture2D(tQueijo,u); c=mix(c,qu.rgb/max(qu.a,.3)*min(1.,qu.a+.0),qu.a*mq);
        c=mix(c,mix(c*vec3(.86,.74,.6),texture2D(tAssada,u).rgb,max(metade(uQueijo,q)*(1.-metade(uCreme,q)),1.-dentro)),ma);
        float e=.012; float h0=altura(q); vec3 n=normalize(vec3(h0-altura(q+vec2(e,0.)),e*9.,h0-altura(q+vec2(0.,e))));
        n=normalize(vM*n); vec3 V=normalize(cameraPosition-vP); if(!gl_FrontFacing){ n=-n; c=texture2D(tMassa,u).rgb*.72; }
        vec3 L=vP.z<-96.?normalize(vec3(-20.,16.,-176.)-vP):normalize(vec3(-.35,.7,-.75));
        float molhado=max(max(mm*(1.-mq*.75),mc)*smoothstep(.5,.9,mo.a),ma*smoothstep(.86,.8,length(q)));
        float sp=pow(max(dot(n,normalize(L+V)),0.),mix(150.,60.,max(ma,mc)))*molhado*mix(.3,.34,ma)*(vP.z<-96.?1.6*uFogo:uSala);
        c*=mix(1.,.55+.45*smoothstep(0.,.9,vP.y-modelMatrixY),smoothstep(.93,.99,length(q))); vec3 lz=luz(vP,n); float forma=mix(1.,.62+.5*max(dot(n,normalize(vec3(-.5,.8,-.2))),0.),.8);
        gl_FragColor=vec4((c*lz*forma+vec3(1.,.86,.66)*sp)*metade(uFoco2,q),1.); }`, { ...u, ...tex }, { side: THREE.DoubleSide }));
    // pedaços de comida, todos em um só desenho. aLugar: x, z, lado em cm, giro. aCel: célula, atlas, queda 0..1, acaso. aMais: metade (-1, 0, 1), entra depois do forno
    const g = this.comum.peca, inst = new THREE.InstancedBufferGeometry();
    // cópias: descartar a geometria de uma pizza apagaria os buffers divididos com as outras
    inst.setIndex(g.index!.clone()); inst.setAttribute("position", g.attributes.position.clone());
    for (const [n, k] of [["aLugar", 4], ["aCel", 4], ["aMais", 2]] as const) inst.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(MAX * k), k).setUsage(THREE.DynamicDrawUsage));
    inst.instanceCount = 0;
    const itens = new THREE.Mesh(inst, this.mat(`attribute vec4 aLugar,aCel; attribute vec2 aMais; varying vec2 vUv,vM2; varying vec3 vP; varying float vq,vA,vx; uniform sampler2D tRel0,tRel1; ${PIZZA}
      void main(){ float p=aCel.z; vq=p; vA=aCel.y; vM2=aMais; vec2 l=vec2(position.x+.5,.5-position.z); float linhas=mix(${LINHAS[0]}.,${LINHAS[1]}.,aCel.y);
        vUv=vec2((mod(aCel.x,${COLUNAS}.)+l.x)/${COLUNAS}.,1.-(floor(aCel.x/${COLUNAS}.+.001)+1.-l.y)/linhas);
        float h=aCel.y<.5?texture2D(tRel0,vUv).r:texture2D(tRel1,vUv).r; vec3 o=vec3(position.x,0.,position.z)*aLugar.z; float g=aLugar.w,f=1.-p;
        o.y+=(h-.12*f)*1.05; o.xz=mat2(cos(g),sin(g),-sin(g),cos(g))*o.xz;
        float a=f*(3.+aCel.w*3.),b=f*(2.+aCel.w*4.); if(aCel.w<0.) a=b=0.; o.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*o.yz; o.xy=mat2(cos(b),sin(b),-sin(b),cos(b))*o.xy;
        vec2 c=aLugar.xy; float R=16.9*uCm/35.; vx=c.x+o.x; vec2 no=(c+o.xz*p)/R; float base=altura(no*min(1.,.97/max(length(no),.001)));
        o+=vec3(c.x,base*step(.5,p)+.1+f*42.,c.y); vP=(modelMatrix*vec4(o,1.)).xyz; ${PROJ} if(p<=0.) gl_Position=vec4(2.,2.,2.,1.); }`,
      `varying vec2 vUv,vM2; varying vec3 vP; varying float vq,vA,vx; uniform sampler2D tCor0,tCor1; uniform float uAssar; uniform vec2 uFoco2; ${LUZ}
      void main(){ if(vM2.x*vx<0.) discard; vec4 c=vA<.5?texture2D(tCor0,vUv):texture2D(tCor1,vUv); float a=mix(smoothstep(.62,.95,c.a),c.a,smoothstep(.93,1.,vq)); if(a<.02) discard;
        vec3 cor=c.rgb/max(c.a,.01)*c.a; cor=mix(cor,cor*vec3(.72,.5,.34),uAssar*.75*(1.-vM2.y));
        gl_FragColor=vec4(cor*luz(vP,vec3(0.,1.,0.))*(vx<0.?uFoco2.x:uFoco2.y),a); }`, { ...u, ...tex },
      { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -30 }));
    const chuva = new THREE.Mesh(this.comum.chuva, this.mat(`attribute vec4 a; varying vec3 vP,vN; uniform vec2 uQueijo; uniform float uCm;
      void main(){ float k=((a.x<0.?uQueijo.x:uQueijo.y)*1.3-a.z)/.3; float v=step(0.,k)*step(k,.999); k=clamp(k,0.,1.);
        vec3 p=position; p.x+=p.y*p.y*.35*(a.w-.5); vec3 n=normal; float r=a.w*6.28+k*7.*(a.w-.3),t=a.z*9.+k*5.;
        mat2 A=mat2(cos(r),sin(r),-sin(r),cos(r)),B=mat2(cos(t),sin(t),-sin(t),cos(t)); p.xy=A*p.xy; n.xy=A*n.xy; p.xz=B*p.xz; n.xz=B*n.xz;
        p=p*v+vec3(a.x*uCm/35.,mix(52.,.8,k*k*.7+k*.3),a.y*uCm/35.*(1.+.5*(1.-k)));
        vP=(modelMatrix*vec4(p,1.)).xyz; vN=n; ${PROJ} }`, `varying vec3 vP,vN; ${LUZ}
      void main(){ vec3 n=normalize(vN); gl_FragColor=vec4(vec3(.93,.84,.58)*luz(vP,vec3(0,1,0))*(.62+.45*max(dot(n,normalize(vec3(-.5,.8,-.1))),0.)),1.); }`, u));
    for (const x of [corpo, itens, chuva]) { x.frustumCulled = false; grupo.add(x); }
    itens.renderOrder = 3;
    this.cena.add(grupo);
    const massa: Massa = { id, e: m, u, grupo, inst, chuva, lados: [{ chave: "", camadas: [] }, { chave: "", camadas: [] }], saindo: [], sujo: true, tamanho: null };
    return massa;
  }

  private particulas(n: number, corpo: string, soma: boolean) {
    const g = new THREE.BufferGeometry(), a = new Float32Array(n * 4);
    for (let i = 0; i < a.length; i++) a[i] = i % 4 === 3 ? Math.random() : Math.random() * 2 - 1;
    g.setAttribute("a", new THREE.BufferAttribute(a, 4)); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.Points(g, this.mat(`attribute vec4 a; varying float vA; varying vec3 vC; uniform float uTempo,uSopro,uSala,uEscala;
      void main(){ ${corpo} vec4 ve=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*ve; gl_PointSize=clamp(tam*uEscala/-ve.z,1.,420.); }`,
      `varying float vA; varying vec3 vC; uniform float uFogo; void main(){ float d=length(gl_PointCoord-.5); float a=vA*smoothstep(.5,.05,d); gl_FragColor=vec4(vC*a${soma ? "*uFogo" : ""},a); }`, {},
      { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: soma ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor }));
    m.frustumCulled = false; m.renderOrder = 9; this.cena.add(m);
  }

  // Deixa a bancada igual ao pedido: cria, tira e muda só o que é diferente.
  mostrar(pizzas: Pizza[], atual: number, mudo = false) {
    mudo ||= this.quieto;
    const dur = (d: number) => (mudo ? 0 : d);
    const antes = this.massas, novas: Massa[] = [];
    for (const p of pizzas) {
      let m = antes.find((x) => x.id === p.id);
      if (!m) {
        m = this.novaMassa(p.id);
        const u = m;
        if (mudo) u.e.y = 0;
        else {
          gsap.timeline().to(u.e, { y: 0, duration: 0.42, ease: "power2.in", delay: antes.length ? 0.45 : 0.15 })
            .to(u.e, { amassa: 1, duration: 0.07, ease: "power2.out" }).to(u.e, { amassa: 0, duration: 0.45, ease: "back.out(3)" })
            .fromTo(this.s, { sopro: 0 }, { sopro: 1, duration: 1.3, ease: "none" }, "<-0.07").set(this.s, { sopro: 0 });
        }
      }
      novas.push(m);
      if (m.tamanho !== p.tamanho) {
        const primeira = !m.tamanho; m.tamanho = p.tamanho;
        if (p.tamanho) {
          const { cm } = tamanhoDe(p.tamanho);
          if (primeira) { m.e.cm = cm; gsap.to(m.e, { abrir: 1, duration: dur(0.75), ease: "power2.inOut", overwrite: "auto" }); gsap.fromTo(m.e, { giro: 0 }, { giro: mudo ? 0 : Math.PI * 2, duration: dur(0.95), ease: "power2.out" }); }
          else gsap.to(m.e, { cm, duration: dur(0.6), ease: "back.out(1.5)", overwrite: "auto" });
          m.lados.forEach((l) => (l.chave = "")); // outro tamanho, outra conta de pedaços
        }
      }
      for (const lado of [0, 1] as const) this.montarLado(m, p, lado, mudo);
    }
    for (const m of antes) if (!novas.includes(m)) {
      if (mudo) this.jogarFora(m);
      else gsap.to(m.e, { y: 70, duration: 0.35, ease: "power2.in", overwrite: true, onComplete: () => this.jogarFora(m) });
    }
    this.massas = novas; this.atual = atual; this.versao++;
  }

  private montarLado(m: Massa, p: Pizza, lado: Lado, mudo: boolean) {
    const id = p.sabores[p.meio ? lado : 0], L = m.lados[lado], s = id && p.tamanho ? saborDe(id) : null, chave = `${s?.id}|${p.meio}|${p.tamanho}`;
    if (L.chave === chave) return;
    L.chave = chave;
    if (s && s.camadas.some((c) => c !== "molho" && c !== "mucarela" && pecasDoces.some((x) => x.id === c))) void this.carregarDoces();
    const r = s ? receita(s.camadas) : { molho: false, queijo: false, creme: undefined, pecas: [] as PecaId[] }, cm = p.tamanho ? tamanhoDe(p.tamanho).cm : 35;
    // base; o que já está na massa e continua na receita não se mexe
    const vai = (k: "molho" | "queijo" | "creme", tem: boolean, atraso: number, d: number) => {
      const c = `${k}${lado}` as const, alvo = tem ? 1 : 0;
      if (m.e[c] !== alvo || gsap.isTweening(m.e)) gsap.to(m.e, { [c]: alvo, duration: mudo ? 0 : tem ? d * (1 - m.e[c]) : 0.35, delay: mudo || !tem || m.e[c] > 0 ? 0 : atraso, ease: "none", overwrite: "auto" });
    };
    const semMolho = !r.molho || m.e[`molho${lado}`] > 0, semQueijo = !r.queijo || m.e[`queijo${lado}`] > 0;
    if (r.creme) m.u[lado ? "uCorD" : "uCorE"].value.set(...r.creme);
    vai("molho", r.molho, 0, 0.5); vai("creme", !!r.creme, 0, 0.55); vai("queijo", r.queijo, semMolho ? 0 : 0.3, 0.6);
    const comeco = mudo ? 0 : (semMolho && !r.creme ? 0 : 0.3) + (semQueijo ? 0 : 0.35);

    const marca = () => { m.sujo = true; this.versao++; }, velhas = L.camadas;
    const sair = (c: Camada, ps: Pedaco[]) => {
      gsap.killTweensOf(ps);
      if (mudo || !ps.length) return;
      const x = { ...c, pedacos: ps }; m.saindo.push(x);
      gsap.to(ps, { p: 0, duration: 0.35, ease: "power2.in", stagger: { amount: 0.12 }, onUpdate: marca, onComplete: () => { m.saindo = m.saindo.filter((y) => y !== x); marca(); } });
    };
    const parte = p.meio ? ((lado * 2 - 1) as -1 | 1) : 0;
    // pizza inteira: os pedaços ficam todos na lista do lado 0
    const quero = p.meio || lado === 0 ? r.pecas : [];
    const passo = Math.min(0.2, 0.75 / Math.max(1, quero.length));
    L.camadas = quero.map((peca, i) => {
      const nova: Camada = { peca, parte, depois: !!s?.depois?.includes(peca), pedacos: espalhar(peca, cm, parte, m.id, i) }, velha = velhas.find((x) => x.peca === peca);
      const mapa = new Map(velha?.pedacos.map((x) => [`${x.v}|${x.x}|${x.y}`, x])), fica = new Set<Pedaco>();
      nova.pedacos = nova.pedacos.map((x) => { const y = mapa.get(`${x.v}|${x.x}|${x.y}`); if (y) fica.add(y); return y ?? x; });
      if (velha) sair(velha, velha.pedacos.filter((x) => !fica.has(x)));
      const cai = nova.pedacos.filter((x) => x.p < 1);
      if (mudo) cai.forEach((x) => (x.p = 1));
      else if (cai.length) gsap.to(cai, { p: 1, duration: 0.5, delay: comeco + i * passo, ease: "power1.in", overwrite: true, stagger: { amount: 0.28 }, onUpdate: marca });
      return nova;
    });
    for (const c of velhas) if (!quero.includes(c.peca)) sair(c, c.pedacos);
    marca();
  }

  private jogarFora(m: Massa) {
    gsap.killTweensOf(m.e); this.cena.remove(m.grupo); m.inst.dispose();
    m.grupo.traverse((o) => ((o as THREE.Mesh).material as THREE.Material | undefined)?.dispose());
    this.versao++;
  }

  private gravar(m: Massa) {
    const [l, k, q] = ["aLugar", "aCel", "aMais"].map((n) => m.inst.attributes[n] as THREE.InstancedBufferAttribute);
    let n = 0;
    for (const c of [...m.saindo, ...m.lados[0].camadas, ...m.lados[1].camadas]) {
      const { lado, jeito } = pecaDe(c.peca), { atlas, indice } = celulaDe(c.peca);
      for (const p of c.pedacos) {
        if (p.p <= 0 || n >= MAX) continue;
        l.setXYZW(n, p.x, p.y, lado, p.giro); k.setXYZW(n, indice + p.v, atlas, p.p, jeito === "solto" ? Math.abs(p.giro * 7.3) % 1 : -1); q.setXY(n, c.parte, c.depois ? 1 : 0); n++;
      }
    }
    m.inst.instanceCount = n; l.needsUpdate = k.needsUpdate = q.needsUpdate = true; m.sujo = false;
  }

  // qual pizza está debaixo do dedo
  tocada(x: number, y: number) {
    const r = this.tela.getBoundingClientRect(), raio = new THREE.Raycaster(), alvo = new THREE.Vector3();
    raio.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2), this.cam);
    if (!raio.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), alvo)) return -1;
    return this.massas.findIndex((m) => m.grupo.visible && Math.hypot(alvo.x - m.grupo.position.x, alvo.z - m.grupo.position.z) < 24);
  }

  private medir() {
    const w = this.tela.clientWidth, h = this.tela.clientHeight;
    if (!w || !h) return;
    // o canvas fica no tamanho cheio e só o desenho interno encolhe: no WebKit, redimensionar o canvas no meio da cena deixava a tela preta
    const cheio = this.escalaCheia, L = Math.round(w * cheio), A = Math.round(h * cheio);
    if (this.tela.width !== L || this.tela.height !== A) { this.r.setPixelRatio(1); this.r.setSize(L, A, false); }
    const W = Math.round(w * this.escalaPx), H = Math.round(h * this.escalaPx);
    this.alvo.setSize(W, H); this.cam.aspect = w / h;
    this.pos.uniforms.uAsp.value = w / h; this.u.uEscala.value = H * 1.6;
  }

  desenhar(tempo: number) {
    const { s, u, cam } = this;
    // nada mudou desde o último quadro: não gasta bateria
    const agora = this.vivo && !this.quieto ? "" : `${this.versao}|${Object.values(s)}|${this.massas.map((m) => Object.values(m.e)).join("|")}|${this.tela.width}x${this.alvo.width}x${this.alvo.height}`;
    if (agora && agora === this.ultimo) { this.antes = 0; return; }
    this.ultimo = agora;
    // reduz a resolução se o aparelho não acompanhar
    const dt = this.antes ? tempo - this.antes : 0; this.antes = tempo;
    if (dt > 0 && dt < 0.2) {
      this.lento = this.lento * 0.95 + (dt > 0.026 ? 0.05 : 0);
      if (this.lento > 0.7 && this.escalaPx > 0.9) { this.escalaPx = Math.max(0.85, this.escalaPx * 0.8); this.lento = 0; this.medir(); }
    }
    u.uTempo.value = u.uTempo2.value = this.quieto || !this.vivo ? 1 : tempo % 1000;
    u.uSala.value = s.sala; u.uFogo.value = s.fogo; u.uDesliza.value = s.desliza; u.uSopro.value = s.sopro;
    const sombras: [number, number][] = [];
    this.massas.forEach((m, i) => {
      const { e, u: v } = m, x = (i - s.desliza) * PASSO * (1 - e.vai) + e.dx * e.vai, pronta = e.abrir > 0.5;
      m.grupo.position.set(x, e.y + 0.02, e.z); m.grupo.rotation.y = e.giro;
      m.grupo.visible = Math.abs(x) < 190 && (e.y < 59 || pronta);
      v.uAbrir.value = e.abrir; v.uCm.value = e.cm; v.uAssar.value = e.assar; v.uAmassa.value = e.amassa;
      v.uMolho.value.set(e.molho0, e.molho1); v.uQueijo.value.set(e.queijo0, e.queijo1); v.uCreme.value.set(e.creme0, e.creme1);
      v.uFoco2.value.set(i === this.atual ? s.foco0 : 1, i === this.atual ? s.foco1 : 1);
      const cai = (q: number) => q > 0.001 && q < 0.999; m.chuva.visible = cai(e.queijo0) || cai(e.queijo1);
      if (m.sujo) this.gravar(m);
      sombras.push([Math.abs(x), i]);
    });
    sombras.sort((a, b) => a[0] - b[0]);
    for (let j = 0; j < 5; j++) {
      const m = sombras[j] && this.massas[sombras[j][1]], b = u.uSombras.value[j];
      if (!m) { u.uForca.value[j] = 0; continue; }
      const { e } = m, alto = Math.max(0, e.y), raio = 6.3 + (16.9 * (e.cm / 35) - 6.3) * e.abrir;
      b.set(m.grupo.position.x + 1 + alto * 0.35, e.z + 1 + alto * 0.35, raio, 1.6 + alto * 0.5); u.uForca.value[j] = 0.72 / (1 + alto * 0.035);
    }
    const daPa = this.massas[Math.round(s.paDe)];
    this.pa.position.set(daPa?.grupo.position.x ?? 0, (daPa?.e.y ?? 0) > 0.4 ? daPa!.e.y - 1 : 0.3, s.paZ); this.pa.visible = s.paZ < 169;
    this.pa.scale.setScalar(1.18);
    this.porta.rotation.y = s.porta;

    // com a tela em pé a câmera recua: a pizza cabe na largura e na faixa acima do papel
    const k = 1 + Math.max((1.02 / cam.aspect - 1) * 0.86, cam.aspect < 1 ? 1 : 0) * s.livre;
    const tr = (f: number) => Math.sin(tempo * f) * s.tremor;
    cam.position.set(s.tx + (s.cx - s.tx) * k + tr(61), Math.max(2, s.ty + (s.cy - s.ty) * k + tr(47)), s.tz + (s.cz - s.tz) * k);
    cam.lookAt(s.tx, s.ty, s.tz);
    if (cam.fov !== s.lente) cam.fov = s.lente; // setViewOffset, logo abaixo, atualiza a projeção
    const w = this.tela.clientWidth, h = this.tela.clientHeight, estreita = w < h;
    cam.setViewOffset(w, h, estreita ? 0 : w * (h < 520 ? 0.25 : 0.19) * s.desvio, estreita ? h * 0.285 * s.desvio : 0, w, h);
    this.pos.uniforms.uFoco.value = cam.position.distanceTo(new THREE.Vector3(s.tx, s.ty, s.tz));
    this.pos.uniforms.uAb.value = s.abertura; this.pos.uniforms.uPreto.value = s.preto;
    this.r.setRenderTarget(this.alvo); this.r.render(this.cena, cam);
    this.r.setRenderTarget(null); this.r.render(this.telaCena, this.telaCam);
  }

  // desenha tudo uma vez atrás da tela preta: texturas e shaders já ficam na placa e a rolagem não trava
  // uma textura por quadro e shaders compilados em paralelo, para não segurar a tela
  private async aquecer() {
    if (!this.viva) return;
    const cobaia = this.massas.length ? null : this.novaMassa(-1);
    const texturas = new Set<THREE.Texture>();
    this.cena.traverse((o) => { for (const x of Object.values(((o as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms ?? {})) if (x.value instanceof THREE.Texture && x.value.image) texturas.add(x.value); });
    for (const t of texturas) { if (!this.viva) return; this.r.initTexture(t); await new Promise((ok) => setTimeout(ok, 16)); }
    if (!this.viva) return;
    await this.r.compileAsync(this.cena, this.cam);
    if (!this.viva) return;
    const estado: [THREE.Object3D, boolean, boolean][] = [];
    this.cena.traverse((o) => {
      estado.push([o, o.visible, o.frustumCulled]);
      o.visible = true; o.frustumCulled = false;
    });
    this.r.setRenderTarget(this.alvo); this.r.render(this.cena, this.cam); this.r.setRenderTarget(null);
    for (const [o, v, k] of estado) { o.visible = v; o.frustumCulled = k; }
    if (cobaia) this.jogarFora(cobaia);
    this.versao++;
  }

  destruir() {
    this.viva = false; this.obs.disconnect(); this.massas.forEach((m) => { gsap.killTweensOf(m.e); m.lados.forEach((l) => l.camadas.forEach((c) => gsap.killTweensOf(c.pedacos))); });
    for (const c of [this.cena, this.telaCena]) c.traverse((o) => {
      const m = o as THREE.Mesh; m.geometry?.dispose();
      const mt = m.material as THREE.ShaderMaterial | undefined;
      if (mt) { Object.values(mt.uniforms).forEach((x) => x.value instanceof THREE.Texture && x.value.dispose()); mt.dispose(); }
    });
    this.alvo.dispose(); this.r.dispose();
  }
}

type Pedaco = { v: number; x: number; y: number; giro: number; p: number };
type Camada = { peca: PecaId; parte: -1 | 0 | 1; depois: boolean; pedacos: Pedaco[] };
type Massa = {
  id: number; e: ReturnType<typeof massaInicial>; u: { [k: string]: THREE.IUniform }; grupo: THREE.Group; inst: THREE.InstancedBufferGeometry; chuva: THREE.Mesh;
  lados: [{ chave: string; camadas: Camada[] }, { chave: string; camadas: Camada[] }]; saindo: Camada[]; sujo: boolean; tamanho: Pizza["tamanho"];
};
function sorteio(semente: number) {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// As posições não dependem da metade: dividir a pizza só tira ou põe pedaços.
export function espalhar(peca: PecaId, cm: number, parte: -1 | 0 | 1, semente: number, ordem = 0): Pedaco[] {
  const { atlas, indice } = celulaDe(peca), { lado, qtd, jeito } = pecaDe(peca), R = sorteio(semente * 97 + (atlas * 200 + indice) * 31 + 1);
  const f = cm / 35, r: Pedaco[] = [], serve = (x: number, folga: number) => !parte || x * parte > folga;
  if (jeito === "tira") {
    // linhas paralelas; a segunda receita em tiras cruza a primeira
    const raio = f * 14, ang = 0.45 + (ordem % 2 ? 1.2 : 0), c = Math.cos(ang), s = Math.sin(ang), entre = 4.1;
    for (let y = -Math.floor(raio / entre) * entre; y <= raio; y += entre) {
      const meia = Math.sqrt(Math.max(0, raio * raio - y * y)) - 1.2, n = Math.round((meia * 2) / 6.2);
      if (n < 1) continue;
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * 6.2, w = y + (R() - 0.5) * 0.25, pd = { v: Math.floor(R() * VARIANTES), x: u * c - w * s, y: u * s + w * c, giro: ang, p: 0 };
        if (serve(pd.x, -Math.abs(c) * 3.6)) r.push(pd);
      }
    }
    return r;
  }
  const n = Math.round(qtd * f * f), raio = f * 14.4 - lado * 0.26, inicio = R() * 6.28;
  for (let i = 0; i < n; i++) {
    const dist = Math.min(1, Math.sqrt((i + 0.35 + R() * 0.5) / n)) * raio, ang = inicio + i * 2.39996 + (R() - 0.5) * 0.5;
    const pd = { v: Math.floor(R() * VARIANTES), x: Math.cos(ang) * dist, y: Math.sin(ang) * dist, giro: jeito === "po" ? R() * 6.28 : (R() - 0.5) * 0.9, p: 0 };
    if (serve(pd.x, jeito === "po" ? 0 : lado * 0.3)) r.push(pd);
  }
  return r;
}
