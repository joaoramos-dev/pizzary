"use client";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import Clipe from "./Clipe";
import Dados from "./Dados";
import Papel from "./Papel";
import Rua from "./Rua";
import type { Cena } from "@/lib/cena";
import { economizar, filmeDe, Quadros } from "@/lib/quadros";
import { saborDe, WHATSAPP } from "@/lib/cardapio";
import { dadosVazios, descricao, lerPizzas, linkWhatsApp, mensagem, mudarDivisao, nova, porSabor, pronta, tamanhoDe,
  type Dados as DadosPedido, type Lado, type Pizza } from "@/lib/pedido";

// filme: a rolagem leva da calçada à impressora; dali, as mãos levam o papel até a bancada em tempo real. pedido: o papel e a bancada. indo/voltando: o forno anda sozinho. dados e enviado: o formulário.
type Fase = "filme" | "pedido" | "indo" | "dados" | "enviado" | "voltando";
const TELAS = 6, Z_FORNO = -148, GUARDADO = "pizzary-pedido";
const BANCADA = { cx: 0, cy: 92, cz: 30, tx: 0, ty: 0, tz: 0, desvio: 1, abertura: 0.3, livre: 1, lente: 35, sala: 1.22, fogo: 1, paZ: 170, porta: -1.95, preto: 0, tremor: 0 };
// lugar de cada pizza no forno; da quarta em diante ficam atrás das outras
const LUGARES = [[16, -172], [-6, -138], [24, -132], [-24, -160]] as const;

