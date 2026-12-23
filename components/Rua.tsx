import type { Modo } from "@/lib/pedido";
import { filmeDe } from "@/lib/quadros";

const TEXTO: Record<Modo, string> = {
  aberta: "Fachada da PizzAry à noite, com o varal de lâmpadas aceso e a cozinha ao fundo",
  dia: "Fachada da PizzAry de dia, com a porta de aço abaixada e o cardápio colado nela",
  madrugada: "Fachada da PizzAry de madrugada, com as luzes apagadas, a porta de aço abaixada e o cardápio colado nela",
};
// Primeira foto de cada filme: aparece antes de o resto baixar.
export default function Rua({ modo }: { modo: Modo }) {
  return (
    <picture>
      <source media="(max-aspect-ratio: 4/5)" srcSet={`/filme/${filmeDe(modo, "retrato").pasta}/000.webp`} />
      <img src={`/filme/${filmeDe(modo, "paisagem").pasta}/000.webp`} data-rua={modo} alt={TEXTO[modo]} fetchPriority="high" />
    </picture>
  );
}
