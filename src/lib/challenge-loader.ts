// Lê o diretório /challenges (fonte de verdade versionada no git).
// Usado pelo seed e pelo verificador. `parseMeta` também valida desafios criados no painel admin.
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import YAML from "yaml";
import type { CategoryText, ChallengeText, TrackText, Translations } from "../i18n/content";
import { AndarError, type Andar } from "./andares";
import { loadAndares } from "./andares-load";
import { validarConteudo } from "./render";
import { CHALLENGE_KINDS, LANGUAGES, isLanguageId, type Checker, type ChallengeKind, type LanguageId } from "./languages";

export interface LoadedCategory {
  id: string;
  name: string;
  icon: string;
  description: string;
  order: number;
  translations: Translations<CategoryText>;
}

export interface LoadedTest {
  name: string;
  input: string;
  expected: string;
  hidden: boolean;
  order: number;
}

export interface LoadedChallenge {
  slug: string;
  title: string;
  category: string;
  tags: string[];
  difficulty: number;
  /** andar da Torre (1..N do Registro de Andares) */
  floor: number;
  kind: ChallengeKind;
  checker: Checker;
  statement: string;
  notes: string | null;
  hints: string[];
  languages: LanguageId[];
  templates: Partial<Record<LanguageId, string>>;
  solutions: Partial<Record<LanguageId, string>>;
  /** código oculto anexado ao do jogador antes de compilar (driver.<ext>) */
  drivers: Partial<Record<LanguageId, string>>;
  timeLimitMs: number;
  memoryLimitMb: number;
  order: number;
  sourceDir: string; // relativo à raiz do repositório
  tests: LoadedTest[];
  /** README.en.md / NOTES.en.md, quando existem */
  translations: Translations<ChallengeText>;
}

export class ChallengeError extends Error {}

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Texto em Markdoc (enunciado, notas, dicas): erro de sintaxe barra o seed e o verify. */
function checkMarkdoc(source: string, where: string) {
  const errs = validarConteudo(source);
  if (errs.length) throw new ChallengeError(`${where}: Markdoc inválido (${errs.join("; ")})`);
}

async function readOptional(file: string): Promise<string | null> {
  return existsSync(file) ? (await readFile(file, "utf8")).replace(/\r\n/g, "\n") : null;
}

export async function loadCategories(root: string): Promise<LoadedCategory[]> {
  const raw = YAML.parse(await readFile(path.join(root, "categories.yml"), "utf8"));
  if (!Array.isArray(raw)) throw new ChallengeError("categories.yml deve ser uma lista");
  return raw.map((c, i) => {
    if (!c?.id || !SLUG_RE.test(c.id) || !c.name) {
      throw new ChallengeError(`categories.yml item ${i}: precisa de 'id' (slug) e 'name'`);
    }
    const translations: Translations<CategoryText> = {};
    if (c.en !== undefined) {
      if (typeof c.en?.name !== "string" || !c.en.name.trim()) {
        throw new ChallengeError(`categories.yml item ${i} ('${c.id}'): 'en' precisa de 'name'`);
      }
      translations.en = { name: c.en.name.trim(), description: String(c.en.description ?? "").trim() };
    }
    return { id: c.id, name: c.name, icon: c.icon ?? "floppy", description: c.description ?? "", order: i, translations };
  });
}

/**
 * Tradução em inglês de um desafio: README.en.md (frontmatter só com `title` e `hints`;
 * o corpo é o enunciado) e NOTES.en.md. As dicas precisam bater uma a uma com as do pt.
 */
