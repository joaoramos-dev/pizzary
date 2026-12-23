"use client";
import { useEffect, useRef, useState } from "react";

// Trecho em tempo real, tocado uma vez. "maos" segue do último quadro da rolagem até o papel preso na bancada; "entrega" mostra a caixa no balcão.
// Aparece só quando o vídeo já está andando, para não piscar. onFim recebe true se tocou até o fim e false se o aparelho não deixou tocar.
// foto: em vez do vídeo, mostra o último quadro (movimento reduzido ou economia de dados).
export default function Clipe({ nome, ver, foto = false, onFim }: { nome: "maos" | "entrega"; ver: boolean; foto?: boolean; onFim?: (tocou: boolean) => void }) {
  const video = useRef<HTMLVideoElement>(null), fim = useRef(onFim);
  fim.current = onFim;
  const [formato] = useState(() => (matchMedia("(max-aspect-ratio: 4/5)").matches ? "retrato" : "paisagem"));
  const [parado, setParado] = useState(foto), [andando, setAndando] = useState(false);

  useEffect(() => {
    const v = video.current; if (!ver) return setAndando(false);
    if (!v) return fim.current?.(false);
    let fora = false, espera = 0;
    const desistir = () => { if (!fora) { fora = true; setParado(true); fim.current?.(false); } };
    // com o site escondido (o WhatsApp abre por cima), o vídeo espera o cliente voltar
    const tocar = () => {
      clearTimeout(espera);
      if (document.hidden) return v.pause();
      if (v.ended) return;
      espera = window.setTimeout(() => { if (v.currentTime === 0) desistir(); }, 3000); // rede lenta: segue sem o vídeo
      v.play().catch((e: DOMException) => { if (e.name !== "AbortError") desistir(); });
    };
    const andou = () => { if (v.currentTime > 0) { clearTimeout(espera); setAndando(true); } }, acabou = () => { if (!fora) fim.current?.(true); };
    v.currentTime = 0; v.addEventListener("timeupdate", andou); v.addEventListener("playing", andou); v.addEventListener("ended", acabou); v.addEventListener("error", desistir);
    if (v.error) desistir(); else tocar();
    document.addEventListener("visibilitychange", tocar);
    return () => {
      fora = true; clearTimeout(espera); document.removeEventListener("visibilitychange", tocar);
      v.removeEventListener("timeupdate", andou); v.removeEventListener("playing", andou); v.removeEventListener("ended", acabou); v.removeEventListener("error", desistir); v.pause();
    };
  }, [ver]);

  return (
    <div className={`clipe ${nome}${ver && (andando || parado) ? " visivel" : ""}`} aria-hidden="true">
      {!parado ? <video ref={video} src={`/filme/${nome}-${formato}.mp4`} muted playsInline preload="auto" disablePictureInPicture />
        : nome === "entrega" && <img src={`/filme/${nome}-${formato}.webp`} alt="" />}
    </div>
  );
}
