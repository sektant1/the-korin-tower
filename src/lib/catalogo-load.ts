import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import YAML from "yaml";

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const blank = (v: unknown) => v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);

export function catalogOrder(data: Record<string, unknown>): number {
  return typeof data.order === "number" && Number.isFinite(data.order) ? data.order : 0;
}

export async function readYamlDir(repoRoot: string, dir: string) {
  const entries = await readdir(path.join(repoRoot, dir), { withFileTypes: true }).catch((error) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  const items = await Promise.all(entries.filter((entry) => entry.isFile() && /\.ya?ml$/.test(entry.name)).map(async (entry) => {
    const id = entry.name.replace(/\.ya?ml$/, "");
    const file = path.join(dir, entry.name);
    if (!SLUG_RE.test(id)) throw new Error(`${file}: slug inválido '${id}'`);
    let data: unknown;
    try {
      data = YAML.parse(await readFile(path.join(repoRoot, file), "utf8"));
    } catch (error) {
      throw new Error(`${file}: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error(`${file}: esperado um objeto YAML`);
    return { id, file, data: data as Record<string, unknown> };
  }));
  const ids = new Set<string>();
  for (const item of items) {
    if (ids.has(item.id)) throw new Error(`${item.file}: id repetido '${item.id}'`);
    ids.add(item.id);
  }
  return items.sort((a, b) => catalogOrder(a.data) - catalogOrder(b.data) || a.id.localeCompare(b.id));
}

export function readTranslation(en: unknown, field: "name" | "title", file: string) {
  if (blank(en)) return undefined;
  if (!en || typeof en !== "object" || Array.isArray(en)) throw new Error(`${file}: 'en' precisa de '${field}'`);
  const value = en as Record<string, unknown>;
  const title = value[field];
  if (blank(title) && blank(value.description)) return undefined;
  if (typeof title !== "string" || !title.trim()) throw new Error(`${file}: 'en' precisa de '${field}'`);
  return { title: title.trim(), description: String(value.description ?? "").trim() };
}
