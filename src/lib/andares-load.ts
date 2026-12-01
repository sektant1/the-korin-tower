// Lê o Registro de Andares do disco. Separado de andares.ts (puro) para seed, verify e servidor.
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { AndarError, parseAndares, type Andar } from "./andares";

/**
 * @param opts.checkImages confere se cada imagem existe em public/ (seed e verify). O servidor
 *   desliga: na Vercel o public/ vai para o CDN e não existe no disco da função.
 */
export async function loadAndares(repoRoot: string, opts: { checkImages?: boolean } = {}): Promise<Andar[]> {
  const dir = path.join(repoRoot, "conteudo", "andares");
  if (!existsSync(dir)) throw new AndarError("conteudo/andares/ não existe: a Torre precisa de ao menos um andar");
  const names = (await readdir(dir)).filter((f) => /\.ya?ml$/.test(f)).sort();
  if (!names.length) throw new AndarError("conteudo/andares/ está vazio: a Torre precisa de ao menos um andar");
  const andares = parseAndares(await Promise.all(names.map(async (file) => ({ file, raw: await readFile(path.join(dir, file), "utf8") }))));
  if (opts.checkImages === false) return andares;
  for (const a of andares) {
    if (!existsSync(path.join(repoRoot, "public", a.imagem))) {
      const file = names.find((name) => name.replace(/\.ya?ml$/, "") === a.slug);
      throw new AndarError(`conteudo/andares/${file}: imagem public${a.imagem} não existe`);
    }
  }
  return andares;
}
