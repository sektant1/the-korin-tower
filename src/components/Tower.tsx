"use client";
// A Torre no navegador: o manifesto vem do layout (servidor); o progresso, da conta ou do
// localStorage. Tudo que mostra andar, tranca, "próximo" ou esferas passa por aqui, para
// a regra ser uma só (src/lib/tower.ts).
import { TRACKS_ENABLED } from "@/lib/features";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import {
  NEED_PER_FLOOR,
  floorCount,
  currentFloor,
  floorOf,
  floors,
  isOpen,
  lockInfo,
  nextStep,
  solvedCount,
  tracksDone,
  type NextStep,
  type TowerData,
} from "@/lib/tower";
import { languageList, type LanguageId } from "@/lib/languages";
import { useAccount, useProgressMap } from "./Account";
import { Gif } from "./Gif";
import { GIFS } from "@/lib/gifs";
import { Difficulty, arcade } from "./Retro";
import { andarScene } from "@/lib/andares";

const Ctx = createContext<TowerData>({ challenges: [], tracks: [], daily: null, andares: [] });

export function TowerProvider({ data, children }: { data: TowerData; children: ReactNode }) {
  return <Ctx.Provider value={data}>{children}</Ctx.Provider>;
}

export function useTower() {
  const data = useContext(Ctx);
  const progress = useProgressMap();
  return useMemo(() => {
    const fs = floors(data, progress);
    return {
      data,
      progress,
      floors: fs,
      current: currentFloor(data, progress),
      solved: solvedCount(data, progress),
      balls: tracksDone(data, progress),
      isOpen: (slug: string) => isOpen(data, progress, slug),
      lock: (slug: string) => lockInfo(data, progress, slug),
      next: (opts?: { trackId?: string | null; after?: string }) => nextStep(data, progress, opts),
      find: (slug: string) => data.challenges.find((c) => c.slug === slug) ?? null,
    };
  }, [data, progress]);
}

const useHydrated = () => useSyncExternalStore(
  () => () => {},
  () => true,
  () => false,
);

/**
 * Dá para confiar no progresso? Logado, o servidor já tem tudo. Convidado, o progresso
 * mora no localStorage e só existe depois de hidratar; até lá tratamos como "sem progresso",
 * que é o certo para quem está chegando agora.
 */
function useReady() {
  const account = useAccount();
  const hydrated = useHydrated();
  return account !== null || hydrated;
}

/** Nome do andar no idioma atual (Kame House, Torneio de Artes Marciais...), do Registro de Andares. */
export function useFloorName() {
  const { andares } = useContext(Ctx);
  return (n: number) => andares[n - 1]?.nome ?? String(n);
}

/** Quantos andares a Torre tem (Registro de Andares). */
export function useFloorTotal() {
  return useContext(Ctx).andares.length;
}

/** Estilo do cenário de um andar (imagem e foco do Registro). */
export function useFloorScene() {
  const { andares } = useContext(Ctx);
  return (n: number) => (andares[n - 1] ? andarScene(andares[n - 1]) : undefined);
}

const href = (slug: string, trackId?: string | null) => `/desafio/${slug}${trackId ? `?trilha=${trackId}` : ""}`;

/* ---------- sidebar ---------- */

