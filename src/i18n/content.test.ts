import assert from "node:assert/strict";
import { test } from "node:test";
import { localize, withChallengeTranslation } from "./content";

test("localize: pt devolve o original", () => {
  const base = { name: "Sistemas", description: "Alocadores" };
  assert.equal(localize(base, { en: { name: "Systems" } }, "pt", ["name", "description"]), base);
});

test("localize: en sobrescreve só o que foi traduzido", () => {
  const base = { name: "Sistemas", description: "Alocadores" };
  assert.deepEqual(localize(base, { en: { name: "Systems", description: "" } }, "en", ["name", "description"]), {
    name: "Systems",
    description: "Alocadores",
  });
});

test("localize: traduções ausentes ou malformadas caem no pt", () => {
  const base = { title: "Trilha" };
  assert.equal(localize(base, {}, "en", ["title"]), base);
  assert.equal(localize(base, null, "en", ["title"]), base);
  assert.equal(localize(base, { en: "x" }, "en", ["title"]), base);
});

test("withChallengeTranslation: aplica título, enunciado e dicas; não inventa campos", () => {
  const base = { slug: "fizzbuzz", title: "FizzBuzz pt", statement: "pt", notes: "notas", hints: ["a"] };
  const out = withChallengeTranslation(base, [{ title: "FizzBuzz", statement: "en", notes: null, hints: ["b"] }]);
  assert.deepEqual(out, { slug: "fizzbuzz", title: "FizzBuzz", statement: "en", notes: "notas", hints: ["b"] });
  const summary = withChallengeTranslation({ slug: "x", title: "pt" }, [{ title: "en" }]);
  assert.deepEqual(summary, { slug: "x", title: "en" });
  assert.equal(withChallengeTranslation(base, []), base);
});
