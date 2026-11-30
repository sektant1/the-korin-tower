// A Torre: regras de progressão, puras e compartilhadas entre servidor e navegador.
//
//   - Os andares vêm do Registro de Andares (conteudo/andares); cada desafio diz o seu
//     (`floor`), independente da dificuldade. Um andar sem desafios está em obras: não
//     abre o de cima nem conta como alcançado. Andar marcado `emObras` no Registro também
//     não abre (mesmo com desafios), e seus desafios ficam fechados até para trilha e
//     desafio do dia; só o que o jogador já resolveu continua acessível.
//   - O andar 1 está sempre aberto. O andar N+1 abre quando você resolve NEED_PER_FLOOR desafios
//     com testes do andar N (ou todos, se o andar tem menos que isso).
//   - Trilhas são escadas: o próximo passo de uma trilha em andamento abre mesmo
//     que o andar dele ainda esteja trancado. O desafio do dia também abre sempre.
//   - Só desafios com testes (stdio) têm "resolvido" e contam para subir. Shader e
//     canvas são passos livres: seguem o andar, mas não contam.
//   - Esferas do Dragão: uma por trilha concluída.
//
// O progresso vem da conta (logado) ou do localStorage (convidado): o formato é o mesmo.

import type { AndarView } from "./andares";

export const NEED_PER_FLOOR = 5;

export type ProgressMap = Record<string, "solved" | "gaveup" | undefined>;

export interface TowerChallenge {
  slug: string;
  title: string;
  difficulty: number;
  /** andar do Registro (1..N) */
  floor: number;
  kind: "stdio" | "shader" | "canvas";
  categoryId: string;
  categoryName: string;
}

export interface TowerTrack {
  id: string;
  title: string;
  steps: string[];
}

export interface TowerData {
  challenges: TowerChallenge[];
  tracks: TowerTrack[];
  /** slug do desafio do dia, se houver */
  daily: string | null;
  /** andares do Registro, já no idioma da página */
  andares: AndarView[];
}

export interface FloorStatus {
  n: number;
  open: boolean;
  /** desafios no andar (todos os tipos) */
  total: number;
  /** desafios com testes */
  scored: number;
  /** resolvidos entre os com testes */
  solved: number;
  /** quantos ainda faltam resolver aqui para abrir o andar de cima (0 = já abriu, é o topo ou está em obras) */
  missingForNext: number;
  /** em obras: marcado no Registro (`emObras`) ou ainda sem desafios */
  obras: boolean;
}

export const floorOf = (c: Pick<TowerChallenge, "floor">) => c.floor;
/** Quantos andares a Torre tem (o último é o topo). */
export const floorCount = (data: Pick<TowerData, "andares">) => data.andares.length;
// stdio pelos testes; shader e canvas pelos frames que o navegador captura. Todos pontuam.
export const isScored = (c: Pick<TowerChallenge, "kind">) => c.kind === "stdio" || c.kind === "shader" || c.kind === "canvas";
const solved = (p: ProgressMap, slug: string) => p[slug] === "solved";

/** Quantos resolvidos o andar precisa para abrir o de cima. */
function needOn(data: TowerData, n: number): number {
  const scored = data.challenges.filter((c) => floorOf(c) === n && isScored(c)).length;
  return Math.min(NEED_PER_FLOOR, scored);
}

export function floors(data: TowerData, progress: ProgressMap): FloorStatus[] {
  const out: FloorStatus[] = [];
  let open = true;
  const top = floorCount(data);
  for (let n = 1; n <= top; n++) {
    const here = data.challenges.filter((c) => floorOf(c) === n);
    const scored = here.filter(isScored);
    const done = scored.filter((c) => solved(progress, c.slug)).length;
    const need = needOn(data, n);
    const marked = data.andares[n - 1]?.emObras === true;
    out.push({
      n,
      open: open && !marked,
      total: here.length,
      scored: scored.length,
      solved: done,
      missingForNext: n === top || marked ? 0 : Math.max(0, need - done),
      obras: marked || here.length === 0,
    });
    open = open && !marked && scored.length > 0 && done >= need;
  }
  return out;
}

/** Andar mais alto aberto. */
export function currentFloor(data: TowerData, progress: ProgressMap): number {
  return floors(data, progress).filter((f) => f.open).length;
}

/** O desafio é o próximo passo de alguma trilha (todos os passos com testes antes dele resolvidos)? */
export function isTrackNext(data: TowerData, progress: ProgressMap, slug: string): boolean {
  const bySlug = new Map(data.challenges.map((c) => [c.slug, c]));
  return data.tracks.some((t) => {
    const i = t.steps.indexOf(slug);
    if (i < 0) return false;
    return t.steps.slice(0, i).every((s) => {
      const c = bySlug.get(s);
      return !c || !isScored(c) || solved(progress, s);
    });
  });
}

