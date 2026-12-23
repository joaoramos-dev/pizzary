import { connection } from "next/server";
import Porta from "@/components/Porta";
import { HORARIO } from "@/lib/cardapio";
import { abreEm, desvioDe, modoDe } from "@/lib/pedido";

export default async function Pagina({ searchParams }: { searchParams: Promise<{ hora?: string | string[] }> }) {
  await connection(); // a página depende da hora: é montada a cada visita, não na publicação
  const desvio = process.env.NODE_ENV === "development" ? desvioDe((await searchParams).hora) : 0, t = new Date(Date.now() + desvio);
  return <Porta modo={modoDe(HORARIO, t)} abre={abreEm(HORARIO, t)} desvio={desvio} />;
}
