import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { buscarLinksDaPagina, type LinkDaPagina } from "@/lib/links-crm";
import { SITE_ORIGIN, site } from "@/lib/site";

// O que o gestor muda no CRM aparece aqui em até um minuto.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Links",
  description: site.tagline,
  alternates: { canonical: "/links" },
  // Página de apoio para a bio do Instagram e o WhatsApp: a prévia (og:) continua
  // saindo, mas ela não disputa espaço no Google com as páginas de verdade.
  robots: { index: false, follow: true },
};

/** Endereço do próprio site abre na mesma aba; o resto, em outra. */
function eDoSite(url: string): boolean {
  if (url.startsWith("/")) return true;
  try {
    return /(^|\.)corposensual\.com\.br$/.test(new URL(url).hostname);
  } catch {
    return false;
  }
}

function Botao({ link }: { link: LinkDaPagina }) {
  const classe = `btn btn-lg w-full ${link.destaque ? "btn-primary" : "btn-outline bg-white"}`;
  if (eDoSite(link.url)) {
    const caminho = link.url.startsWith("/") ? link.url : link.url.replace(/^https:\/\/[^/]+/, "") || "/";
    return (
      <Link href={caminho} className={classe}>
        {link.texto}
      </Link>
    );
  }
  return (
    <a href={link.url} target="_blank" rel="noopener noreferrer" className={classe}>
      {link.texto}
    </a>
  );
}

/**
 * Página de links da marca (estilo linktr.ee), para a bio do Instagram:
 * www.corposensual.com.br/links. Os links vêm do CRM, onde o gestor cadastra
 * (src/lib/links-crm.ts). Sem cabeçalho, rodapé nem botões fixos do site
 * (src/components/sem-landing.tsx): só a marca e os botões.
 */
export default async function LinksPage() {
  const { links } = await buscarLinksDaPagina();
  const dominio = new URL(SITE_ORIGIN).host;

  return (
    <section className="flex min-h-svh flex-col bg-sky">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center px-5 pb-10 pt-14 md:pt-20">
        <Image
          src="/images/logo-cs-tinta.png"
          alt=""
          width={88}
          height={88}
          priority
          className="h-[88px] w-[88px]"
        />
        <h1 className="t-titulo mt-5 text-center">{site.name}</h1>

        <ul className="mt-9 flex w-full flex-col gap-3.5 md:mt-10" aria-label="Links da Corpo Sensual">
          {links.map((link) => (
            <li key={`${link.url}-${link.texto}`}>
              <Botao link={link} />
            </li>
          ))}
        </ul>

        <Link href="/" className="mt-auto pt-12 text-[15px] text-body underline-offset-4 hover:underline">
          {dominio}
        </Link>
      </div>
    </section>
  );
}
