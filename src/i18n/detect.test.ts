import assert from "node:assert/strict";
import { test } from "node:test";
import { detectLocale, parseAcceptLanguage } from "./detect";

test("cookie válido vence país e navegador", () => {
  assert.equal(detectLocale({ cookie: "en", country: "BR", acceptLanguage: "pt-BR" }), "en");
  assert.equal(detectLocale({ cookie: "pt", country: "US", acceptLanguage: "en-US" }), "pt");
});

test("cookie inválido é ignorado", () => {
  assert.equal(detectLocale({ cookie: "fr", country: "BR" }), "pt");
});

test("país: Brasil em português, resto em inglês", () => {
  assert.equal(detectLocale({ country: "BR", acceptLanguage: "en-US" }), "pt");
  assert.equal(detectLocale({ country: "br" }), "pt");
  assert.equal(detectLocale({ country: "US", acceptLanguage: "pt-BR" }), "en");
  assert.equal(detectLocale({ country: "PT" }), "en");
  assert.equal(detectLocale({ country: "DE" }), "en");
});

test("país desconhecido cai no Accept-Language", () => {
  assert.equal(detectLocale({ country: "XX", acceptLanguage: "pt-BR,pt;q=0.9" }), "pt");
  assert.equal(detectLocale({ country: "T1", acceptLanguage: "de-DE,en;q=0.5" }), "en");
  assert.equal(detectLocale({ country: "", acceptLanguage: "pt" }), "pt");
});

test("Accept-Language respeita o peso q e a ordem", () => {
  assert.deepEqual(parseAcceptLanguage("en;q=0.5, pt-BR, *;q=0.1, fr;q=0"), ["pt-br", "en"]);
  assert.equal(detectLocale({ acceptLanguage: "fr-FR,en;q=0.4,pt;q=0.6" }), "pt");
  assert.equal(detectLocale({ acceptLanguage: "ja-JP" }), "en");
});

test("sem nenhum sinal: português", () => {
  assert.equal(detectLocale({}), "pt");
});
