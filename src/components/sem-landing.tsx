"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ROTAS_LANDING } from "@/lib/content/landing-colecoes";

/** Páginas sem a moldura do site: as landing pages e a página de links da bio (/links). */
const ROTAS_SEM_MOLDURA = [...ROTAS_LANDING, "/links"];

/**
 * Esconde o que é do site (cabeçalho, rodapé, barra fixa, WhatsApp flutuante) nas
 * landing pages de coleção, que são cópias das páginas do Wix e têm o próprio visual,
 * e na página de links, que é só a marca e os botões.
 */
export function SemLanding({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return ROTAS_SEM_MOLDURA.includes(pathname) ? null : children;
}
