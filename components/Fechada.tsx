"use client";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import Cardapio from "./Cardapio";
import Rua from "./Rua";
import type { Modo } from "@/lib/pedido";
import { filmeDe, Quadros } from "@/lib/quadros";

const TELAS = 4;

/** A loja fora do horário: porta de aço abaixada. A rolagem leva até o cardápio colado nela, que se abre na tela.
 * abre: quando a loja abre; null assim que ela abre, e então a câmera volta para a calçada e onAbrir acende a loja. */
export default function Fechada({ luz, abre, ocupado, onAbrir }: { luz: Exclude<Modo, "aberta">; abre: string | null; ocupado: RefObject<boolean>; onAbrir: (direto: boolean) => void }) {
  // null: cardápio na porta. "rolou": aberto pela rolagem, cresce de onde estava. "tocou": aberto pelo botão
  const [lendo, setLendo] = useState<null | "rolou" | "tocou">(null), lendoRef = useRef(lendo);
  const raiz = useRef<HTMLElement>(null), tela = useRef<HTMLCanvasElement>(null), botao = useRef<HTMLButtonElement>(null);
  const lenis = useRef<Lenis | null>(null), visita = useRef(0), pedir = useRef(false), armado = useRef(true), abreRef = useRef(abre);
  abreRef.current = abre;
  const mudar = useCallback((l: typeof lendo) => { lendoRef.current = l; setLendo(l); }, []);
  const ler = useCallback((como: "rolou" | "tocou") => {
    if (lendoRef.current) return;
    armado.current = false; // só abre de novo pela rolagem depois que o cliente se afastar da porta
    history.pushState({ fase: "cardapio", visita: visita.current }, ""); mudar(como);
  }, [mudar]);
  const voltar = () => history.back();

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    visita.current = Date.now(); history.scrollRestoration = "manual"; scrollTo(0, 0);
    let limpar = () => {};
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const rede = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
      const q = new Quadros(tela.current!, filmeDe(luz, matchMedia("(max-aspect-ratio: 4/5)").matches ? "retrato" : "paisagem"), !!rede?.saveData || /2g|3g/.test(rede?.effectiveType ?? ""));
      const l = new Lenis({ autoRaf: false, lerp: 0.085, wheelMultiplier: 0.9 }); lenis.current = l; l.on("scroll", ScrollTrigger.update);
      let antes = 0;
      const raf = (t: number) => { l.raf(t * 1000); q.andar(t - antes); antes = t; if (l.progress < 0.9) armado.current = true; else if (armado.current && q.chegou && l.progress > 0.96) ler("rolou"); };
      gsap.ticker.add(raf); gsap.ticker.lagSmoothing(0);
      const tira = ScrollTrigger.create({ trigger: raiz.current, start: "top top", end: "bottom bottom", onUpdate: ({ progress }) => {
        q.ir(progress / 0.97); raiz.current?.style.setProperty("--andou", String(Math.min(1, progress * 6))); ocupado.current = !!lendoRef.current || progress > 0.08;
      } });
      limpar = () => { tira.kill(); gsap.ticker.remove(raf); l.destroy(); lenis.current = null; q.parar(); };
    }
    const volta = (e: PopStateEvent) => {
      if (e.state?.visita === visita.current && e.state.fase === "cardapio") return mudar("tocou");
      if (lendoRef.current) mudar(null);
    };
    addEventListener("popstate", volta);
    return () => { removeEventListener("popstate", volta); limpar(); };
  }, [luz, ler, mudar, ocupado]);

  const leu = useRef(false);
  useEffect(() => {
    ocupado.current = !!lendo || scrollY > innerHeight * 0.3;
    document.documentElement.classList.toggle("preso", !!lendo);
    const l = lenis.current;
    if (lendo) { leu.current = true; l?.stop(); return () => document.documentElement.classList.remove("preso"); }
    if (!leu.current) return;
    l?.start();
    if (pedir.current) return onAbrir(true);
    botao.current?.focus({ preventScroll: true });
    // recua um pouco, para a rolagem poder abrir o cardápio de novo
    if (abreRef.current && l && l.progress > 0.6) requestAnimationFrame(() => { ScrollTrigger.refresh(); l.scrollTo((TELAS - 1) * innerHeight * 0.55, { immediate: true, force: true }); });
  }, [lendo, ocupado, onAbrir]);

  // abriu: volta para a calçada e acende. Quem está lendo continua, com o botão de pedir no pé do cardápio
  useEffect(() => {
    if (abre || lendo) return;
    const l = lenis.current; if (!l || scrollY < 4) return onAbrir(false);
    let foi = false; const ir = () => { if (!foi) { foi = true; onAbrir(false); } };
    l.scrollTo(0, { duration: 1.4, lock: true, force: true, onComplete: () => window.setTimeout(ir, 200) });
    const t = setTimeout(ir, 2600); return () => { foi = true; clearTimeout(t); };
  }, [abre, lendo, onAbrir]);

  useEffect(() => {
    if (!lendo) return;
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") history.back(); };
    addEventListener("keydown", tecla); return () => removeEventListener("keydown", tecla);
  }, [lendo]);

  return (
    <main ref={raiz} className="loja" style={{ "--telas": TELAS } as React.CSSProperties}>
      <div className="filme" aria-hidden={!!lendo}><Rua modo={luz} /><canvas ref={tela} aria-hidden="true" /></div>
      {!lendo && <div className="entrada">
        <h1 className="oculto">PizzAry: cardápio</h1>
        <p className="aviso" role="status"><b>{abre ? "Fechado agora" : "Abrindo"}</b>{abre && <span>Abre {abre}</span>}</p>
        <button ref={botao} type="button" className="botao grande" onClick={() => ler("tocou")}>Ver cardápio</button>
        <p className="role">Role até a porta</p>
      </div>}
      {lendo && (
        <div className={`lugar-cardapio ${lendo}`} onClick={(e) => { if (e.target === e.currentTarget) voltar(); }}>
          <Cardapio abre={abre} onVoltar={voltar} onPedir={() => { pedir.current = true; voltar(); }} />
        </div>
      )}
    </main>
  );
}