async function loadChallengeEn(dir: string, where: string, ptHints: string[]): Promise<Translations<ChallengeText>> {
  const readme = await readOptional(path.join(dir, "README.en.md"));
  const notes = await readOptional(path.join(dir, "NOTES.en.md"));
  if (readme === null) {
    if (notes !== null) throw new ChallengeError(`${where}: NOTES.en.md sem README.en.md`);
    return {};
  }
  const { data: fm, content } = matter(readme);
  if (typeof fm.title !== "string" || !fm.title.trim()) throw new ChallengeError(`${where}: README.en.md precisa de 'title'`);
  const hints = Array.isArray(fm.hints) ? fm.hints.map(String) : [];
  if (hints.length !== ptHints.length) {
    throw new ChallengeError(`${where}: README.en.md tem ${hints.length} dica(s), README.md tem ${ptHints.length}`);
  }
  if (!content.trim()) throw new ChallengeError(`${where}: README.en.md sem enunciado`);
  checkMarkdoc(content, `${where}/README.en.md`);
  hints.forEach((h, i) => checkMarkdoc(h, `${where}/README.en.md (dica ${i + 1})`));
  if (notes !== null) checkMarkdoc(notes, `${where}/NOTES.en.md`);
  return { en: { title: fm.title.trim(), statement: content.trim(), notes: notes?.trim() ?? null, hints } };
}

function parseChecker(raw: unknown, where: string): Checker {
  if (raw === undefined || raw === "exact") return { type: "exact" };
  if (raw === "ppm") return { type: "ppm", tolerance: 2, maxBadRatio: 0.005 };
  if (typeof raw === "object" && raw && (raw as { type?: string }).type === "ppm") {
    const r = raw as { tolerance?: number; maxBadRatio?: number };
    return { type: "ppm", tolerance: r.tolerance ?? 2, maxBadRatio: r.maxBadRatio ?? 0.005 };
  }
  throw new ChallengeError(`${where}: checker inválido (use 'exact' ou 'ppm')`);
}

async function loadTests(dir: string, hidden: boolean, where: string): Promise<LoadedTest[]> {
  const testDir = path.join(dir, "tests", hidden ? "hidden" : "public");
  if (!existsSync(testDir)) return [];
  const files = (await readdir(testDir)).sort();
  const ins = files.filter((f) => f.endsWith(".in"));
  for (const f of files.filter((f) => f.endsWith(".out"))) {
    if (!ins.includes(f.replace(/\.out$/, ".in"))) throw new ChallengeError(`${where}: ${f} sem .in correspondente`);
  }
  return Promise.all(
    ins.map(async (f, i) => {
      const base = f.replace(/\.in$/, "");
      const expected = await readOptional(path.join(testDir, `${base}.out`));
      if (expected === null) throw new ChallengeError(`${where}: tests/${hidden ? "hidden" : "public"}/${base}.out não existe`);
      return {
        name: base,
        input: (await readFile(path.join(testDir, f), "utf8")).replace(/\r\n/g, "\n"),
        expected,
        hidden,
        order: i,
      };
    }),
  );
}

export type ChallengeMeta = Omit<LoadedChallenge, "statement" | "notes" | "templates" | "solutions" | "drivers" | "sourceDir" | "tests" | "translations">;

function positiveInt(raw: unknown, fallback: number, max: number, field: string, where: string): number {
  const n = raw === undefined || raw === "" ? fallback : Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > max) throw new ChallengeError(`${where}: '${field}' deve ser inteiro de 1 a ${max}`);
  return n;
}

