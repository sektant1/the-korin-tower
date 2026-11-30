// Os catálogos precisam andar juntos: mesmas chaves e mesmos parâmetros ICU.
import assert from "node:assert/strict";
import { test } from "node:test";
import en from "./messages/en.json" with { type: "json" };
import pt from "./messages/pt.json" with { type: "json" };

type Tree = { [k: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  for (const [k, v] of Object.entries(tree)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") out.set(key, v);
    else for (const [kk, vv] of flatten(v, key)) out.set(kk, vv);
  }
  return out;
}

/** Nomes dos argumentos ICU de primeiro nível ({n}, {n, plural, ...}) e das tags <b>...</b>. */
function params(msg: string): string[] {
  const names = new Set<string>();
  let depth = 0;
  for (let i = 0; i < msg.length; i++) {
    const c = msg[i];
    if (c === "'") {
      const end = msg.indexOf("'", i + 1);
      if (end > i + 1) i = end; // texto escapado
    } else if (c === "{") {
      if (depth === 0) {
        const m = /^\{\s*([A-Za-z0-9_]+)/.exec(msg.slice(i));
        if (m) names.add(m[1]);
      }
      depth++;
    } else if (c === "}") depth--;
  }
  for (const m of msg.matchAll(/<([A-Za-z0-9_]+)>/g)) names.add(`<${m[1]}>`);
  return [...names].sort();
}

const ptFlat = flatten(pt as Tree);
const enFlat = flatten(en as Tree);

test("en.json tem exatamente as chaves de pt.json", () => {
  const missing = [...ptFlat.keys()].filter((k) => !enFlat.has(k));
  const extra = [...enFlat.keys()].filter((k) => !ptFlat.has(k));
  assert.deepEqual({ missing, extra }, { missing: [], extra: [] });
});

test("cada mensagem usa os mesmos parâmetros nos dois idiomas", () => {
  const diff: string[] = [];
  for (const [k, v] of ptFlat) {
    const other = enFlat.get(k);
    if (other !== undefined && params(v).join() !== params(other).join()) diff.push(`${k}: ${params(v)} != ${params(other)}`);
  }
  assert.deepEqual(diff, []);
});

test("nenhuma mensagem vazia", () => {
  const empty = [...ptFlat, ...enFlat].filter(([, v]) => !v.trim()).map(([k]) => k);
  assert.deepEqual(empty, []);
});

test("toda conquista tem nome e descrição nos catálogos", async () => {
  const { ACHIEVEMENTS } = await import("../lib/achievements");
  const missing = ACHIEVEMENTS.map((a) => a.id).filter((id) => !ptFlat.has(`achievements.items.${id}.name`) || !ptFlat.has(`achievements.items.${id}.description`));
  assert.deepEqual(missing, []);
});

test("toda mensagem compila e formata (sintaxe ICU, plurais, tags)", async () => {
  const { createTranslator } = await import("use-intl/core");
  const errors: string[] = [];
  for (const [locale, messages, flat] of [["pt", pt, ptFlat], ["en", en, enFlat]] as const) {
    const t = createTranslator({ locale, messages: messages as never, onError: (e) => errors.push(`${locale}: ${e.message}`) });
    for (const [key, msg] of flat) {
      const values: Record<string, unknown> = {};
      for (const p of params(msg)) {
        if (p.startsWith("<")) values[p.slice(1, -1)] = (chunks: string) => chunks;
        else values[p] = 1;
      }
      (t.markup as (k: string, v: unknown) => string)(key, values);
    }
  }
  assert.deepEqual(errors, []);
});
