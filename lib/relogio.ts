import { useEffect, useState } from "react";

// Hora usada pelo site. O desvio é zero, a não ser no desenvolvimento, com ?hora=14:00 no endereço.
let desvio = 0;
export const agora = () => new Date(Date.now() + desvio);
export const adiantar = (ms: number) => { desvio = ms; };

/** hora que se atualiza sozinha: quem deixa a página aberta vê a loja abrir */
export function useAgora() {
  const [hora, setHora] = useState(agora);
  useEffect(() => {
    const ver = () => setHora(agora()), t = setInterval(ver, 5000);
    document.addEventListener("visibilitychange", ver);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", ver); };
  }, []);
  return hora;
}