/** Valida os metadados (frontmatter do README.md ou campos do painel admin). */
export function parseMeta(
  fm: Record<string, unknown>,
  where: string,
  ctx: { categories: Set<string>; floors: number },
  defaults: { slug: string; category: string },
): ChallengeMeta {
  const { categories } = ctx;
  const slug = (fm.slug as string | undefined) ?? defaults.slug;
  if (typeof slug !== "string" || !SLUG_RE.test(slug)) throw new ChallengeError(`${where}: slug inválido '${slug}'`);
  if (typeof fm.title !== "string" || !fm.title.trim()) throw new ChallengeError(`${where}: 'title' obrigatório`);
  const category = (fm.category as string | undefined) ?? defaults.category;
  if (!categories.has(category)) throw new ChallengeError(`${where}: categoria '${category}' não está em categories.yml`);
  const difficulty = Number(fm.difficulty);
  if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 5) {
    throw new ChallengeError(`${where}: 'difficulty' deve ser inteiro de 1 a 5`);
  }
  // O andar (Registro de Andares) é independente da dificuldade, que só pesa nos pontos.
  if (fm.floor === undefined) throw new ChallengeError(`${where}: 'floor' obrigatório (o andar da Torre, de 1 a ${ctx.floors})`);
  const floor = positiveInt(fm.floor, 1, ctx.floors, "floor", where);
  const kind = (fm.kind ?? "stdio") as ChallengeKind;
  if (!CHALLENGE_KINDS.includes(kind)) {
    throw new ChallengeError(`${where}: kind '${kind}' não existe mais (só 'stdio'; shader e canvas estão em arquivo/)`);
  }

  const languages: unknown[] = Array.isArray(fm.languages) ? fm.languages : [];
  if (!languages.length) throw new ChallengeError(`${where}: 'languages' deve listar ao menos uma linguagem`);
  for (const l of languages) {
    if (!isLanguageId(l)) throw new ChallengeError(`${where}: linguagem desconhecida '${l}' (veja src/lib/languages.ts)`);
  }
  const langs = [...new Set(languages)] as LanguageId[];

  return {
    slug,
    title: fm.title.trim(),
    category,
    tags: Array.isArray(fm.tags) ? fm.tags.map(String) : [],
    difficulty,
    floor,
    kind,
    checker: parseChecker(fm.checker, where),
    hints: Array.isArray(fm.hints) ? fm.hints.map(String) : [],
    languages: langs,
    // Por teste, calibrado em C (Python ganha 3x, ver TIME_FACTOR). O lote inteiro tem teto de 5 s.
    timeLimitMs: positiveInt(fm.timeLimitMs, 2000, 5000, "timeLimitMs", where),
    memoryLimitMb: positiveInt(fm.memoryLimitMb, 256, 512, "memoryLimitMb", where),
    order: Number.isInteger(Number(fm.order ?? 0)) ? Number(fm.order ?? 0) : 0,
  };
}

export async function loadChallenge(dir: string, repoRoot: string, ctx: { categories: Set<string>; floors: number }): Promise<LoadedChallenge> {
  const where = path.relative(repoRoot, dir).replaceAll("\\", "/");
  const readme = await readOptional(path.join(dir, "README.md"));
  if (readme === null) throw new ChallengeError(`${where}: falta README.md`);
  const { data: fm, content } = matter(readme);
  const meta = parseMeta(fm, where, ctx, { slug: path.basename(dir), category: path.basename(path.dirname(dir)) });
  const { languages: langs } = meta;
  checkMarkdoc(content, `${where}/README.md`);
  meta.hints.forEach((h, i) => checkMarkdoc(h, `${where}/README.md (dica ${i + 1})`));
  const notes = (await readOptional(path.join(dir, "NOTES.md")))?.trim() ?? null;
  if (notes !== null) checkMarkdoc(notes, `${where}/NOTES.md`);

  const templates: Partial<Record<LanguageId, string>> = {};
  const solutions: Partial<Record<LanguageId, string>> = {};
  const drivers: Partial<Record<LanguageId, string>> = {};
  for (const l of langs) {
    const ext = LANGUAGES[l].ext;
    const t = await readOptional(path.join(dir, `template.${ext}`));
    if (t === null) throw new ChallengeError(`${where}: falta template.${ext}`);
    templates[l] = t;
    const s = await readOptional(path.join(dir, `solution.${ext}`));
    if (s !== null) solutions[l] = s;
    const d = await readOptional(path.join(dir, `driver.${ext}`));
    if (d !== null) drivers[l] = d;
  }

  const tests = [...(await loadTests(dir, false, where)), ...(await loadTests(dir, true, where))];
  if (!tests.length) throw new ChallengeError(`${where}: o desafio precisa de testes em tests/public ou tests/hidden`);

  return {
    ...meta,
    statement: content.trim(),
    notes,
    templates,
    solutions,
    drivers,
    sourceDir: where,
    tests,
    translations: await loadChallengeEn(dir, where, meta.hints),
  };
}

