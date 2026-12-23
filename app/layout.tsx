import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

const letra = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--f-letra" });

export const metadata: Metadata = {
  title: "PizzAry | Faça seu pedido",
  description: "77 sabores, três tamanhos e meio a meio. Monte a pizza, veja na bancada e envie o pedido pelo WhatsApp.",
  icons: "/img/logo.png",
};
export const viewport: Viewport = { themeColor: "#0b0805" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={letra.variable}>
      <body>{children}</body>
    </html>
  );
}
