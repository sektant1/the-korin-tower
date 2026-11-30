import assert from "node:assert/strict";
import { test } from "node:test";
import { currentFloor, floorCount, floors, isOpen, lockInfo, nextStep, tracksDone, type TowerData } from "./tower";
import type { AndarView } from "./andares";

// A dificuldade não decide o andar: todo desafio da fixture tem dificuldade 1.
const ch = (slug: string, floor: number, kind: "stdio" | "shader" = "stdio") => ({ slug, title: slug, difficulty: 1, floor, kind, categoryId: "c", categoryName: "C" });
const andares = (n: number): AndarView[] => Array.from({ length: n }, (_, i) => ({ n: i + 1, nome: `Andar ${i + 1}`, imagem: `/andares/${i + 1}.jpg`, foco: "center", emObras: false }));
const data: TowerData = {
  challenges: [
    ch("a1", 1), ch("b1", 1), ch("s1", 1, "shader"),
    ch("a2", 2), ch("b2", 2), ch("c2", 2),
    ch("a3", 3), ch("b3", 3),
    ch("a4", 4),
  ],
  tracks: [{ id: "t", title: "T", steps: ["a1", "a3"] }],
  daily: "b3",
  andares: andares(5),
};

test("andar 1 aberto, resto trancado; trilha e desafio do dia abrem exceções", () => {
  assert.equal(currentFloor(data, {}), 1);
  assert.ok(isOpen(data, {}, "a1"));
  assert.ok(isOpen(data, {}, "s1"));
  assert.ok(!isOpen(data, {}, "a2"));
  assert.ok(isOpen(data, {}, "b3"), "desafio do dia");
  assert.ok(!isOpen(data, {}, "a3"), "a3 é o 2º passo da trilha; a1 ainda não foi feito");
  assert.ok(isOpen(data, { a1: "solved" }, "a3"), "próximo passo da trilha abre");
  assert.ok(!isOpen(data, { a1: "solved", a3: "solved" }, "a4"), "andar 4 segue trancado: o 2 não foi feito");
});

test("resolver o mínimo do andar abre o de cima; andares abrem em sequência", () => {
  // Na fixture todo andar tem menos que NEED_PER_FLOOR: o mínimo vira "todos".
  // O shader s1 também conta: shader e canvas são julgados pelos frames e pontuam.
  assert.equal(currentFloor(data, { a1: "solved", b1: "solved" }), 1);
  const p = { a1: "solved", b1: "solved", s1: "solved" } as const;
  assert.equal(currentFloor(data, p), 2);
  assert.ok(isOpen(data, p, "c2"));
  // Resolver a3 pela trilha não abre o andar 4 enquanto o 2 não estiver feito.
  const p2 = { ...p, a3: "solved" } as const;
  assert.equal(currentFloor(data, p2), 2);
  assert.deepEqual(lockInfo(data, p2, "a4"), { floor: 4, from: 2, missing: 3, obras: false });
  assert.equal(lockInfo(data, p2, "a1"), null);
});

test("andar com menos desafios que o mínimo abre com todos", () => {
  const p = { a1: "solved", b1: "solved", s1: "solved", a2: "solved", b2: "solved", c2: "solved", a3: "solved", b3: "solved" } as const;
  assert.equal(currentFloor(data, p), 4);
  const f = floors(data, p);
  assert.equal(f[3].missingForNext, 1); // andar 4 tem só 1 com testes: precisa dele para o topo
  assert.equal(currentFloor(data, { ...p, a4: "solved" }), 5);
});

test("próximo passo: continua a trilha começada, senão o andar atual", () => {
  assert.deepEqual(nextStep(data, {}), { slug: "a1", trackId: null, reason: "floor" });
  assert.deepEqual(nextStep(data, { a1: "solved" }), { slug: "a3", trackId: "t", reason: "track" });
  assert.deepEqual(nextStep(data, { a1: "solved", a3: "solved" }), { slug: "b1", trackId: null, reason: "floor" });
  assert.deepEqual(nextStep(data, { a1: "solved" }, { trackId: "t", after: "a1" }), { slug: "a3", trackId: "t", reason: "track" });
});

