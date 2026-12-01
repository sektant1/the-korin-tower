import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { loadChallenge, parseMeta } from "./challenge-loader";

const fm = (extra: Record<string, unknown> = {}) => ({ title: "FizzBuzz", difficulty: 1, floor: 1, languages: ["c"], ...extra });
const ctx = { categories: new Set(["c"]), floors: 8 };
const defaults = { slug: "fizzbuzz", category: "c" };

test("floor obrigatório", () => {
  const { floor: _, ...sem } = fm();
  assert.throws(() => parseMeta(sem, "challenges/c/fizzbuzz", ctx, defaults), /'floor'/);
});

test("floor acima do número de andares", () => {
  assert.throws(() => parseMeta(fm({ floor: 9 }), "challenges/c/fizzbuzz", ctx, defaults), /'floor' deve ser inteiro de 1 a 8/);
});

test("floor independe da difficulty", () => {
  const meta = parseMeta(fm({ difficulty: 1, floor: 6 }), "challenges/c/fizzbuzz", ctx, defaults);
  assert.equal(meta.floor, 6);
  assert.equal(meta.difficulty, 1);
});

test("checker aceita o formato condicional do Keystatic", () => {
  const checker = { discriminant: "ppm", value: { tolerance: 2, maxBadRatio: 0.01 } };
  assert.deepEqual(parseMeta(fm({ checker }), "desafio", ctx, defaults).checker, { type: "ppm", ...checker.value });
});

/** Desafio mínimo válido num diretório temporário, com `body` no corpo do README. */
function fixture(body: string, extra: Record<string, string> = {}, hints: string[] = []) {
  const root = mkdtempSync(path.join(tmpdir(), "desafio-"));
  const dir = path.join(root, "challenges", "c", "x");
  mkdirSync(path.join(dir, "tests", "public"), { recursive: true });
  const fmHints = hints.length ? `hints:\n${hints.map((h) => `  - ${JSON.stringify(h)}`).join("\n")}\n` : "";
  writeFileSync(path.join(dir, "README.md"), `---\ntitle: X\ndifficulty: 1\nfloor: 1\nlanguages: [c]\n${fmHints}---\n\n${body}\n`);
  writeFileSync(path.join(dir, "template.c"), "int main(void){}\n");
  writeFileSync(path.join(dir, "tests", "public", "1.in"), "1\n");
  writeFileSync(path.join(dir, "tests", "public", "1.out"), "1\n");
  for (const [f, c] of Object.entries(extra)) writeFileSync(path.join(dir, f), c);
  return { root, dir, ctx: { categories: new Set(["c"]), floors: 8 } };
}

test("loadChallenge aceita Markdoc válido, inclusive printf com {%d}", async () => {
  const { root, dir, ctx } = fixture('Some $a+b$.\n\n```c\nprintf("{%d}", x);\n```');
  const c = await loadChallenge(dir, root, ctx);
  assert.equal(c.slug, "x");
});

test("loadChallenge acusa Markdoc inválido no enunciado, nas notas, nas dicas e no README.en", async () => {
  let f = fixture("{% foo %}");
  await assert.rejects(loadChallenge(f.dir, f.root, f.ctx), /challenges\/c\/x\/README\.md: Markdoc inválido \(linha \d+/);
  f = fixture("ok", { "NOTES.md": '{% callout type="tip" %}\nsem fim' });
  await assert.rejects(loadChallenge(f.dir, f.root, f.ctx), /challenges\/c\/x\/NOTES\.md: Markdoc inválido/);
  f = fixture("ok", {}, ["{% foo %}"]);
  await assert.rejects(loadChallenge(f.dir, f.root, f.ctx), /challenges\/c\/x\/README\.md \(dica 1\): Markdoc inválido/);
  f = fixture("ok", { "README.en.md": "---\ntitle: X\n---\n\n```md\n{% foo %}\n```\n" });
  await assert.rejects(loadChallenge(f.dir, f.root, f.ctx), /challenges\/c\/x\/README\.en\.md: Markdoc inválido/);
});
