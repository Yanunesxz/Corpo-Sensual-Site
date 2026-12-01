"use client";

import { useActionState } from "react";
import { enviarLeadLanding, type EstadoLanding } from "@/app/actions/leads-landing";
import { marcarLeadEnviado } from "@/lib/analytics";
import { readTracking, UTM_KEYS } from "@/lib/utm";
import { formatarCnpj, formatarCpf, somenteDigitos } from "@/lib/documento";
import s from "./landing.module.css";

const inicial: EstadoLanding = {};

const UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];

/** Até 11 números formata como CPF; daí em diante, como CNPJ. */
const formatarDocumento = (v: string) => (somenteDigitos(v).length <= 11 ? formatarCpf(v) : formatarCnpj(v));

/**
 * Formulário das landing pages, no desenho do Wix: Nome Completo, Seu E-mail*, WhatsApp,
 * CPF ou CNPJ, cidade e UF, e "Continuar". Todos obrigatórios (o documento e a cidade
 * desde 01/12/2026, como nos outros formulários do site). Ao enviar vai para a página de
 * obrigado da coleção, que tem o botão do catálogo.
 */
export function FormularioLanding({ colecao }: { colecao: "verao" | "inverno" }) {
  const [estado, acao, enviando] = useActionState(async (prev: EstadoLanding, fd: FormData) => {
    const t = readTracking();
    for (const k of UTM_KEYS) fd.set(k, t[k]);
    fd.set("page_url", t.page_url);
    fd.set("referrer", t.referrer);
    // A conversão (GA e Google Ads) conta uma vez, no obrigado que vem logo depois.
    if (!fd.get("website")) marcarLeadEnviado("colecao");
    return enviarLeadLanding(prev, fd);
  }, inicial);

  const v = estado.valores ?? {};
  const e = estado.erros ?? {};

  return (
    <form action={acao} className={s.cartao}>
      <input type="hidden" name="colecao" value={colecao} />
      {/* Campo-isca para robôs: invisível para pessoas. */}
      <div className={s.isca} aria-hidden="true">
        <label>
          Site
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className={s.grupo}>
        <label htmlFor="lp-nome" className={`${s.rotulo} ${s.mont}`}>
          Nome Completo
        </label>
        <input
          id="lp-nome"
          name="name"
          type="text"
          required
          autoComplete="name"
          defaultValue={v.name}
          className={s.campo}
          aria-invalid={e.name ? true : undefined}
          aria-describedby={e.name ? "lp-nome-erro" : undefined}
        />
        {e.name && (
          <p id="lp-nome-erro" className={s.erroCampo}>
            {e.name}
          </p>
        )}
      </div>

      <div className={s.grupo}>
        <label htmlFor="lp-email" className={`${s.rotulo} ${s.mont}`}>
          Seu E-mail*
        </label>
        <input
          id="lp-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="Ex: compras@empresa.com"
          defaultValue={v.email}
          className={s.campo}
          aria-invalid={e.email ? true : undefined}
          aria-describedby={e.email ? "lp-email-erro" : undefined}
        />
        {e.email && (
          <p id="lp-email-erro" className={s.erroCampo}>
            {e.email}
          </p>
        )}
      </div>

      <div className={s.grupo}>
        <label htmlFor="lp-whats" className={`${s.rotulo} ${s.mont}`}>
          WhatsApp
        </label>
        <input
          id="lp-whats"
          name="whatsapp"
          type="tel"
          required
          autoComplete="tel"
          inputMode="tel"
          placeholder="Ex: 32 90000-9999"
          defaultValue={v.whatsapp}
          className={s.campo}
          aria-invalid={e.whatsapp ? true : undefined}
          aria-describedby={e.whatsapp ? "lp-whats-erro" : undefined}
        />
        {e.whatsapp && (
          <p id="lp-whats-erro" className={s.erroCampo}>
            {e.whatsapp}
          </p>
        )}
      </div>

      <div className={s.grupo}>
        <label htmlFor="lp-doc" className={`${s.rotulo} ${s.mont}`}>
          CPF ou CNPJ
        </label>
        <input
          id="lp-doc"
          name="document"
          type="text"
          required
          inputMode="numeric"
          autoComplete="off"
          maxLength={18}
          placeholder="Só os números"
          defaultValue={v.document}
          onChange={(ev) => {
            ev.currentTarget.value = formatarDocumento(ev.currentTarget.value);
          }}
          className={s.campo}
          aria-invalid={e.document ? true : undefined}
          aria-describedby={e.document ? "lp-doc-erro" : undefined}
        />
        {e.document && (
          <p id="lp-doc-erro" className={s.erroCampo}>
            {e.document}
          </p>
        )}
      </div>

      <div className={`${s.grupo} ${s.linha}`}>
        <div className={s.linhaCidade}>
          <label htmlFor="lp-cidade" className={`${s.rotulo} ${s.mont}`}>
            Cidade
          </label>
          <input
            id="lp-cidade"
            name="city"
            type="text"
            required
            autoComplete="address-level2"
            placeholder="Sua cidade"
            defaultValue={v.city}
            className={s.campo}
            aria-invalid={e.city ? true : undefined}
            aria-describedby={e.city ? "lp-cidade-erro" : undefined}
          />
        </div>
        <div className={s.linhaUf}>
          <label htmlFor="lp-uf" className={`${s.rotulo} ${s.mont}`}>
            UF
          </label>
          {/* key: depois de um erro o React limpa o formulário; o select só volta para a UF
              escolhida se nascer de novo com ela como padrão. */}
          <select
            key={`uf-${v.state ?? ""}`}
            id="lp-uf"
            name="state"
            required
            autoComplete="address-level1"
            defaultValue={v.state ?? ""}
            className={s.campo}
            aria-invalid={e.state ? true : undefined}
            aria-describedby={e.state ? "lp-uf-erro" : undefined}
          >
            <option value="" disabled>
              UF
            </option>
            {UFS.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
        </div>
      </div>
      {(e.city || e.state) && (
        <p id={e.city ? "lp-cidade-erro" : "lp-uf-erro"} className={s.erroCampo}>
          {e.city ?? e.state}
        </p>
      )}

      <button type="submit" className={s.enviar} disabled={enviando}>
        {enviando ? "Enviando..." : "Continuar"}
      </button>
      {estado.erro && (
        <p className={s.erroGeral} role="alert">
          {estado.erro}
        </p>
      )}
    </form>
  );
}
