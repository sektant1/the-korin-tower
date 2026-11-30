import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMeta } from "./challenge-loader";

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
