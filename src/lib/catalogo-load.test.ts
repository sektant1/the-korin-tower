import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test, { type TestContext } from "node:test";
import { loadAll, loadCategories } from "./challenge-loader";
import { readYamlDir } from "./catalogo-load";

async function fixture(t: TestContext, dir: string, files: Record<string, string>) {
  const root = await mkdtemp(path.join(os.tmpdir(), "korin-catalogo-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, dir), { recursive: true });
  await Promise.all(Object.entries(files).map(([file, data]) => writeFile(path.join(root, dir, file), data)));
  return root;
}

test("ordena por order e usa o nome do arquivo como id", async (t) => {
  const root = await fixture(t, "items", { "a.yml": "order: 10", "b.yml": "order: 2", "c.yml": "order: 2" });
  assert.deepEqual((await readYamlDir(root, "items")).map(({ id }) => id), ["b", "c", "a"]);
});

test("YAML inválido cita o arquivo", async (t) => {
  const root = await fixture(t, "items", { "quebrado.yml": "order: [" });
  await assert.rejects(readYamlDir(root, "items"), /quebrado\.yml/);
});

test("categoria com nome em inglês vazio não tem tradução", async (t) => {
  const root = await fixture(t, "conteudo/categorias", { "c.yml": `name: C\norder: 1\nen:\n  name: ""` });
  const [category] = await loadCategories(root);
  assert.equal(category.translations.en, undefined);
});

test("categorias reais mantêm a ordem do menu", async () => {
  assert.deepEqual((await loadCategories(process.cwd())).map(({ id }) => id),
    ["c", "cpp", "rust", "grafica-3d", "sistemas", "algoritmos", "leetcode"]);
});

test("trilhas reais mantêm a ordem do menu", async () => {
  const { tracks, errors } = await loadAll(process.cwd());
  assert.deepEqual(errors, []);
  assert.deepEqual(tracks.map(({ id }) => id), ["primeiros-passos-em-c", "estruturas-na-unha", "algoritmos-classicos",
    "por-dentro-da-maquina", "escreva-seu-malloc", "maratona-de-entrevista"]);
});
