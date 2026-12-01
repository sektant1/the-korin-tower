import assert from "node:assert/strict";
import test from "node:test";
import { forEditor, fromEditor } from "./keystatic-markdoc";

test("a ponte do editor conserva escapes em fórmulas e ignora exemplos de código", () => {
  const original = String.raw`Raio $O + t\,\vec d$ e exemplo ` + "`$a$`." + "\n\n" +
    "$$\n" + String.raw`\left\{ x\, y \right\}` + "\n$$\n\n```md\n$x$\n```";
  const editable = forEditor(original);
  assert.match(editable, /\{% formulaEditor tex="/);
  assert.match(editable, /\{% equacaoEditor tex="/);
  assert.match(editable, /```\w+\n\$x\$\n```/);
  assert.equal(fromEditor(editable), original);
});

test("imagens externas ao editor não viram arquivos gerenciados", () => {
  const original = "![Câmera](./assets/camera.svg)\n\n```md\n![Exemplo](./assets/x.png)\n```";
  const editable = forEditor(original);
  assert.match(editable, /\{% imagemEditor markdown="/);
  assert.match(editable, /```md\n!\[Exemplo\]/);
  assert.equal(fromEditor(editable), original);
});

test("exemplos inline com crases internas voltam sem serem formatados", () => {
  const original = 'Use ```` ```md {% process=false %} ```` neste exemplo.';
  const editable = forEditor(original);
  assert.match(editable, /\{% codigoEditor markdown="/);
  assert.equal(fromEditor(editable), original);
});