export interface LoadedTrack {
  id: string;
  title: string;
  description: string;
  steps: string[]; // slugs, na ordem
  order: number;
  translations: Translations<TrackText>;
}

/**
 * Trilhas: challenges/tracks.yml, uma lista de { id, title, description, steps }.
 * @param kinds slug -> tipo de cada desafio existente
 */
export async function loadTracks(root: string, kinds: Map<string, ChallengeKind>): Promise<{ tracks: LoadedTrack[]; errors: string[] }> {
  const raw = await readOptional(path.join(root, "tracks.yml"));
  if (raw === null) return { tracks: [], errors: [] };
  const list = YAML.parse(raw) ?? [];
  if (!Array.isArray(list)) return { tracks: [], errors: ["tracks.yml deve ser uma lista"] };
  const tracks: LoadedTrack[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  list.forEach((t, i) => {
    const where = `tracks.yml item ${i}${t?.id ? ` (${t.id})` : ""}`;
    if (typeof t?.id !== "string" || !SLUG_RE.test(t.id) || typeof t.title !== "string" || !t.title.trim()) {
      return errors.push(`${where}: precisa de 'id' (slug) e 'title'`);
    }
    if (seen.has(t.id)) return errors.push(`${where}: id repetido`);
    seen.add(t.id);
    const steps: string[] = Array.isArray(t.steps) ? t.steps.map(String) : [];
    if (!steps.length) return errors.push(`${where}: 'steps' deve listar ao menos um desafio`);
    if (new Set(steps).size !== steps.length) return errors.push(`${where}: desafio repetido em 'steps'`);
    const missing = steps.filter((s) => !kinds.has(s));
    if (missing.length) return errors.push(`${where}: desafio(s) inexistente(s): ${missing.join(", ")}`);
    const translations: Translations<TrackText> = {};
    if (t.en !== undefined) {
      if (typeof t.en?.title !== "string" || !t.en.title.trim()) return errors.push(`${where}: 'en' precisa de 'title'`);
      translations.en = { title: t.en.title.trim(), description: String(t.en.description ?? "").trim() };
    }
    tracks.push({ id: t.id, title: t.title.trim(), description: String(t.description ?? "").trim(), steps, order: i, translations });
  });
  return { tracks, errors };
}

/** Desafios ficam em challenges/<categoria>/<slug>/README.md */
export async function loadAll(repoRoot: string) {
  const root = path.join(repoRoot, "challenges");
  const categories = await loadCategories(root);
  const catIds = new Set(categories.map((c) => c.id));
  const challenges: LoadedChallenge[] = [];
  const errors: string[] = [];
  let andares: Andar[] = [];
  try {
    andares = await loadAndares(repoRoot);
  } catch (e) {
    if (!(e instanceof AndarError)) throw e;
    // Sem andares válidos não dá para conferir o `floor` de ninguém: para por aqui.
    return { andares, categories, challenges, tracks: [], errors: [e.message] };
  }
  const ctx = { categories: catIds, floors: andares.length };
  for (const cat of await readdir(root, { withFileTypes: true })) {
    if (!cat.isDirectory()) continue;
    for (const ch of await readdir(path.join(root, cat.name), { withFileTypes: true })) {
      if (!ch.isDirectory()) continue;
      try {
        challenges.push(await loadChallenge(path.join(root, cat.name, ch.name), repoRoot, ctx));
      } catch (e) {
        if (!(e instanceof ChallengeError)) throw e;
        errors.push(e.message);
      }
    }
  }
  const seen = new Map<string, string>();
  for (const c of challenges) {
    if (seen.has(c.slug)) errors.push(`slug duplicado '${c.slug}': ${seen.get(c.slug)} e ${c.sourceDir}`);
    seen.set(c.slug, c.sourceDir);
  }
  const { tracks, errors: trackErrors } = await loadTracks(root, new Map(challenges.map((c) => [c.slug, c.kind])));
  errors.push(...trackErrors);
  return { andares, categories, challenges, tracks, errors };
}