export function isOpen(data: TowerData, progress: ProgressMap, slug: string): boolean {
  const c = data.challenges.find((x) => x.slug === slug);
  if (!c) return true; // desafio fora do manifesto (ex.: criado agora no admin): não trava ninguém
  if (progress[slug]) return true; // já resolvido ou desistiu: sempre dá para voltar
  // Em obras (ou num andar que saiu do Registro): nem trilha nem desafio do dia abrem.
  const andar = data.andares[floorOf(c) - 1];
  if (!andar || andar.emObras) return false;
  if (slug === data.daily) return true;
  const f = floors(data, progress)[floorOf(c) - 1];
  if (f.open) return true;
  return isTrackNext(data, progress, slug);
}

export interface LockInfo {
  floor: number;
  /** andar que precisa ser trabalhado para abrir este */
  from: number;
  missing: number;
  /** `from` está em obras: não há o que resolver, a subida está fechada por enquanto */
  obras: boolean;
}

/**
 * Por que está trancado: o primeiro andar, de baixo para cima, que impede a subida até o
 * do desafio. Ou ainda faltam resolvidos nele, ou ele está em obras (marcado no Registro,
 * sem desafios, ou fora do Registro).
 */
export function lockInfo(data: TowerData, progress: ProgressMap, slug: string): LockInfo | null {
  if (isOpen(data, progress, slug)) return null;
  const c = data.challenges.find((x) => x.slug === slug)!;
  const fs = floors(data, progress);
  const floor = floorOf(c);
  const obras = (n: number): LockInfo => ({ floor, from: n, missing: 0, obras: true });
  if (floor > fs.length) return obras(floor);
  for (const f of fs.slice(0, floor)) {
    const marked = data.andares[f.n - 1].emObras;
    if (f.n === floor) return marked ? obras(f.n) : null;
    if (marked || f.obras) return obras(f.n);
    if (f.missingForNext > 0) return { floor, from: f.n, missing: f.missingForNext, obras: false };
  }
  return null;
}

/** Passos de uma trilha: o próximo é o primeiro com testes ainda não resolvido. */
export function trackNextStep(data: TowerData, progress: ProgressMap, trackId: string, after?: string): string | null {
  const t = data.tracks.find((x) => x.id === trackId);
  if (!t) return null;
  const bySlug = new Map(data.challenges.map((c) => [c.slug, c]));
  const pending = (s: string) => {
    const c = bySlug.get(s);
    return !!c && (!isScored(c) || !solved(progress, s));
  };
  const start = after ? t.steps.indexOf(after) + 1 : 0;
  return t.steps.slice(start).find(pending) ?? t.steps.find(pending) ?? null;
}

export function tracksDone(data: TowerData, progress: ProgressMap): number {
  const bySlug = new Map(data.challenges.map((c) => [c.slug, c]));
  return data.tracks.filter((t) => {
    const scored = t.steps.filter((s) => {
      const c = bySlug.get(s);
      return c && isScored(c);
    });
    return scored.length > 0 && scored.every((s) => solved(progress, s));
  }).length;
}

export interface NextStep {
  slug: string;
  /** trilha pela qual chegamos a ele, se foi por um */
  trackId: string | null;
  reason: "track" | "floor" | "below";
}

/**
 * O que fazer agora. Prioridade: continuar uma trilha já começada; depois o primeiro
 * desafio com testes ainda aberto no andar atual; depois qualquer um aberto abaixo.
 */
export function nextStep(data: TowerData, progress: ProgressMap, opts: { trackId?: string | null; after?: string } = {}): NextStep | null {
  const bySlug = new Map(data.challenges.map((c) => [c.slug, c]));
  const pendingScored = (slug: string) => {
    const c = bySlug.get(slug);
    return !!c && isScored(c) && !solved(progress, slug);
  };
  if (opts.trackId) {
    const s = trackNextStep(data, progress, opts.trackId, opts.after);
    if (s && isOpen(data, progress, s)) return { slug: s, trackId: opts.trackId, reason: "track" };
  }
  // Trilha começada e não terminada: continua ela.
  for (const t of data.tracks) {
    const started = t.steps.some((s) => solved(progress, s));
    const s = started ? trackNextStep(data, progress, t.id) : null;
    if (s && pendingScored(s) && isOpen(data, progress, s)) return { slug: s, trackId: t.id, reason: "track" };
  }
  const fs = floors(data, progress);
  const top = fs.filter((f) => f.open).length;
  for (let n = top; n >= 1; n--) {
    const c = data.challenges.find((x) => floorOf(x) === n && pendingScored(x.slug) && isOpen(data, progress, x.slug));
    if (c) return { slug: c.slug, trackId: null, reason: n === top ? "floor" : "below" };
  }
  return null;
}

/** Resolvidos com testes, no total. */
export function solvedCount(data: TowerData, progress: ProgressMap): number {
  return data.challenges.filter((c) => isScored(c) && solved(progress, c.slug)).length;
}
