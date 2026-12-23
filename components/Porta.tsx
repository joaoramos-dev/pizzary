"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Fechada from "./Fechada";
import Loja from "./Loja";
import Rua from "./Rua";
import { HORARIO } from "@/lib/cardapio";
import { abreEm, modoDe, type Modo } from "@/lib/pedido";
import { adiantar, agora } from "@/lib/relogio";

// espera a foto entrar na página e ficar pronta para aparecer, sem prender o site se a rede falhar
const foto = async (onde: ".virada" | ".filme", m: Modo) => {
  const fim = Date.now() + 2000; let i: HTMLImageElement | null;
  while (!(i = document.querySelector(`${onde} img[data-rua="${m}"]`)) && Date.now() < fim) await new Promise((ok) => setTimeout(ok, 16));
  await Promise.race([i?.decode().catch(() => {}), new Promise((ok) => setTimeout(ok, Math.max(0, fim - Date.now())))]);
};

// Decide se o cliente encontra a loja aberta ou fechada, e troca uma pela outra na hora certa.
// O servidor manda a primeira resposta, para a loja errada não piscar na tela. desvio: hora simulada, só no desenvolvimento.
export default function Porta({ modo: inicial, abre: abreInicial, desvio }: { modo: Modo; abre: string | null; desvio: number }) {
  const [modo, setModo] = useState(inicial), [abre, setAbre] = useState(abreInicial), [antes, setAntes] = useState<Modo | null>(null), [some, setSome] = useState(false), [direto, setDireto] = useState(false);
  const modoRef = useRef(modo), ocupado = useRef(false);
  const trocar = useCallback(async (m: Modo, jaEntra = false) => {
    const velho = modoRef.current; if (m === velho) return;
    modoRef.current = m;
    // a foto da loja de antes cobre a tela, a loja nova entra por baixo e só então a foto some
    if (!jaEntra) {
      setSome(false); setAntes(velho); await foto(".virada", velho);
      if (m !== "aberta" && ocupado.current) { modoRef.current = velho; setAntes(null); return; } // começou a mexer nesse meio tempo
    }
    ocupado.current = jaEntra; setDireto(jaEntra); setModo(m);
    if (!jaEntra) { await foto(".filme", m); setSome(true); }
  }, []);
  const abrir = useCallback((jaEntra: boolean) => void trocar("aberta", jaEntra), [trocar]);

  useEffect(() => {
    adiantar(desvio);
    const ver = () => {
      const t = agora(), m = modoDe(HORARIO, t); setAbre(abreEm(HORARIO, t));
      // abrir fica por conta da Fechada, que antes traz a câmera de volta; quem está no meio de algo não é interrompido
      if (m !== "aberta" && !ocupado.current) void trocar(m);
    };
    ver(); const t = setInterval(ver, 5000);
    document.addEventListener("visibilitychange", ver);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", ver); };
  }, [desvio, trocar]);

  return (
    <>
      {modo === "aberta" ? <Loja ocupado={ocupado} direto={direto} /> : <Fechada key={modo} luz={modo} abre={abre} ocupado={ocupado} onAbrir={abrir} />}
      {antes && <div className={`virada${some ? " some" : ""}`} aria-hidden="true" onAnimationEnd={() => setAntes(null)}><Rua modo={antes} /></div>}
    </>
  );
}
