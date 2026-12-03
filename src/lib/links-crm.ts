// Só o servidor importa este módulo (a página /links). A chave é a pública do CRM,
// mas fica sem NEXT_PUBLIC para não entrar no JavaScript do navegador à toa.

import { equipe, linkWhatsApp } from "@/lib/site";

/**
 * Links da página /links, lidos do CRM (CSP 360).
 *
 * O gestor cadastra os links uma vez só, no CRM (Administração → Página de links),
 * e eles aparecem nos dois lugares: projeto-cs-sp.vercel.app/links e aqui. A tabela
 * é `links_publicos`, no Supabase do CRM (projeto brwyvxrueogayjsqfkbo), criada pela
 * migração supabase/20261202150000_links_publicos.sql do repositório Projeto-CS-SP
 * (TCK-0027). A regra de acesso de lá deixa o visitante sem login ler SÓ os links
 * ativos, então a chave pública basta e nenhum outro dado do CRM é lido.
 *
 * Quando não dá para ler o CRM (chave não cadastrada, CRM fora do ar) ou ainda não há
 * nenhum link ligado, a página mostra os caminhos fixos do site (LINKS_DE_RESERVA):
 * quem chega pelo Instagram nunca cai numa página vazia.
 */

/** Endereço do Supabase do CRM. Não é segredo: já aparece no site do CRM. */
const URL_PADRAO = "https://brwyvxrueogayjsqfkbo.supabase.co";
const TEMPO_LIMITE_MS = 5000;

export type LinkDaPagina = {
  texto: string;
  url: string;
  /** No máximo um: o botão cheio, no topo da lista de destaque. */
  destaque: boolean;
};

export type LinksDaPagina =
  | { origem: "crm"; links: LinkDaPagina[] }
  | { origem: "reserva"; links: LinkDaPagina[]; motivo: string };

/** Mesma regra do CRM (src/modules/links/regras.ts e a trava url_https do banco). */
const URL_HTTPS = /^https:\/\/[^\s/?#@]+\.[^\s/?#@]+([/?#]\S*)?$/;
const TEXTO_MAXIMO = 80;

/**
 * Links fixos, para quando o CRM não responde ou ainda não tem link ligado. Os
 * endereços relativos são páginas do site e abrem na mesma aba; o do SAC é o
 * WhatsApp, com a mensagem já escrita (a mesma de /ajuda), e abre em outra.
 */
export const LINKS_DE_RESERVA: LinkDaPagina[] = [
  { texto: "Receber o catálogo", url: "/catalogo", destaque: true },
  { texto: "Ver as coleções", url: "/colecoes", destaque: false },
  { texto: "Para lojistas", url: "/fabrica-de-pijamas", destaque: false },
  {
    texto: "SAC para lojistas",
    url: linkWhatsApp(equipe.sac.numero, "Olá! Vim pelo site da Corpo Sensual e preciso de ajuda com um pedido."),
    destaque: false,
  },
  { texto: "Seja um representante", url: "/seja-representante", destaque: false },
  { texto: "Falar com a gente", url: "/contato", destaque: false },
];

function env(valor: string | undefined): string {
  return (valor ?? "").trim();
}

/** Só a chave pública (anon ou publishable) do CRM. Vazia = página com os links de reserva. */
export function isLinksDoCrmConfigurado(): boolean {
  return Boolean(env(process.env.CRM_CHAVE_PUBLICA));
}

/**
 * Confere cada linha de novo, mesmo o banco já tendo as travas: o que vai para um
 * href precisa ser https e o texto não pode estourar o botão.
 */
export function limparLinks(linhas: unknown): LinkDaPagina[] {
  if (!Array.isArray(linhas)) return [];
  const links: LinkDaPagina[] = [];
  let jaTemDestaque = false;
  for (const linha of linhas) {
    if (!linha || typeof linha !== "object") continue;
    const { texto, url, destaque } = linha as Record<string, unknown>;
    if (typeof texto !== "string" || typeof url !== "string") continue;
    const textoLimpo = texto.trim();
    const urlLimpa = url.trim();
    if (!textoLimpo || textoLimpo.length > TEXTO_MAXIMO) continue;
    if (urlLimpa.length > 2000 || !URL_HTTPS.test(urlLimpa)) continue;
    const eDestaque = destaque === true && !jaTemDestaque;
    if (eDestaque) jaTemDestaque = true;
    links.push({ texto: textoLimpo, url: urlLimpa, destaque: eDestaque });
  }
  return links;
}

function reserva(motivo: string): LinksDaPagina {
  return { origem: "reserva", links: LINKS_DE_RESERVA, motivo };
}

/**
 * Busca os links ativos, na ordem do CRM. Nunca lança erro: no pior caso devolve os
 * links de reserva. A página revalida a cada minuto (src/app/links/page.tsx), então
 * o que o gestor muda no CRM aparece aqui em até um minuto.
 */
export async function buscarLinksDaPagina(): Promise<LinksDaPagina> {
  const chave = env(process.env.CRM_CHAVE_PUBLICA);
  if (!chave) return reserva("CRM_CHAVE_PUBLICA não cadastrada");

  const base = (env(process.env.CRM_SUPABASE_URL) || URL_PADRAO).replace(/\/+$/, "");
  const endereco = `${base}/rest/v1/links_publicos?select=texto,url,destaque&ativo=eq.true&order=posicao.asc`;

  // A chave antiga (anon, um JWT) também vai no Authorization, como faz o supabase-js.
  // A nova (sb_publishable_...) vai só no apikey: no Authorization ela é recusada.
  const cabecalhos: Record<string, string> = { apikey: chave, Accept: "application/json" };
  if (chave.startsWith("eyJ")) cabecalhos.Authorization = `Bearer ${chave}`;

  try {
    const resposta = await fetch(endereco, {
      headers: cabecalhos,
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
      next: { revalidate: 60 },
    });
    if (!resposta.ok) {
      console.warn(`[links] CRM respondeu ${resposta.status}; usando os links de reserva`);
      return reserva(`CRM respondeu ${resposta.status}`);
    }
    const links = limparLinks(await resposta.json());
    if (links.length === 0) return reserva("nenhum link ligado no CRM");
    return { origem: "crm", links };
  } catch (erro) {
    console.warn("[links] não deu para ler o CRM; usando os links de reserva:", erro instanceof Error ? erro.message : erro);
    return reserva("CRM fora do ar");
  }
}
