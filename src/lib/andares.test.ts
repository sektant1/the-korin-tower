import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { AndarError, andarScene, andaresEmObras, parseAndares, pickScene, viewAndares } from "./andares";
import { loadAndares } from "./andares-load";

const yml = (file: string, raw: string) => ({ file, raw });
const andar = (ordem: number, extra = "") => `nome: Andar ${ordem}\nordem: ${ordem}\nimagem: /andares/${ordem}.jpg\n${extra}`;

test("parseAndares ordena pela ordem e numera 1..N", () => {
  const out = parseAndares([yml("b.yml", andar(2)), yml("a.yml", andar(1, "foco: center 60%\n"))]);
  assert.deepEqual(
    out.map((a) => [a.n, a.slug, a.foco]),
    [
      [1, "a", "center 60%"],
      [2, "b", "center"],
    ],
  );
});

test("ordem com buraco é erro", () => {
  assert.throws(() => parseAndares([yml("a.yml", andar(1)), yml("b.yml", andar(2)), yml("d.yml", andar(4))]), /conteudo\/andares\/d\.yml.*ordem/);
});

test("ordem repetida é erro", () => {
  assert.throws(() => parseAndares([yml("a.yml", andar(1)), yml("b.yml", andar(1))]), /conteudo\/andares\/b\.yml.*ordem/);
});

test("nome obrigatório", () => {
  assert.throws(() => parseAndares([yml("a.yml", "ordem: 1\nimagem: /andares/1.jpg\n")]), /conteudo\/andares\/a\.yml.*nome/);
});

test("imagem precisa começar com /andares/", () => {
  assert.throws(() => parseAndares([yml("a.yml", "nome: A\nordem: 1\nimagem: /outra/1.jpg\n")]), /conteudo\/andares\/a\.yml.*imagem/);
});

test("slug vem do nome do arquivo e precisa ser válido", () => {
  assert.throws(() => parseAndares([yml("Kame House.yml", andar(1))]), /slug/);
});

test("viewAndares em inglês usa en.nome e cai no pt sem tradução", () => {
  const all = parseAndares([yml("a.yml", andar(1, "en:\n  nome: Floor One\n")), yml("b.yml", andar(2))]);
  assert.deepEqual(
    viewAndares(all, "en").map((a) => a.nome),
    ["Floor One", "Andar 2"],
  );
  assert.deepEqual(
    viewAndares(all, "pt").map((a) => a.nome),
    ["Andar 1", "Andar 2"],
  );
});

test("andar com tradução vazia do Keystatic mantém o nome em português", () => {
  const all = parseAndares([yml("a.yml", andar(1, 'en:\n  nome: ""\n'))]);
  assert.equal(viewAndares(all, "en")[0].nome, "Andar 1");
});

test("andarScene monta o estilo do fundo", () => {
  assert.deepEqual(andarScene({ imagem: "/andares/1.jpg", foco: "center 60%" }), {
    backgroundImage: "url(/andares/1.jpg)",
    backgroundPosition: "center 60%",
  });
});

test("pickScene é estável e fica em 1..total", () => {
  assert.equal(pickScene("bastidores", 8), pickScene("bastidores", 8));
  for (let i = 0; i < 50; i++) {
    const n = pickScene(`chave-${i}`, 8);
    assert.ok(n >= 1 && n <= 8, `${n}`);
  }
  // Mesmo algoritmo do sorteio antigo da Biblioteca: os cenários dos posts não mudam.
  let h = 0;
  for (const ch of "bastidores") h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  assert.equal(pickScene("bastidores", 8), (h % 8) + 1);
});

test("loadAndares falha se a imagem não existe", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "andares-"));
  mkdirSync(path.join(root, "conteudo", "andares"), { recursive: true });
  writeFileSync(path.join(root, "conteudo", "andares", "x.yml"), "nome: X\nordem: 1\nimagem: /andares/x.jpg\n");
  await assert.rejects(loadAndares(root), /public\/andares\/x\.jpg/);
});

test("loadAndares lê o repositório real", async () => {
  await assert.doesNotReject(loadAndares(process.cwd()));
});

test("emObras é opcional, padrão false, e precisa ser booleano", () => {
  const [a, b] = parseAndares([yml("a.yml", andar(1)), yml("b.yml", andar(2, "emObras: true\n"))]);
  assert.equal(a.emObras, false);
  assert.equal(b.emObras, true);
  assert.equal(viewAndares([a, b], "pt")[1].emObras, true);
  assert.throws(() => parseAndares([yml("a.yml", andar(1, "emObras: sim\n"))]), /conteudo\/andares\/a\.yml.*emObras/);
});

test("andaresEmObras lista os números marcados", () => {
  const all = parseAndares([yml("a.yml", andar(1)), yml("b.yml", andar(2, "emObras: true\n")), yml("c.yml", andar(3, "emObras: true\n"))]);
  assert.deepEqual(andaresEmObras(all), [2, 3]);
});

test("YAML inválido vira AndarError com o nome do arquivo", () => {
  assert.throws(() => parseAndares([yml("quebrado.yml", "nome: [A\nordem: 1\n")]), (e: Error) => e.name === "Error" && /conteudo\/andares\/quebrado\.yml: YAML inválido/.test(e.message) && e instanceof AndarError);
});
