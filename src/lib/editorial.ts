import type { Locale } from "@/i18n/config";
import { validarConteudo } from "./render";

type Item = { file: string; data: Record<string, unknown> };
type Localized = Record<Locale, string>;

function parseText({ file, data }: Item): Localized {
  if (typeof data.pt !== "string" || !data.pt.trim()) throw new Error(`${file}: 'pt' obrigatório`);
  if (data.en != null && typeof data.en !== "string") throw new Error(`${file}: 'en' deve ser texto`);
  return { pt: data.pt, en: typeof data.en === "string" && data.en.trim() ? data.en : data.pt };
}

export function parseMural(items: (Item & { id: string })[]) {
  return items.map((item) => {
    const { data: date } = item.data;
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
      throw new Error(`${item.file}: 'data' precisa ser uma data válida (AAAA-MM-DD)`);
    }
    return { id: item.id, date, text: parseText(item) };
  }).sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
    .map(({ date, text }) => ({ date, text }));
}

export function parseFato(item: Item): Localized {
  const text = parseText(item);
  for (const [locale, source] of Object.entries(text)) {
    const errors = validarConteudo(source);
    if (errors.length) throw new Error(`${item.file}: '${locale}' com Markdoc inválido (${errors.join("; ")})`);
  }
  return text;
}
