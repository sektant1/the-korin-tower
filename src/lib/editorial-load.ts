import { readYamlDir } from "./catalogo-load";
import { parseFato, parseMural } from "./editorial";

export async function loadEditorial(repoRoot: string) {
  const [news, facts] = await Promise.all([
    readYamlDir(repoRoot, "conteudo/mural"),
    readYamlDir(repoRoot, "conteudo/fatos"),
  ]);
  return { mural: parseMural(news), fatos: facts.map(parseFato) };
}
