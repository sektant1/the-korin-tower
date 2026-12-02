import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test, type TestContext } from "node:test";
import { readKeystaticTree } from "./keystatic-tree";

async function fixture(t: TestContext) {
  const root = await mkdtemp(join(tmpdir(), "korin-keystatic-"));
  t.after(() => rm(root, { recursive: true, force: true }));

  return {
    root,
    async write(path: string, content = "hello\n") {
      const file = join(root, path);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, content);
    },
  };
}

test("lists only editable content and real files", async (t) => {
  const { root, write } = await fixture(t);
  const editable = [
    "biblioteca/serie/post.md",
    "challenges/c/fizzbuzz/README.en.md",
    "challenges/c/fizzbuzz/README.md",
    "conteudo/mural/novidade.yaml",
  ];
  await Promise.all([...editable, "conteudo/mural/README.md", "conteudo/outra/pagina.yaml",
    "challenges/c/fizzbuzz/tests/README.md", "challenges/c/fizzbuzz/solutions/main.c",
    "biblioteca/assets/image.png", "public/index.md"].map((path) => write(path)));
  await symlink(join(root, "public/index.md"), join(root, "biblioteca/alias.md"));

  const entries = await readKeystaticTree(root);
  assert.deepEqual(entries.filter((entry) => entry.type === "blob").map((entry) => entry.path).sort(), editable);
  assert.ok(entries.some((entry) => entry.type === "tree" && entry.path === "challenges/c/fizzbuzz"));
  assert.equal(entries.find((entry) => entry.path === editable[0])?.sha, "ce013625030ba8dba906f756967f9e9ca394464a");
});

test("reflects edits, additions and deletions on the next read", async (t) => {
  const { root, write } = await fixture(t);
  await write("biblioteca/post.md");
  await write("biblioteca/antigo.md");
  const before = await readKeystaticTree(root);

  await write("biblioteca/post.md", "changed\n");
  await write("biblioteca/novo.md");
  await rm(join(root, "biblioteca/antigo.md"));
  const after = await readKeystaticTree(root);

  for (const path of ["biblioteca", "biblioteca/post.md"]) {
    assert.notEqual(after.find((entry) => entry.path === path)?.sha, before.find((entry) => entry.path === path)?.sha);
  }
  assert.ok(after.some((entry) => entry.path === "biblioteca/novo.md"));
  assert.ok(!after.some((entry) => entry.path === "biblioteca/antigo.md"));
});
