// Registro de Andares: cada andar da Torre é um arquivo em conteudo/andares/<slug>.yml.
// Este módulo só valida e descreve (puro, sem disco, seguro no navegador); quem lê os
// arquivos é andares-load.ts. O número do andar é a posição pela `ordem` (1..N).
import YAML from "yaml";
import type { Locale } from "../i18n/config";

export interface Andar {
  n: number;
  slug: string;
  nome: string;
  /** caminho público da imagem, em /andares/... */
  imagem: string;
  /** que parte da imagem mostrar quando ela é cortada (background-position) */
  foco: string;
  /** em obras: não abre, mesmo com desafios, e tranca os andares de cima */
  emObras: boolean;
  en: { nome: string } | null;
}

/** Andar já no idioma da página. */
export interface AndarView {
  n: number;
  nome: string;
  imagem: string;
  foco: string;
  emObras: boolean;
}

export class AndarError extends Error {}

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function parseAndares(files: { file: string; raw: string }[]): Andar[] {
  const parsed = files.map(({ file, raw }) => {
    const where = `conteudo/andares/${file}`;
    const slug = file.replace(/\.ya?ml$/, "");
    if (!SLUG_RE.test(slug)) throw new AndarError(`${where}: slug '${slug}' inválido (use minúsculas, números e hífens no nome do arquivo)`);
    let d;
    try {
      d = YAML.parse(raw) ?? {};
    } catch (e) {
      throw new AndarError(`${where}: YAML inválido: ${(e as Error).message}`);
    }
    if (typeof d.nome !== "string" || !d.nome.trim()) throw new AndarError(`${where}: falta 'nome'`);
    if (!Number.isInteger(d.ordem) || d.ordem < 1) throw new AndarError(`${where}: 'ordem' deve ser um inteiro >= 1`);
    if (typeof d.imagem !== "string" || !d.imagem.startsWith("/andares/")) {
      throw new AndarError(`${where}: 'imagem' deve ser um caminho em /andares/ (arquivo em public/andares/)`);
    }
    let en: Andar["en"] = null;
    if (d.en !== undefined && d.en !== null) {
      if (typeof d.en.nome !== "string" || !d.en.nome.trim()) throw new AndarError(`${where}: 'en' precisa de 'nome'`);
      en = { nome: d.en.nome.trim() };
    }
    if (d.emObras !== undefined && d.emObras !== null && typeof d.emObras !== "boolean") {
      throw new AndarError(`${where}: 'emObras' deve ser true ou false`);
    }
    const emObras = d.emObras === true;
    const foco = typeof d.foco === "string" && d.foco.trim() ? d.foco.trim() : "center";
    return { where, ordem: d.ordem as number, andar: { n: 0, slug, nome: d.nome.trim(), imagem: d.imagem, foco, emObras, en } };
  });
  parsed.sort((a, b) => a.ordem - b.ordem || a.where.localeCompare(b.where));
  return parsed.map((p, i) => {
    if (p.ordem !== i + 1) {
      const dup = i > 0 && parsed[i - 1].ordem === p.ordem;
      throw new AndarError(`${p.where}: 'ordem' ${p.ordem} ${dup ? "repetida" : `fora da sequência (esperado ${i + 1})`}; as ordens vão de 1 a N sem buracos`);
    }
    return { ...p.andar, n: i + 1 };
  });
}

export function viewAndares(andares: Andar[], locale: Locale): AndarView[] {
  return andares.map((a) => ({ n: a.n, nome: locale === "en" && a.en ? a.en.nome : a.nome, imagem: a.imagem, foco: a.foco, emObras: a.emObras }));
}

/** Estilo inline do cenário de um andar, para faixas e fundos. */
export function andarScene(a: Pick<AndarView, "imagem" | "foco">): { backgroundImage: string; backgroundPosition: string } {
  return { backgroundImage: `url(${a.imagem})`, backgroundPosition: a.foco };
}

/** Sorteio estável de um andar (1..total) a partir de um texto, para cenários sem escolha explícita. */
export function pickScene(key: string, total: number): number {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (h % total) + 1;
}

/** Números dos andares marcados em obras (o sorteio do desafio do dia pula esses). */
export function andaresEmObras(andares: Pick<Andar, "n" | "emObras">[]): number[] {
  return andares.filter((a) => a.emObras).map((a) => a.n);
}
