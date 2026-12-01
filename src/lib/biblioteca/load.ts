// Leitura de /biblioteca no disco. Separado de index.ts (server-only) para os testes e scripts usarem.
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { loadAndares } from "../andares-load";
import { readYamlDir } from "../catalogo-load";
import { checkLibrary, DOC_TRANSLATION_RE, DocError, parseDoc, parseDocTranslation, parseSeries, type Doc, type DocText, type Series } from "./parse";

export const LIBRARY_DIR = path.join(process.cwd(), "biblioteca");

export async function loadSeries(repoRoot: string): Promise<Series[]> {
  return (await readYamlDir(repoRoot, "conteudo/series")).map(parseSeries);
}

export interface Library {
  docs: Doc[];
  series: Series[];
  /** slug -> idioma -> texto traduzido (de `post.en.md`) */
  translations: Map<string, Partial<Record<"en", DocText>>>;
}

async function findMarkdown(dir: string, rel = ""): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(path.join(dir, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) {
      if (e.name !== "assets" && !e.name.startsWith(".")) out.push(...(await findMarkdown(dir, r)));
    } else if (e.name.endsWith(".md") && !e.name.startsWith("_") && e.name.toUpperCase() !== "README.MD") {
      out.push(r);
    }
  }
  return out.sort();
}

/** @param floors quantos andares existem (padrão: lê conteudo/andares ao lado de `root`) */
export async function loadLibrary(root = LIBRARY_DIR, floors?: number): Promise<Library> {
  if (!existsSync(root)) return { docs: [], series: [], translations: new Map() };
  const series = await loadSeries(path.dirname(root));
  const all = await findMarkdown(root);
  const files = all.filter((f) => !DOC_TRANSLATION_RE.test(f));
  const docs = await Promise.all(files.map(async (f) => parseDoc(await readFile(path.join(root, f), "utf8"), f)));
  checkLibrary(docs, series, floors ?? (await loadAndares(path.dirname(root), { checkImages: false })).length);

  const byFile = new Map(docs.map((d) => [d.file, d]));
  const translations: Library["translations"] = new Map();
  for (const f of all.filter((f) => DOC_TRANSLATION_RE.test(f))) {
    const locale = DOC_TRANSLATION_RE.exec(f)![1] as "en";
    const original = byFile.get(f.replace(DOC_TRANSLATION_RE, ".md"));
    if (!original) throw new DocError(`biblioteca/${f}: não existe ${f.replace(DOC_TRANSLATION_RE, ".md")} para traduzir`);
    const tr = parseDocTranslation(await readFile(path.join(root, f), "utf8"), f);
    translations.set(original.slug, { ...translations.get(original.slug), [locale]: tr });
  }
  return { docs, series, translations };
}
