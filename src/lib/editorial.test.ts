import assert from "node:assert/strict";
import test from "node:test";
import { parseFato, parseMural } from "./editorial";
import { loadEditorial } from "./editorial-load";

test("mural ordena por data decrescente e depois por id", () => {
  const items = [
    { id: "b", file: "b.yml", data: { data: "2026-11-30", pt: "B" } },
    { id: "c", file: "c.yml", data: { data: "2026-11-29", pt: "C" } },
    { id: "a", file: "a.yml", data: { data: "2026-11-30", pt: "A" } },
  ];
  assert.deepEqual(parseMural(items).map(({ text }) => text.pt), ["A", "B", "C"]);
});

test("data inexistente cita o arquivo do mural", () => {
  assert.throws(() => parseMural([{ id: "a", file: "a.yml", data: { data: "2026-02-30", pt: "A" } }]), /a\.yml.*AAAA-MM-DD/);
});

test("inglês vazio usa português", () => {
  const [item] = parseMural([{ id: "a", file: "a.yml", data: { data: "2026-02-28", pt: "A", en: "" } }]);
  assert.equal(item.text.en, "A");
});

test("fato com Markdoc inválido cita o arquivo", () => {
  assert.throws(() => parseFato({ file: "fato.yml", data: { pt: "{% invalido /%}" } }), /fato\.yml.*Markdoc/);
});

test("mural e fatos do repositório são válidos", async () => {
  await assert.doesNotReject(loadEditorial(process.cwd()));
});