test("esferas: uma por trilha concluída", () => {
  assert.equal(tracksDone(data, {}), 0);
  assert.equal(tracksDone(data, { a1: "solved", a3: "solved" }), 1);
});

test("trilhas desligadas: jogador novo só tem o andar 1", () => {
  const off: TowerData = { ...data, tracks: [], daily: null };
  for (const c of off.challenges) {
    assert.equal(isOpen(off, {}, c.slug), c.floor === 1, c.slug);
  }
  assert.ok(!isOpen(off, { a1: "solved" }, "a3"), "sem trilha, a3 não vira escada");
  assert.equal(tracksDone(off, {}), 0);
});

test("desafio de dificuldade 1 no andar 6 fica no andar 6", () => {
  const seis: TowerData = { ...data, andares: andares(6), challenges: [...data.challenges, ch("z6", 6)] };
  assert.equal(floorCount(seis), 6);
  const f = floors(seis, {});
  assert.equal(f.length, 6);
  assert.equal(f[5].total, 1);
  assert.equal(f[0].total, 3, "z6 não conta no andar 1 só por ter dificuldade 1");
});

test("o topo é o último andar cadastrado", () => {
  const f = floors(data, {});
  assert.equal(f.length, floorCount(data));
  assert.equal(f[f.length - 1].missingForNext, 0);
});

test("andar em obras não abre, mesmo com desafios, e tranca os de cima", () => {
  const obras: TowerData = { ...data, andares: data.andares.map((a) => (a.n === 2 ? { ...a, emObras: true } : a)) };
  const p = { a1: "solved", b1: "solved", s1: "solved" } as const; // andar 1 completo
  const f = floors(obras, p);
  assert.equal(f[1].open, false, "andar 2 em obras");
  assert.equal(f[1].obras, true);
  assert.equal(f[2].open, false, "andar 3 depende do 2");
  assert.equal(currentFloor(obras, p), 1);
  assert.ok(!isOpen(obras, p, "a2"));
  assert.equal(lockInfo(obras, p, "a2")?.floor, 2);
});

test("andar em obras fecha até a trilha e o desafio do dia, mas não o já resolvido", () => {
  const obras: TowerData = { ...data, daily: "a3", andares: data.andares.map((a) => (a.n === 3 ? { ...a, emObras: true } : a)) };
  assert.ok(!isOpen(obras, { a1: "solved" }, "a3"), "a3 é próximo passo da trilha e desafio do dia, mas o andar está em obras");
  assert.ok(isOpen(obras, { a3: "solved" }, "a3"), "o que já foi resolvido continua acessível");
  assert.equal(nextStep(obras, { a1: "solved" })?.slug !== "a3", true);
});

test("andar vazio continua em obras sem precisar da flag", () => {
  assert.equal(floors(data, {})[4].obras, true, "andar 5 da fixture não tem desafios");
  assert.equal(floors(data, {})[0].obras, false);
});

const comObras = (...ns: number[]): TowerData => ({ ...data, andares: data.andares.map((a) => (ns.includes(a.n) ? { ...a, emObras: true } : a)) });

test("lockInfo: andar 1 em obras não quebra e diz que está em obras", () => {
  assert.deepEqual(lockInfo(comObras(1), {}, "a1"), { floor: 1, from: 1, missing: 0, obras: true });
});

test("lockInfo: andar em obras no caminho é o motivo, nunca 'faltam 0'", () => {
  const full = { a1: "solved", b1: "solved", s1: "solved" } as const;
  assert.deepEqual(lockInfo(comObras(2), full, "a2"), { floor: 2, from: 2, missing: 0, obras: true });
  assert.deepEqual(lockInfo(comObras(2), full, "a4"), { floor: 4, from: 2, missing: 0, obras: true });
});

test("desafio num andar que não existe mais fica fechado, sem quebrar", () => {
  const orfao: TowerData = { ...data, challenges: [...data.challenges, ch("x9", 9)] };
  assert.equal(isOpen(orfao, {}, "x9"), false);
  assert.deepEqual(lockInfo(orfao, {}, "x9"), { floor: 9, from: 9, missing: 0, obras: true });
  assert.equal(floors(orfao, {}).length, 5);
});
