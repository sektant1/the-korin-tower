import { createHash } from "node:crypto";
import type { Dirent } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

type TreeEntry = {
  path: string;
  sha: string;
} & ({ type: "tree"; mode: "040000" } | { type: "blob"; mode: "100644" });

const collections = new Set(["andares", "categorias", "trilhas", "series", "mural", "fatos"]);

function digest(type: "tree" | "blob", bytes: Buffer) {
  return createHash("sha1").update(`${type} ${bytes.length}\0`).update(bytes).digest("hex");
}

function isEditable(path: string, entry: Dirent) {
  const [section, collection, slug, file] = path.split("/");
  if (entry.name.startsWith(".")) return false;
  if (entry.isDirectory()) {
    if (section === "biblioteca") return collection !== "assets" && entry.name !== "node_modules";
    if (section === "conteudo") return !collection || (!slug && collections.has(collection));
    return section === "challenges" && !file;
  }
  if (!entry.isFile()) return false;
  if (section === "biblioteca") return !!collection && path.endsWith(".md");
  if (section === "conteudo") return collections.has(collection) && !!slug && !file && path.endsWith(".yaml");
  return section === "challenges" && (file === "README.md" || file === "README.en.md");
}

export async function readKeystaticTree(root: string): Promise<TreeEntry[]> {
  async function visit(directory: string): Promise<TreeEntry[]> {
    const entries = await readdir(join(root, directory), { withFileTypes: true });
    const children = await Promise.all(entries.map(async (entry): Promise<TreeEntry[]> => {
      const path = directory ? `${directory}/${entry.name}` : entry.name;
      if (!isEditable(path, entry)) return [];
      if (entry.isFile()) {
        const sha = digest("blob", await readFile(join(root, path)));
        return [{ path, sha, type: "blob", mode: "100644" }];
      }
      return visit(path);
    }));
    const branches = children.filter((branch) => branch.length > 0);
    if (!directory || branches.length === 0) return branches.flat();

    const tree = Buffer.concat(branches
      .map(([entry]) => {
        const name = entry.path.slice(directory.length + 1);
        const key = entry.type === "tree" ? `${name}/` : name;
        const mode = entry.type === "tree" ? "40000" : entry.mode;
        return { key, data: Buffer.concat([Buffer.from(`${mode} ${name}\0`), Buffer.from(entry.sha, "hex")]) };
      })
      .sort((a, b) => Buffer.compare(Buffer.from(a.key), Buffer.from(b.key)))
      .map(({ data }) => data));
    return [{ path: directory, sha: digest("tree", tree), type: "tree", mode: "040000" }, ...branches.flat()];
  }

  return visit("");
}
