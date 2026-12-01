import assert from "node:assert/strict";
import test from "node:test";

test("mural ordena por data decrescente e depois por id", async () => {
  const { parseMural } = await import("./editorial");
  const items = [
    { id: "b", file: "b.yml", data: { data: "2026-11-30", pt: "B" } },
    { id: "c", file: "c.yml", data: { data: "2026-11-29", pt: "C" } },
    { id: "a", file: "a.yml", data: { data: "2026-11-30", pt: "A" } },
  ];
  assert.deepEqual(parseMural(items).map(({ text }) => text.pt), ["A", "B", "C"]);
});

test("data inexistente cita o arquivo do mural", async () => {
  const { parseMural } = await import("./editorial");
  assert.throws(() => parseMural([{ id: "a", file: "a.yml", data: { data: "2026-02-30", pt: "A" } }]), /a\.yml.*AAAA-MM-DD/);
});

test("inglês vazio usa português", async () => {
  const { parseMural } = await import("./editorial");
  const [item] = parseMural([{ id: "a", file: "a.yml", data: { data: "2026-02-28", pt: "A", en: "" } }]);
  assert.equal(item.text.en, "A");
});

test("fato com Markdoc inválido cita o arquivo", async () => {
  const { parseFato } = await import("./editorial");
  assert.throws(() => parseFato({ file: "fato.yml", data: { pt: "{% invalido /%}" } }), /fato\.yml.*Markdoc/);
});

test("repositório real tem 11 itens no mural e 9 fatos", async () => {
  const { loadEditorial } = await import("./editorial-load");
  const { mural, fatos } = await loadEditorial(process.cwd());
  assert.equal(mural.length, 11);
  assert.equal(fatos.length, 9);
});