export function FloorNav() {
  const t = useTower();
  const tr = useTranslations("tower");
  const floorName = useFloorName();
  const floorScene = useFloorScene();
  return (
    <ol className="floor-nav">
      {[...t.floors].reverse().map((f) => (
        <li key={f.n} className={f.open ? "open" : "locked"} aria-current={f.n === t.current ? "true" : undefined}>
          <Link href={`/desafios#andar-${f.n}`} style={floorScene(f.n)}>
            <span className="floor-nav-n">{f.n}</span>
            <span className="floor-nav-name">{floorName(f.n)}</span>
            <span className="floor-nav-count">{f.obras ? tr("underConstruction") : f.open ? `${f.solved}/${f.scored}` : tr("locked")}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

/** Caixa do jogador: andar atual, pontos, progresso no andar e esferas. */
export function TowerPlayer() {
  const t = useTower();
  const tr = useTranslations("tower");
  const account = useAccount();
  const here = t.floors[t.current - 1];
  const pct = here.scored ? Math.round((here.solved / here.scored) * 100) : 0;
  const score = account ? account.points : t.solved * 100;
  return (
    <div className="player-one">
      <dl className="p1-stats">
        <div>
          <dt>{tr("points")}</dt>
          <dd>{score}</dd>
        </div>
        <div>
          <dt>{tr("floorN", { n: t.current })}</dt>
          <dd>
            {here.solved}/{here.scored}
          </dd>
        </div>
      </dl>
      <div
        className="xp-bar"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={tr("floorProgressLabel", { n: t.current, solved: here.solved, total: here.scored })}
      >
        <span style={{ width: `${pct}%` }} />
      </div>
      {score > 8000 && <div className="over-8000">{tr("over8000")}</div>}
      {TRACKS_ENABLED && <DragonBalls />}
    </div>
  );
}

/** Esferas do Dragão: uma por trilha concluída. */
export function DragonBalls() {
  const t = useTower();
  const tr = useTranslations("tower");
  const total = Math.max(1, t.data.tracks.length);
  const found = Math.min(total, t.balls);
  return (
    <div className="dragon-balls">
      <div className="balls" role="img" aria-label={tr("ballsLabel", { found, total })}>
        {Array.from({ length: total }, (_, i) => (
          <Gif key={i} gif={GIFS.sphere} height={22} className={i < found ? "ball on" : "ball"} />
        ))}
      </div>
      {found < total ? (
        <p className="balls-text">
          {tr("ballsCount", { found, total })} · <Link href="/trilhas">{tr("tracksLink")}</Link>
        </p>
      ) : (
        <p className="balls-text wish">
          {tr.rich("wish", { link: (chunks) => <Link href="/guestbook">{chunks}</Link> })}
        </p>
      )}
    </div>
  );
}

/* ---------- home ---------- */

/** Cenário do andar atual atrás do herói da home. */
export function FloorBackdrop() {
  const t = useTower();
  const floorScene = useFloorScene();
  return <div className="floor-backdrop" style={floorScene(t.current)} aria-hidden="true" />;
}

/** Faixa com o cenário de um andar (cabeçalho de seção, topo do enunciado). */
export function FloorStrip({ n, children, className }: { n: number; children?: ReactNode; className?: string }) {
  const tr = useTranslations("tower");
  const floorName = useFloorName();
  const floorScene = useFloorScene();
  return (
    <div className={`floor-strip ${className ?? ""}`} style={floorScene(n)}>
      <span className="floor-strip-n">{tr("floorCaps", { n })}</span>
      <span className="floor-strip-name">{floorName(n)}</span>
      {children}
    </div>
  );
}

/** Cartão "continuar": o que fazer agora, com um botão só. */
export function ContinueCard() {
  const t = useTower();
  const tr = useTranslations("tower");
  const next = t.next();
  const c = next ? t.find(next.slug) : null;
  const track = next?.trackId ? t.data.tracks.find((x) => x.id === next.trackId) : null;
  const fresh = t.solved === 0;
  if (!c) {
    return (
      <div className="continue">
        <p className="continue-kicker">{tr("kicker")}</p>
        <p className="continue-title">{tr("allDone")}</p>
        <p className="dim">{tr("allDoneHint")}</p>
      </div>
    );
  }
  return (
    <div className="continue">
      <p className="continue-kicker">
        {arcade(fresh ? tr("startHere") : track ? tr("continueTrack", { track: track.title }) : tr("floorNext", { n: t.current }))}
      </p>
      <p className="continue-title">{c.title}</p>
      <p className="continue-meta">
        <Difficulty level={c.difficulty} /> · {c.categoryName} · {tr("floorN", { n: floorOf(c) })}
      </p>
      <p>
        <Link href={href(c.slug, next!.trackId)} className="btn-start">
          {fresh ? tr("start") : tr("continue")} <span className="arrow" aria-hidden="true">►</span>
        </Link>
      </p>
      {fresh && (
        <p className="continue-how">
          {tr.rich("howTo", { need: NEED_PER_FLOOR, kbd: (chunks) => <kbd>{chunks}</kbd> })}
        </p>
      )}
    </div>
  );
}

/** Mapa da torre: do topo à base, com o estado de cada andar. */
export function TowerMap() {
  const t = useTower();
  const tr = useTranslations("tower");
  const floorName = useFloorName();
  const floorScene = useFloorScene();
  return (
    <div className="tower">
      {/* eslint-disable-next-line @next/next/no-img-element -- recorte do cenário da Torre de Karin */}
      <img src="/assets/dragon-ball-gifs/korin-tower.png" alt="" className="tower-sky" aria-hidden="true" />
      <div className="tower-roof" aria-hidden="true" />
      <div className="tower-karin">
        <span className="floor-n">KARIN</span> {tr("karin")}
      </div>
      <ol className="tower-floors" reversed>
        {[...t.floors].reverse().map((f) => {
          const pct = f.scored ? Math.round((f.solved / f.scored) * 100) : 0;
          const below = t.floors[f.n - 2];
          const state = f.obras ? "obras" : f.open ? "open" : "locked";
          return (
            <li key={f.n} className={`tfloor ${state} ${f.n === t.current ? "here" : ""}`} style={floorScene(f.n)}>
              <span className="floor-n">
                {tr("floorWord")}
                <b>{f.n}</b>
              </span>
              <span className="tfloor-main">
                {state === "obras" ? (
                  <span className="tfloor-name">{floorName(f.n)}</span>
                ) : (
                  <Link href={`/desafios#andar-${f.n}`} className="tfloor-name">
                    {floorName(f.n)}
                  </Link>
                )}
                {state === "open" && (
                  <span className="xp-bar tfloor-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                    <span style={{ width: `${pct}%` }} />
                  </span>
                )}
              </span>
              <span className="tfloor-status">
                {state === "obras" && <span className="tfloor-obras">{tr("underConstructionCaps")}</span>}
                {state === "open" && `${f.solved}/${f.scored}`}
                {state === "locked" && (
                  <>
                    <span className="tfloor-lock" aria-hidden="true">
                      ▬
                    </span>{" "}
                    {below?.obras ? tr("locked") : tr("missingOnFloor", { missing: below?.missingForNext ?? 0, floor: f.n - 1 })}
                  </>
                )}
                {f.n === t.current && <span className="floor-you">{tr("you")}</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="tower-ground">
        <span className="floor-n">{tr("groundFloor")}</span> {tr("entrance")}
      </div>
    </div>
  );
}

/* ---------- lista de desafios ---------- */

export function FloorHeading({ n }: { n: number }) {
  const t = useTower();
  const tr = useTranslations("tower");
  const floorName = useFloorName();
  const floorScene = useFloorScene();
  const f = t.floors[n - 1];
  const below = t.floors[n - 2];
  return (
    <div className={`floor-head ${f.open ? "open" : "locked"} ${f.obras ? "obras" : ""}`} style={floorScene(n)}>
      <h2 id={`andar-${n}`} className="floor-title">
        <span className="floor-strip-n">{tr("floorCaps", { n })}</span>
        {floorName(n)}
      </h2>
      <span className="floor-status">
        {f.obras
          ? tr("underConstruction")
          : f.open
            ? tr("floorSolved", { solved: f.solved, total: f.scored }) +
              (f.missingForNext > 0 && n < floorCount(t.data) ? tr("moreToOpen", { missing: f.missingForNext, next: n + 1 }) : "")
            : below?.obras
              ? tr("locked")
              : tr("lockedSolveMore", { missing: below?.missingForNext ?? 0, floor: n - 1 })}
      </span>
    </div>
  );
}

export interface CardProps {
  slug: string;
  title: string;
  difficulty: number;
  floor: number;
  categoryName: string;
  kind: "stdio" | "shader" | "canvas";
  languages: LanguageId[];
  tags: string[];
}

export function ChallengeCard(c: CardProps) {
  const t = useTower();
  const tr = useTranslations("tower");
  const ready = useReady();
  const state = t.progress[c.slug];
  const open = t.isOpen(c.slug);
  const next = ready && t.next()?.slug === c.slug;
  return (
    <li className={`cartridge ${open ? "" : "locked"} ${next ? "next" : ""}`}>
      <div className="cart-label">
        <span className="cart-stage">{tr("cardFloor", { n: floorOf(c) })}</span>
        {state === "solved" ? (
          <span className="badge-clear">CLEAR</span>
        ) : state === "gaveup" ? (
          <span className="badge-gaveup">{tr("badgeGaveUp")}</span>
        ) : next ? (
          <span className="badge-next">{tr("badgeNext")}</span>
        ) : !open ? (
          <span className="badge-locked">{tr("badgeLocked")}</span>
        ) : null}
      </div>
      <h3 className="cart-title">
        <Link href={`/desafio/${c.slug}`}>{c.title}</Link>
      </h3>
      <Difficulty level={c.difficulty} />
      <p className="cart-meta">
        {/* só as linguagens; a categoria (Computação Gráfica, Game Dev...) já é a seção da página */}
        {languageList(c.languages)}
        {c.kind !== "stdio" && tr("browserOnly")}
      </p>
      <p className="tags">
        {c.tags.map((tag) => (
          <span key={tag} className="tag">
            #{tag}
          </span>
        ))}
      </p>
      <Link href={`/desafio/${c.slug}`} className="btn98 play" aria-label={tr(open ? "playLabel" : "viewLabel", { title: c.title })}>
        {state === "solved" ? tr("review") : open ? tr("play") : tr("view")} <span className="arrow" aria-hidden="true">►</span>
      </Link>
    </li>
  );
}

/* ---------- página do desafio ---------- */

/** Tranca o editor quando o andar ainda não abriu; o enunciado continua visível. */
export function ChallengeGate({ slug, children }: { slug: string; children: ReactNode }) {
  const t = useTower();
  const tr = useTranslations("tower");
  const ready = useReady();
  const lock = ready ? t.lock(slug) : null;
  if (!lock) return <>{children}</>;
  const from = t.floors[lock.from - 1];
  const suggestions = t.data.challenges.filter((c) => floorOf(c) === lock.from && c.kind === "stdio" && !t.progress[c.slug]).slice(0, 4);
  return (
    <div className="gate window98" id="editor">
      <div className="title-bar">
        <span>{tr("gateTitle", { n: lock.floor })}</span>
      </div>
      <div className="window-body">
        <FloorStrip n={lock.floor} className="gate-scene">
          <Gif gif={GIFS.piccolo} height={110} className="gate-guard" />
        </FloorStrip>
        <p>
          {lock.obras ? tr.rich("gateObras", { floor: lock.floor, from: lock.from, b: (chunks) => <b>{chunks}</b> }) : tr.rich("gateText", {
            floor: lock.floor,
            missing: lock.missing,
            from: lock.from,
            solved: from?.solved ?? 0,
            total: from?.scored ?? 0,
            b: (chunks) => <b>{chunks}</b>,
          })}
        </p>
        {!lock.obras && suggestions.length > 0 && (
          <ul className="gate-list">
            {suggestions.map((c) => (
              <li key={c.slug}>
                <Link href={`/desafio/${c.slug}`}>{c.title}</Link> <Difficulty level={c.difficulty} />
              </li>
            ))}
          </ul>
        )}
        <p className="dim small">{tr("gateShortcuts")}</p>
      </div>
    </div>
  );
}

/** Barra da trilha no topo da página do desafio. */
export function TrackBar({ trackId, current }: { trackId: string; current: string }) {
  const t = useTower();
  const tr = useTranslations("tower");
  const track = t.data.tracks.find((x) => x.id === trackId);
  if (!track) return null;
  const i = track.steps.indexOf(current);
  if (i < 0) return null;
  const prev = track.steps[i - 1];
  const after = track.steps[i + 1];
  return (
    <nav className="track-bar" aria-label={tr("trackLabel", { title: track.title })}>
      <Link href={`/trilhas/${track.id}`} className="track-bar-title">
        {track.title}
      </Link>
      <ol className="track-dots" aria-label={tr("stepOf", { n: i + 1, total: track.steps.length })}>
        {track.steps.map((s, k) => {
          const c = t.find(s);
          return (
            <li key={s} className={`${t.progress[s] === "solved" ? "done" : ""} ${k === i ? "here" : ""}`}>
              <Link href={href(s, track.id)} title={c?.title ?? s} aria-current={k === i ? "step" : undefined}>
                {k + 1}
              </Link>
            </li>
          );
        })}
      </ol>
      <span className="track-bar-nav">
        {prev && <Link href={href(prev, track.id)}>{tr("previous")}</Link>}
        {after && <Link href={href(after, track.id)}>{tr("next")}</Link>}
      </span>
    </nav>
  );
}

/** Depois de resolver: para onde ir. Fica no alto do painel de saída. */
export function NextStepBar({ slug, trackId }: { slug: string; trackId: string | null }) {
  const t = useTower();
  const tr = useTranslations("tower");
  if (t.progress[slug] !== "solved") return null;
  const next: NextStep | null = t.next({ trackId, after: slug });
  const c = next ? t.find(next.slug) : null;
  const floorNow = t.current;
  return (
    <div className="next-bar">
      <span className="next-bar-state">{tr("solved")}</span>
      {c ? (
        <Link href={href(c.slug, next!.trackId)} className="btn98 small">
          {tr("nextChallenge", { title: c.title })} <span className="arrow" aria-hidden="true">►</span>
        </Link>
      ) : (
        <span className="dim">{tr("nothingOpen", { n: floorNow })}</span>
      )}
    </div>
  );
}