/** A loja aberta. ocupado: quem já começou não é tirado do pedido quando a loja fecha. direto: veio do cardápio, já com a loja aberta, e pula o filme */
export default function Loja({ ocupado, direto = false }: { ocupado: RefObject<boolean>; direto?: boolean }) {
  const [fase, setFase] = useState<Fase>("filme");
  const [pizzas, setPizzas] = useState<Pizza[]>([nova(1)]);
  const [atual, setAtual] = useState(0);
  const [lado, setLado] = useState<Lado>(0);
  const [dados, setDados] = useState<DadosPedido>(dadosVazios);
  const [aviso, setAviso] = useState("");
  const [temCena, setTemCena] = useState(false), [semCena, setSemCena] = useState(false), [lido, setLido] = useState(false);
  // rolou: o papel do site cresce de onde o papel do filme ficou. entregando: a caixa no balcão. parado: sem vídeo
  const [rolou, setRolou] = useState(false), [entregando, setEntregando] = useState(false), [parado, setParado] = useState(false);
  // maos: null antes de baixar o vídeo; false pronto para tocar; true tocando
  const [maos, setMaos] = useState<boolean | null>(null), maosRef = useRef(maos);
  maosRef.current = maos;
  const raiz = useRef<HTMLElement>(null), telaFilme = useRef<HTMLCanvasElement>(null), tela = useRef<HTMLCanvasElement>(null);
  const cena = useRef<Cena | null>(null), pedindoCena = useRef<Promise<void> | null>(null), quadros = useRef<Quadros | null>(null), lenis = useRef<Lenis | null>(null);
  const forno = useRef<gsap.core.Timeline | null>(null), assar = useRef<gsap.core.Timeline | null>(null);
  const faseRef = useRef<Fase>("filme"), reduz = useRef(false), visita = useRef(0), montado = useRef(true);
  const pizzasRef = useRef(pizzas), atualRef = useRef(atual);
  pizzasRef.current = pizzas; atualRef.current = atual;
  const pizza = pizzas[atual] ?? pizzas[0];

  const mudarFase = useCallback((f: Fase) => { faseRef.current = f; setFase(f); }, []);
  const empurrar = (f: Fase) => history.pushState({ fase: f, visita: visita.current }, "");

  // a bancada só é baixada quando o cliente chega perto do balcão ou pede para pular
  const chamarCena = useCallback(() => (pedindoCena.current ??= (async () => {
    // ler o código e ligar a placa de vídeo custam um instante de processador: espera a rolagem parar ou o vídeo das mãos, que não trava com isso
    do await new Promise((ok) => setTimeout(ok, 60)); while (montado.current && faseRef.current === "filme" && !maosRef.current && Math.abs(lenis.current?.velocity ?? 0) > 0.05);
    if (!montado.current) return;
    const { Cena } = await import("@/lib/cena");
    if (!montado.current || !tela.current) return;
    const c = new Cena(tela.current);
    c.quieto = reduz.current; cena.current = c;
    try { await c.pronta; } catch (e) { c.destruir(); cena.current = null; throw e; }
    if (!montado.current) return;
    c.mostrar(pizzasRef.current, atualRef.current, faseRef.current !== "filme" ? false : pizzasRef.current.some((p) => p.tamanho));
    Object.assign(c.s, { desliza: atualRef.current });
    setTemCena(true);
  })().catch((e) => { console.warn("Sem a bancada em 3D; o papel segue funcionando", e); setSemCena(true); })), []);

  const entrar = useCallback((empurra = true, rolando = false) => {
    if (faseRef.current !== "filme") return;
    setRolou(rolando);
    if (empurra) empurrar("pedido");
    void chamarCena(); quadros.current?.parar(); mudarFase("pedido");
  }, [chamarCena, mudarFase]);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    montado.current = true; visita.current = Date.now();
    history.scrollRestoration = "manual"; scrollTo(0, 0);
    reduz.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      const g = JSON.parse(sessionStorage.getItem(GUARDADO) ?? "null"), ps = lerPizzas(g?.pizzas);
      if (ps.length) { setPizzas(ps); setAtual(Math.min(Math.max(0, g.atual | 0), ps.length - 1)); }
      if (g?.dados) setDados({ ...dadosVazios, ...g.dados });
    } catch { /* pedido guardado ilegível: começa um novo */ }
    setLido(true);

    const quadro = (t: number) => { if (faseRef.current !== "filme") cena.current?.desenhar(t); };
    gsap.ticker.add(quadro); gsap.ticker.lagSmoothing(0);
    let raf: ((t: number) => void) | null = null, tira: ScrollTrigger | null = null;
    const olhar = () => assar.current?.paused(document.hidden);
    document.addEventListener("visibilitychange", olhar);
    if (reduz.current) setParado(true);
    else {
      const poupar = economizar(); setParado(poupar);
      const q = new Quadros(telaFilme.current!, filmeDe("aberta", matchMedia("(max-aspect-ratio: 4/5)").matches ? "retrato" : "paisagem"), poupar);
      quadros.current = q;
      const l = new Lenis({ autoRaf: false, lerp: 0.085, wheelMultiplier: 0.9 });
      l.on("scroll", ScrollTrigger.update);
      let antes = 0, parada = 0;
      raf = (t) => {
        l.raf(t * 1000); if (faseRef.current !== "filme") return;
        // a bancada em 3D trava a tela por um instante ao carregar: espera o filme baixar e a rolagem parar, ou a câmera chegar ao fim
        parada = Math.abs(l.velocity) < 0.05 ? parada + Math.min(t - antes, 0.1) : 0;
        if (!pedindoCena.current && (q.chegou || (parada > 0.6 && q.completo))) void chamarCena();
        q.andar(t - antes); antes = t;
        // no fim da rolagem, a mão entra em cena; quem rola de volta desiste dela
        if (q.chegou && l.progress > 0.96) { if (!maosRef.current) { if (poupar) entrar(true); else { maosRef.current = true; setMaos(true); } } }
        else if (maosRef.current && l.progress < 0.93) { maosRef.current = false; setMaos(false); }
      };
      gsap.ticker.add(raf); lenis.current = l;
      tira = ScrollTrigger.create({ trigger: raiz.current, start: "top top", end: "bottom bottom", onUpdate: ({ progress }) => {
        if (faseRef.current !== "filme") return;
        q.ir(progress / 0.97); raiz.current?.style.setProperty("--andou", String(Math.min(1, progress * 9)));
        if (progress > 0.2 && maosRef.current === null && !poupar) { maosRef.current = false; setMaos(false); }
      } });
    }
    const volta = (e: PopStateEvent) => irPara.current(e.state?.visita === visita.current ? e.state.fase : "filme");
    addEventListener("popstate", volta);
    return () => {
      montado.current = false; removeEventListener("popstate", volta); document.removeEventListener("visibilitychange", olhar); tira?.kill();
      forno.current?.kill(); assar.current?.kill(); forno.current = assar.current = null;
      gsap.ticker.remove(quadro); if (raf) gsap.ticker.remove(raf);
      lenis.current?.destroy(); lenis.current = null; quadros.current?.largar(); quadros.current = null;
      cena.current?.destruir(); cena.current = null; pedindoCena.current = null;
    };
  }, [chamarCena, entrar]);
  useEffect(() => { if (!direto) return; const t = setTimeout(() => entrar(), 0); return () => clearTimeout(t); }, [direto, entrar]);
  useEffect(() => {
    const ver = () => { ocupado.current = faseRef.current !== "filme" || scrollY > innerHeight * 0.3 || pizzasRef.current.some((p) => p.tamanho); };
    ver(); addEventListener("scroll", ver, { passive: true }); return () => removeEventListener("scroll", ver);
  }, [fase, pizzas, ocupado]);

  useEffect(() => { if (lido) try { sessionStorage.setItem(GUARDADO, JSON.stringify({ pizzas, atual, dados })); } catch { /* navegação privada sem espaço */ } }, [pizzas, atual, dados, lido]);

  // bancada igual ao papel
  const quantas = useRef(1);
  useEffect(() => {
    const c = cena.current; if (!c || !temCena) return;
    c.mostrar(pizzas, atual);
    const d = reduz.current ? 0 : 0.8;
    if (faseRef.current === "pedido") {
      gsap.to(c.s, { desliza: atual, duration: d, ease: "power2.inOut", overwrite: "auto" });
      // pizza nova: a câmera recua, mostra todas e volta
      if (pizzas.length > quantas.current && d) gsap.timeline().to(c.s, { cy: 150, cz: 50, duration: 0.5, ease: "power2.out" }).to(c.s, { cy: BANCADA.cy, cz: BANCADA.cz, duration: 0.8, ease: "power2.inOut" }, "+=0.15");
    }
    quantas.current = pizzas.length;
    if (pizzas.some((p) => p.sabores[0])) c.carregarForno().catch((e) => console.error(e));
  }, [pizzas, atual, temCena]);

  // a metade que falta fica iluminada
  const falta = pizza.meio && !pizza.sabores[lado];
  useEffect(() => {
    const s = cena.current?.s; if (!s) return;
    gsap.to(s, { foco0: falta && lado === 1 ? 0.5 : 1, foco1: falta && lado === 0 ? 0.5 : 1, duration: reduz.current ? 0 : 0.35 });
  }, [falta, lado, temCena]);

  useEffect(() => {
    const preso = fase !== "filme";
    document.documentElement.classList.toggle("preso", preso);
    if (preso) lenis.current?.stop(); else lenis.current?.start();
  }, [fase]);

  const mudar = (p: Pizza) => setPizzas((ps) => ps.map((x) => (x.id === p.id ? p : x)));
  const proximoId = () => Math.max(0, ...pizzas.map((x) => x.id)) + 1;
  const selecionar = (i: number) => { setAtual(i); const p = pizzas[i]; setLado(p?.meio && p.sabores[0] && !p.sabores[1] ? 1 : 0); };
  const tamanho = (t: NonNullable<Pizza["tamanho"]>) => { mudar({ ...pizza, tamanho: t }); setAviso(`Pizza ${tamanhoDe(t).nome}, ${tamanhoDe(t).cm} centímetros`); };
  const dividir = (meio: boolean) => { mudar(mudarDivisao(pizza, meio)); setLado(meio && pizza.sabores[0] ? 1 : 0); setAviso(meio ? "Pizza meio a meio" : "Pizza de um sabor"); };
  const sabor = (id: string) => {
    const p = porSabor(pizza, lado, id); mudar(p);
    const outra = p.meio && !p.sabores[lado ? 0 : 1];
    setAviso(`${saborDe(id).nome}${p.meio ? ` na metade ${lado ? "direita" : "esquerda"}` : ""}.${outra ? ` Agora escolha a metade ${lado ? "esquerda" : "direita"}.` : ""}`);
    if (outra) setLado(lado ? 0 : 1);
  };
  const outra = () => { setPizzas([...pizzas, nova(proximoId())]); setAtual(pizzas.length); setLado(0); setAviso(`Pizza ${pizzas.length + 1}. Escolha o tamanho.`); };
  const repetir = (i: number) => { setPizzas([...pizzas, { ...pizzas[i], id: proximoId() }]); setAtual(pizzas.length); setLado(0); setAviso("Pizza repetida"); };
  const remover = (i: number) => { const ps = pizzas.filter((_, j) => j !== i); setPizzas(ps); setAtual(Math.min(i, ps.length - 1)); setLado(0); setAviso(`Pizza ${i + 1} fora do pedido`); };

  // as pizzas entram no forno, uma atrás da outra, e a porta fecha
  const fechar = async (empurra = true) => {
    if (faseRef.current !== "pedido" || !pizzasRef.current.every(pronta)) return;
    if (empurra) empurrar("dados");
    const c = cena.current;
    if (!c || !temCena) return mudarFase("dados");
    mudarFase("indo");
    // o forno costuma já estar baixado; em rede lenta, espera pouco e segue sem ele
    const chegou = await Promise.race([c.carregarForno().then(() => true, () => false), new Promise<boolean>((ok) => setTimeout(() => ok(false), 2500))]);
    if ((faseRef.current as Fase) !== "indo" || !montado.current) return;
    if (!chegou) return mudarFase("dados");
    const { s } = c, n = c.massas.length;
    gsap.killTweensOf(s); Object.assign(s, { sopro: 0 }); c.vivo = true;
    c.massas.forEach((m, i) => gsap.set(m.e, { dx: n === 1 ? 0 : LUGARES[Math.min(i, 3)][0] }));
    const t = gsap.timeline({ onComplete: () => mudarFase("dados") });
    t.to(s, { cx: 34, cy: 30, cz: 74, tx: 0, ty: 3, tz: -8, desvio: 0, abertura: 1, foco0: 1, foco1: 1, desliza: 0, duration: 1.2, ease: "power2.inOut" }, 0)
      .to(s, { cx: 13, cy: 22, cz: -14, tx: 0, ty: 7, tz: -120, sala: 0.95, duration: 2.1, ease: "power2.inOut" }, 1.35);
    // a primeira pizza com calma, as outras dividem 2,1 s: com qualquer quantidade, a cena cabe em 7 s
    const resto = Math.min(0.8, 1.68 / Math.max(1, n - 1));
    let em = 0.45;
    c.massas.forEach((m, i) => {
      const d = i ? resto * 1.25 : 2.4, z = n === 1 ? Z_FORNO : LUGARES[Math.min(i, 3)][1];
      t.set(s, { paDe: i, paZ: 90 }, em).to(s, { paZ: 0, duration: d * 0.28, ease: "power2.out" }, em)
        .to(m.e, { y: 1.35, duration: d * 0.1 }, em + d * 0.26)
        .to(m.e, { z, vai: 1, duration: d * 0.46, ease: "power2.inOut" }, em + d * 0.34).to(s, { paZ: z, duration: d * 0.46, ease: "power2.inOut" }, em + d * 0.34)
        .to(m.e, { y: 0.1 + Math.max(0, i - 2) * 1.6, duration: d * 0.06 }, em + d * 0.8).to(s, { paZ: 60, duration: d * 0.18, ease: "power2.in" }, em + d * 0.82);
      em += i ? resto * 1.25 : d;
    });
    t.set(s, { paZ: 170 }, em)
      .to(s, { cx: 4, cy: 22, cz: -8, tx: 0, ty: 17, tz: -95, duration: 1.2, ease: "power2.inOut" }, em - 0.4)
      .to(s, { porta: 0, duration: 0.8, ease: "power3.in" }, em)
      .to(s, { tremor: 0.5, duration: 0.03 }, em + 0.8).to(s, { tremor: 0, duration: 0.4, ease: "power2.out" }, em + 0.83)
      .to(s, { fogo: 0.12, duration: 0.2 }, em + 0.7)
      .to(s, { desvio: 1, abertura: 0.6, sala: 1.15, cz: 4, duration: 0.8, ease: "power2.inOut" }, em + 0.85);
    forno.current = t;
    if (reduz.current) t.progress(1);
  };
  const abrir = () => {
    assar.current?.pause(0).kill(); assar.current = null;
    const t = forno.current, c = cena.current, pronto = () => { t?.kill(); forno.current = null; if (c) { c.vivo = false; gsap.to(c.s, { desliza: atualRef.current, duration: 0.4 }); } mudarFase("pedido"); };
    if (!t || !c) return pronto();
    mudarFase("voltando");
    t.eventCallback("onComplete", null).eventCallback("onReverseComplete", pronto);
    if (reduz.current) { t.pause(0, true); pronto(); } else t.timeScale(3).reverse();
  };
  const texto = mensagem(pizzas.filter(pronta), dados), link = linkWhatsApp(WHATSAPP, texto);
  const enviar = (empurra = true) => {
    if (empurra) { window.open(link, "_blank", "noopener"); empurrar("enviado"); }
    mudarFase("enviado");
    const c = cena.current; if (!c || !forno.current) return setEntregando(true);
    // dentro do forno; em pé, a câmera olha mais de cima para a pizza caber acima do papel
    const { s } = c, emPe = innerWidth < innerHeight, t = gsap.timeline();
    t.to(s, { preto: 1, duration: 0.45, ease: "power2.in" });
    c.massas.forEach((m, i) => t.set(m.e, i ? { y: 59, abrir: 0 } : { z: Z_FORNO, dx: 0 }, 0.45));
    t.set(s, { ...(emPe ? { cx: 12, cy: 26, cz: -110, tx: 0, desvio: 0.95, lente: 62, livre: 0 } : { cx: 34, cy: 14, cz: -120, tx: -3, desvio: 0.55, livre: 0.35 }), ty: 2, tz: -151, abertura: 0.9, fogo: 1.15 }, 0.45)
      .to(s, { preto: 0, duration: 1, ease: "power2.out" }, 0.5)
      .to(s, { ...(emPe ? { cx: 2, cy: 28, cz: -113 } : { cx: 12, cy: 23, cz: -110 }), duration: 6.6, ease: "sine.inOut" }, 0.5);
    // assa, a pá busca a pizza e a cena passa para o balcão
    const m = c.massas[0];
    if (m) t.to(m.e, { assar: 1, duration: 4.6, ease: "sine.inOut" }, 1.1)
      .set(s, { paDe: 0, paZ: -60 }, 5.6).to(s, { paZ: Z_FORNO, duration: 0.6, ease: "power2.out" }, 5.6).to(m.e, { y: 1.35, duration: 0.2 }, 6.1)
      .to(m.e, { z: -96, duration: 0.9, ease: "power2.in" }, 6.3).to(s, { paZ: -96, duration: 0.9, ease: "power2.in" }, 6.3);
    t.to(s, { preto: 1, duration: 0.45, ease: "power1.in" }, 6.75).call(() => setEntregando(true), undefined, 7.15);
    assar.current = t;
    // o WhatsApp abre por cima: a cena espera o cliente voltar
    if (reduz.current) { t.progress(1); setEntregando(true); } else if (document.hidden) t.pause();
  };

  // o botão voltar do navegador anda uma etapa por vez, sem perder o pedido
  const irPara = useRef((_: Fase) => {});
  irPara.current = (f) => {
    const aqui = faseRef.current;
    setEntregando(false); if (f === "filme") setMaos((m) => m && false);
    if (f === "pedido") { if (aqui === "filme") entrar(false); else if (aqui !== "pedido") abrir(); }
    else if (f === "dados") { if (aqui === "enviado") { assar.current?.pause(0).kill(); assar.current = null; mudarFase("dados"); } else if (aqui === "pedido") void fechar(false); }
    else if (f === "enviado") { if (aqui === "dados") enviar(false); }
    else if (aqui !== "filme") {
      forno.current?.pause(0).kill(); assar.current?.pause(0).kill(); forno.current = assar.current = null;
      if (cena.current) { cena.current.vivo = false; Object.assign(cena.current.s, BANCADA); }
      mudarFase("filme"); quadros.current?.seguir(); lenis.current?.start();
      requestAnimationFrame(() => { ScrollTrigger.refresh(); lenis.current?.scrollTo(TELAS * innerHeight * 0.6, { immediate: true, force: true }); });
    }
  };
  // volta ao papel pelo histórico, e só então muda a pizza
  const aoPapel = (depois: () => void) => { depois(); history.go(faseRef.current === "enviado" ? -2 : -1); };

  const noFormulario = fase === "dados" || fase === "enviado", jaTem = pizzas.some((p) => p.tamanho);
  return (
    <main ref={raiz} className={`loja fase-${fase}${temCena ? " tem-cena" : semCena ? " sem-cena" : ""}${rolou ? " rolou" : ""}`} style={{ "--telas": TELAS } as React.CSSProperties}>
      <div className="filme" aria-hidden={fase !== "filme"}>
        <Rua modo="aberta" />
        <canvas ref={telaFilme} aria-hidden="true" />
        {maos !== null && <Clipe nome="maos" ver={maos} onFim={(tocou) => entrar(true, tocou)} />}
      </div>
      <canvas ref={tela} className="bancada" role="img" aria-label={pizzas.map((p, i) => `Pizza ${i + 1}: ${[p.tamanho && tamanhoDe(p.tamanho).nome, ...descricao(p)].filter(Boolean).join(", ") || "massa ainda fechada"}`).join(". ")}
        onClick={(e) => { if (fase === "pedido") { const i = cena.current?.tocada(e.clientX, e.clientY) ?? -1; if (i >= 0 && i !== atual) selecionar(i); } }} />

      {noFormulario && <Clipe nome="entrega" ver={entregando} foto={parado} />}
      {fase === "filme" && (
        <div className="entrada">
          <h1 className="oculto">PizzAry: faça seu pedido</h1>
          <button type="button" className="botao grande" onClick={() => entrar()}>{jaTem ? "Continuar pedido" : "Fazer pedido"}</button>
          <p className="role">Role para entrar</p>
        </div>
      )}
      {(fase === "pedido" || fase === "indo" || fase === "voltando") && (
        <div className="lugar-ticket" inert={fase !== "pedido"}>
          <Papel pizzas={pizzas} atual={Math.min(atual, pizzas.length - 1)} lado={lado} onTamanho={tamanho} onDivisao={dividir} onLado={setLado} onSabor={sabor}
            onSelecionar={selecionar} onRepetir={repetir} onRemover={remover} onOutra={outra} onFechar={() => void fechar()} onDoces={() => void cena.current?.carregarDoces()} />
        </div>
      )}
      {fase === "indo" && <button type="button" className="pular" onClick={() => forno.current?.progress(1)}>Pular</button>}
      {noFormulario && (
        <div className="guiche" data-lenis-prevent>
          <Dados pizzas={pizzas} dados={dados} enviado={fase === "enviado"} link={link} texto={texto} onDados={setDados}
            onOutra={() => aoPapel(outra)} onEditar={(i) => aoPapel(() => selecionar(i))} onEnviar={() => enviar()} onCorrigir={() => history.back()}
            onNovo={() => aoPapel(() => { setPizzas([nova(proximoId())]); setAtual(0); setLado(0); })} />
        </div>
      )}
      <p className="oculto" aria-live="polite">{aviso}</p>
    </main>
  );
}
