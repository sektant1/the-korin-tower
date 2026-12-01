import assert from "node:assert/strict";
import test from "node:test";
import { createReader } from "@keystatic/core/reader";
import config from "../../keystatic.config";
import { loadAll } from "./challenge-loader";
import { loadLibrary } from "./biblioteca/load";
import { readYamlDir } from "./catalogo-load";

const root = process.cwd();
const { collections } = createReader(root, config);

test("Keystatic abre todo o conteúdo YAML versionado", async () => {
  for (const name of ["andares", "categorias", "trilhas", "series", "mural", "fatos"] as const) {
    const items = await readYamlDir(root, `conteudo/${name}`);
    for (const { id } of items) await collections[name].readOrThrow(id);
  }
});

test("Keystatic abre os READMEs sem incluir notas ou trocar o slug", async () => {
  const { challenges } = await loadAll(root);
  assert.ok(challenges.length);
  for (const { sourceDir, translations } of challenges) {
    const slug = sourceDir.slice("challenges/".length);
    await (await collections.desafios.readOrThrow(slug)).body();
    if (translations.en) await (await collections.desafiosEn.readOrThrow(slug)).body();
  }
});

test("Keystatic abre os posts do catálogo pelos caminhos existentes", async () => {
  const { docs, translations } = await loadLibrary();
  const slugs = await collections.posts.list();
  const expected = docs.flatMap(({ file, slug }) => {
    const path = file.slice(0, -3);
    return translations.get(slug)?.en ? [path, `${path}.en`] : [path];
  });
  assert.deepEqual(slugs, expected.sort());
  for (const slug of slugs) await (await collections.posts.readOrThrow(slug)).body();
});
