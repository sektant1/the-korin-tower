import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test, { type TestContext } from "node:test";
import { loadAll, loadCategories, loadTracks } from "./challenge-loader";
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

test("a ordem das categorias não depende do nome do arquivo", async (t) => {
  const root = await fixture(t, "conteudo/categorias", {
    "a.yaml": "name: A\norder: 2",
    "b.yaml": "name: B\norder: 1",
  });
  assert.deepEqual((await loadCategories(root)).map(({ id }) => id), ["b", "a"]);
});

test("a ordem das trilhas não depende do nome do arquivo", async (t) => {
  const root = await fixture(t, "conteudo/trilhas", {
    "a.yaml": "title: A\norder: 2\nsteps: [x]",
    "b.yaml": "title: B\norder: 1\nsteps: [x]",
  });
  const { tracks, errors } = await loadTracks(root, new Map([["x", "stdio"]]));
  assert.deepEqual(errors, []);
  assert.deepEqual(tracks.map(({ id }) => id), ["b", "a"]);
});

test("o catálogo do repositório é válido", async () => {
  const { errors } = await loadAll(process.cwd());
  assert.deepEqual(errors, []);
});
