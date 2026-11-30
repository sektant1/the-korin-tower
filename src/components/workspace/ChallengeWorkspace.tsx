"use client";
import { useTranslations } from "next-intl";
import { TRACKS_ENABLED } from "@/lib/features";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  loadHintsRevealed,
  loadLastLanguage,
  saveHintsRevealed,
  saveLastLanguage,
  setProgress,
  updateSettings,
  useSettings,
  type EditorTheme,
} from "@/lib/client/store";
import { LANGUAGES, acceptsFlags, type Checker, type LanguageId } from "@/lib/languages";
import { engineLabel, getBrowserRunner, preloadLanguages, useEngineStage, useEngineStatus } from "@/lib/runner/browser";
import { withHarness } from "@/lib/runner/code-runner";
import { sanitizeFlags } from "@/lib/runner/flags";
import type { IoTestCase, Phase } from "@/lib/runner/types";
import { forDisplay, type RunResponse } from "@/lib/run-api";
import { HINT_PENALTY } from "@/lib/scoring";
import { useAccount, useProgressMap } from "../Account";
import { NextStepBar } from "../Tower";
import { CodeEditor, type CodeEditorHandle, type EditorCommands } from "./CodeEditor";
import { DraftBook } from "./drafts";
import { OutputPanel, type OutputState } from "./OutputPanel";
import { SplitColumns } from "./SplitColumns";

/** Código aprovado de outro jogador (GET /api/challenges/<slug>/solutions). */
interface PlayerSolution {
  username: string;
  language: LanguageId;
  code: string;
  bytes: number;
  timeMs: number | null;
}

interface Props {
  slug: string;
  languages: LanguageId[];
  templates: Partial<Record<LanguageId, string>>;
  checker: Checker;
  /** limite por teste do desafio (o motor aplica o fator da linguagem) */
  timeLimitMs: number;
  /** wrapper oculto do Python (driver.py), anexado ao código antes de rodar no navegador */
  pythonDriver: string | null;
  hintsTotal: number;
  hasSolution: boolean;
  defaultStdin: string;
  /** testes públicos (já aparecem no enunciado): o :test de Python roda com eles no navegador */
  publicTests: IoTestCase[];
  /** trilha pela qual o jogador chegou (?trilha=), para o "próximo" seguir a ordem dele */
  trackId: string | null;
  /** Com login: o que está salvo na conta. Sem login: null (usa o localStorage). */
  saved: { drafts: Partial<Record<LanguageId, string>>; hintsRevealed: number } | null;
}

type Mode = "run" | "test" | "submit";
// Console, barra de status e comandos do editor ficam em inglês em qualquer idioma do site.
const MODE_LABEL: Record<Mode, string> = {
  run: "compiling and running",
  test: "compiling and running the public tests",
  submit: "compiling and running all tests",
};
/** Texto do painel em cada fase: a etapa que o motor contou, ou a da fase. */
function phaseLabel(mode: Mode, phase: Phase, detail?: string): string {
  if (phase === "loading") return `loading: ${detail ?? "starting Python"}...`;
  return `${detail ?? MODE_LABEL[mode]}...`;
}

export function ChallengeWorkspace(p: Props) {
  const t = useTranslations("workspace");
  const router = useRouter();
  const [settings] = useSettings();
  const account = useAccount();
  const logged = p.saved !== null && account !== null;
  const progress = useProgressMap();
  // Texto de cada linguagem desta página + persistência (conta ou localStorage).
  const [drafts] = useState(
    () =>
      new DraftBook({
        slug: p.slug,
        templates: p.templates,
        account: logged ? { drafts: { ...p.saved?.drafts }, endpoint: `/api/challenges/${p.slug}/draft` } : null,
      }),
  );
  const editor = useRef<CodeEditorHandle>(null);
  const [lang, setLang] = useState<LanguageId>(p.languages[0]);
  const [initialCode] = useState(() => p.templates[p.languages[0]] ?? "");
  const [stdin, setStdin] = useState(p.defaultStdin);
  const [output, setOutput] = useState<OutputState>({ status: "idle" });
  const [message, setMessage] = useState("");
  const [hints, setHints] = useState<string[]>([]);
  const [solution, setSolution] = useState<Partial<Record<LanguageId, string>> | null>(null);
  const [others, setOthers] = useState<PlayerSolution[] | null>(null);
  const [confirm, setConfirm] = useState<null | "giveup" | "reset">(null);
  const [tab, setTab] = useState<"out" | "hints" | "sol">("out");
  const stdinRef = useRef<HTMLTextAreaElement>(null);
  const busy = output.status === "running";
  const status = progress[p.slug];
  const engine = useEngineStatus(lang);
  const stage = useEngineStage(lang);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // setValue() programático (troca de linguagem, restaurar) dispara onChange; não é edição do jogador.
  const skipChange = useRef(false);

  const flash = useCallback((msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage((m) => (m === msg ? "" : m)), 4000);
  }, []);

  // Restaura a última linguagem, o rascunho dela e as dicas já reveladas (o localStorage só
  // existe no cliente, então isto roda depois da montagem).
  useEffect(() => {
    const last = loadLastLanguage(p.slug) as LanguageId | null;
    const start = last && p.languages.includes(last) ? last : p.languages[0];
    const { code, restored } = drafts.open(start);
    if (start !== lang) setLang(start);
    if (code !== initialCode) setEditorText(code);
    if (restored) flash(logged ? "account draft restored" : "draft restored");
    const n = Math.min(p.saved ? p.saved.hintsRevealed : loadHintsRevealed(p.slug), p.hintsTotal);
    if (n > 0) {
      Promise.all(Array.from({ length: n }, (_, i) => fetch(`/api/challenges/${p.slug}/hints/${i}`, { method: "POST" }).then((r) => r.json())))
        .then((rs) => setHints(rs.map((r) => r.html)))
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = useCallback(
    (explicit: boolean) => {
      const code = editor.current?.getValue() ?? "";
      const file = LANGUAGES[lang].file;
      void drafts.save(lang, code).then((r) => {
        if (!r.ok) flash(`E212: ${r.error}`);
        else if (explicit) flash(r.where === "account" ? `"${file}" saved to your account` : `"${file}" saved (local draft)`);
      });
    },
    [drafts, lang, flash],
  );

  const onChange = useCallback(() => {
    if (skipChange.current) {
      skipChange.current = false;
      return;
    }
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => save(false), 800);
  }, [save]);

  // Motor da linguagem atual sobe já (Python: Worker + Pyodide do cache); os
  // das outras linguagens do desafio, quando o navegador ficar ocioso.
  useEffect(() => preloadLanguages(lang, p.languages), [lang, p.languages]);

  /** Troca o texto do editor sem que isso conte como edição (nem gere save na linguagem errada). */
  const setEditorText = useCallback((code: string) => {
    clearTimeout(saveTimer.current);
    skipChange.current = true;
    editor.current?.setValue(code);
    skipChange.current = false;
  }, []);

  /** Resultado de um submit aprovado: pontos, progresso e solução liberada. */
  const celebrate = useCallback(
    (awarded: number | undefined) => {
      if (awarded === undefined) {
        setProgress(p.slug, "solved");
        flash("solved! sign in to score points and see the solution");
        return;
      }
      router.refresh(); // traz o progresso novo do banco (placar e conquistas novas, que viram toast)
      flash(awarded > 0 ? `solved! +${awarded} points. solution unlocked` : "solved again. solution unlocked");
    },
    [flash, p.slug, router],
  );

  const post = useCallback(
    (body: Record<string, unknown>) =>
      fetch("/api/run", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug: p.slug, ...body }) }),
    [p.slug],
  );

  /** POST /api/run e mostra a resposta (C, C++ e Rust rodam no servidor; Python só registra). */
  const send = useCallback(
    async (body: Record<string, unknown>): Promise<RunResponse | null> => {
      const res = await post(body);
      const data = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
      if (!res.ok) {
        setOutput({ status: "error", error: data.error ?? `HTTP ${res.status}` });
        return null;
      }
      return data as RunResponse;
    },
    [post],
  );

  // Python: compila e roda aqui (Pyodide no Worker). No :submit, baixa todos os
  // testes, julga e manda só o veredito para registrar.
  const executePython = useCallback(
    async (mode: Mode, source: string) => {
      const runner = getBrowserRunner();
      const code = p.pythonDriver ? withHarness("python", source, p.pythonDriver) : source;
      const opts = { checker: p.checker, timeLimitMs: p.timeLimitMs, onPhase: (ph: Phase, detail?: string) => setOutput({ status: "running", label: phaseLabel(mode, ph, detail) }) };
      if (mode === "run") {
        const r = await runner.run(code, "python", stdin, opts);
        setOutput({ status: "done", response: { mode, compile: r.compile, run: r.tests[0] ? forDisplay(r.tests[0]) : null, warnings: r.warnings, wallMs: r.wallMs } });
        return;
      }
      let tests = p.publicTests;
      if (mode === "submit") {
        setOutput({ status: "running", label: "downloading the tests..." });
        const res = await fetch(`/api/challenges/${p.slug}/tests`);
        if (!res.ok) throw new Error(`couldn't download the tests (HTTP ${res.status})`);
        tests = ((await res.json()) as { tests: IoTestCase[] }).tests;
      }
      const r = await runner.runAndTest(code, "python", tests, opts);
      const local: RunResponse = { mode, compile: r.compile, tests: r.tests.map(forDisplay), allPassed: r.compile.ok && r.allPassed, warnings: r.warnings, wallMs: r.wallMs };
      setOutput({ status: "done", response: local });
      if (mode !== "submit" || !local.allPassed) return;
      if (!logged) return celebrate(undefined); // convidado: progresso só no navegador
      setOutput({ status: "running", label: "accepted! saving to your account..." });
      const server = await send({ language: "python", source, mode, verdict: { allPassed: true, timesMs: r.tests.map((t) => t.timeMs) } });
      if (!server) return setOutput({ status: "done", response: { ...local, warnings: [...local.warnings, "it wasn't saved to your account; try submitting again"] } });
      setOutput({ status: "done", response: { ...local, awarded: server.mode === "submit" ? server.awarded : undefined } });
      celebrate(server.mode === "submit" ? server.awarded : undefined);
    },
    [celebrate, logged, p.checker, p.publicTests, p.pythonDriver, p.slug, p.timeLimitMs, send, stdin],
  );

  const execute = useCallback(
    async (mode: Mode) => {
      setTab("out");
      if (busy) return;
      save(false);
      const source = editor.current?.getValue() ?? "";
      setOutput({ status: "running", label: lang === "python" ? phaseLabel(mode, engine === "ready" ? "compiling" : "loading", engine === "ready" ? undefined : stage || undefined) : `${MODE_LABEL[mode]} (${engineLabel(lang)})...` });
      try {
        if (lang === "python") return await executePython(mode, source);
        const { flags, rejected } = acceptsFlags(lang) ? sanitizeFlags(settings.flags[lang]) : { flags: [], rejected: [] };
        const r = await send({ language: lang, source, mode, stdin: mode === "run" ? stdin : undefined, flags: flags.join(" ") });
        if (!r) return;
        if (rejected.length) r.warnings = [...r.warnings, `ignored flags (not allowed): ${rejected.join(" ")}`];
        setOutput({ status: "done", response: r });
        if (r.mode === "submit" && r.allPassed) celebrate(r.awarded);
      } catch (e) {
        setOutput({ status: "error", error: (e as Error).message });
      }
    },
    [busy, celebrate, engine, executePython, lang, save, send, settings.flags, stage, stdin],
  );

  const nextHint = useCallback(async () => {
    if (hints.length >= p.hintsTotal) {
      flash(p.hintsTotal ? "no more hints" : "this challenge has no hints");
      return;
    }
    const r = await fetch(`/api/challenges/${p.slug}/hints/${hints.length}`, { method: "POST" });
    if (!r.ok) return flash("couldn't fetch the hint");
    const { html } = await r.json();
    setTab("hints");
    setHints((h) => {
      if (!logged) saveHintsRevealed(p.slug, h.length + 1);
      return [...h, html];
    });
  }, [flash, hints.length, logged, p.hintsTotal, p.slug]);

  const loadSolution = useCallback(async () => {
    const r = await fetch(`/api/challenges/${p.slug}/solution`);
    if (r.ok) setSolution((await r.json()).solutions);
  }, [p.slug]);

  // A solução só sai do servidor para quem está logado e resolveu ou desistiu.
  useEffect(() => {
    if (logged && status && !solution && p.hasSolution) void loadSolution();
  }, [logged, status, solution, p.hasSolution, loadSolution]);

  // Soluções dos outros jogadores: mesma regra, e só ao abrir a aba (podem ser muitas).
  useEffect(() => {
    if (tab !== "sol" || !logged || !status || others) return;
    fetch(`/api/challenges/${p.slug}/solutions`)
      .then((r) => (r.ok ? r.json() : { solutions: [] }))
      .then((d) => setOthers(d.solutions))
      .catch(() => setOthers([]));
  }, [tab, logged, status, others, p.slug]);

  const commands: EditorCommands = useMemo(
    () => ({
      save: () => save(true),
      run: () => void execute("run"),
      test: () => void execute("test"),
      submit: () => void execute("submit"),
      quit: () => {
        save(false);
        router.push(TRACKS_ENABLED && p.trackId ? `/trilhas/${p.trackId}` : "/desafios");
      },
      hint: () => void nextHint(),
      stdin: () => {
        setTab("out");
        setTimeout(() => stdinRef.current?.focus());
      },
      output: () => setTab("out"),
      setTheme: (t: EditorTheme) => updateSettings({ editorTheme: t }),
    }),
    [execute, nextHint, router, save, p.trackId],
  );

  const switchLang = (next: LanguageId) => {
    if (next === lang) return;
    clearTimeout(saveTimer.current);
    save(false); // o que está no editor ainda é da linguagem atual
    setLang(next);
    saveLastLanguage(p.slug, next);
    setEditorText(drafts.open(next).code);
  };

  const doConfirm = async () => {
    setConfirm(null);
    if (confirm === "giveup") {
      const r = await fetch(`/api/challenges/${p.slug}/giveup`, { method: "POST" });
      if (!r.ok) return flash("couldn't register giving up");
      router.refresh();
      await loadSolution();
      setTab("sol");
    } else if (confirm === "reset") {
      clearTimeout(saveTimer.current);
      setEditorText(drafts.template(lang));
      flash("template restored");
      void drafts.reset(lang).then((r) => r.ok || flash(`E212: ${r.error}`));
    }
  };

  const jump = useCallback((line: number, col: number) => editor.current?.gotoLine(line, col), []);
  const codeLine = useCallback((n: number) => editor.current?.getValue().split("\n")[n - 1], []);

  const fkeys = [
    { cmd: ":w", label: "Save", run: commands.save },
    { cmd: ":run", label: "Run", run: commands.run },
    { cmd: ":test", label: "Test", run: commands.test },
    { cmd: ":submit", label: "Submit", run: commands.submit },
    { cmd: ":stdin", label: "Input", run: commands.stdin },
    { cmd: ":out", label: "Output", run: commands.output },
    { cmd: ":q", label: "Quit", run: commands.quit },
  ];

  const tabs = [
    { id: "out", label: t("tabOutput") },
    { id: "hints", label: t("tabHints", { n: hints.length, total: p.hintsTotal }) },
    { id: "sol", label: t("tabSolution") },
  ] as const;

  const editorPane = (
      <div className="ws-editor">
        <div className="toolbar98" role="toolbar" aria-label={"Editor actions"}>
          {p.languages.length > 1 && (
            <label>
              {"Language"}{" "}
              <select value={lang} onChange={(e) => switchLang(e.target.value as LanguageId)} className="select98">
                {p.languages.map((l) => (
                  <option key={l} value={l}>
                    {LANGUAGES[l].label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button type="button" className="btn98" onClick={() => execute("run")} disabled={busy} title=":run">
            {"\u25b6 Run"}
          </button>
          <button type="button" className="btn98" onClick={() => execute("test")} disabled={busy} title=":test">
            {"Test"}
          </button>
          <button type="button" className="btn98 primary" onClick={() => execute("submit")} disabled={busy} title=":submit">
            {"Submit"}
          </button>
          <button type="button" className="btn98" onClick={() => setConfirm("reset")} disabled={busy} title={"deletes this language's draft and goes back to the template"}>
            {"Reset"}
          </button>
          <label className="check98">
            <input type="checkbox" checked={settings.vim} onChange={(e) => updateSettings({ vim: e.target.checked })} /> Vim
          </label>
          <EngineBadge status={engine} stage={stage} />
        </div>

        <CodeEditor
          ref={editor}
          language={lang}
          initialValue={initialCode}
          theme={settings.editorTheme}
          fontSize={settings.fontSize}
          vimEnabled={settings.vim}
          vimrc={settings.vimrc}
          commands={commands}
          message={message}
          onChange={onChange}
        />
        {/* Barra de teclas estilo editor de DOS: mostra o comando ex e também executa no clique. */}
        <div className="fkeys" role="toolbar" aria-label={"Editor commands"}>
          {fkeys.map((k) => (
            <button key={k.cmd} type="button" className="fkey" onClick={k.run} title={`Type ${k.cmd} in normal mode`}>
              <span className="fkey-cmd">{k.cmd}</span>
              <span className="fkey-label">{k.label}</span>
            </button>
          ))}
        </div>
      </div>
  );

  const ioPane = (
      <div className="ws-io">
        <NextStepBar slug={p.slug} trackId={p.trackId} />
        <div className="tabs98" role="tablist" aria-label={"Output panel"}>
          {tabs.map((x) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              id={`tab-${x.id}`}
              aria-selected={tab === x.id}
              aria-controls="ws-panel"
              className={tab === x.id ? "tab98 active" : "tab98"}
              onClick={() => setTab(x.id)}
            >
              {x.label}
            </button>
          ))}
        </div>

        <div className="tab-panel" role="tabpanel" id="ws-panel" aria-labelledby={`tab-${tab}`}>
          {/* A aba de saída fica montada (só escondida) para não perder o resultado. */}
          <div className="tab-out" hidden={tab !== "out"}>
            <label className="stdin-label" htmlFor="stdin">
              {"Input (stdin)"} <span className="stdin-hint">{"Ctrl+Enter runs \u00b7 Esc returns to the editor"}</span>
            </label>
            <textarea
              id="stdin"
              ref={stdinRef}
              className="stdin98 stdin-box"
              rows={5}
              value={stdin}
              onChange={(e) => setStdin(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  void execute("run");
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  editor.current?.focus();
                }
              }}
              spellCheck={false}
            />
            <OutputPanel state={output} checker={p.checker.type} language={lang} onJump={jump} codeLine={codeLine} />
          </div>

          {tab === "hints" && (
            <div className="window-body">
              {hints.length === 0 && (
                <p className="dim">{t("noHintsRevealed", { percent: HINT_PENALTY * 100 })}</p>
              )}
              <ol className="hints">
                {hints.map((h, i) => (
                  <li key={i} dangerouslySetInnerHTML={{ __html: h }} />
                ))}
              </ol>
              {hints.length < p.hintsTotal && (
                <button type="button" className="btn98 small" onClick={() => nextHint()}>
                  {t("revealHint", { n: hints.length + 1, total: p.hintsTotal })}
                </button>
              )}
            </div>
          )}

          {tab === "sol" && (
            <div className="window-body">
              {!p.hasSolution && <p className="dim">{t("noSolution")}</p>}
              {p.hasSolution && !logged && (
                <p>
                  {t("solutionNeedsAccount")}{" "}
                  <a href={`/entrar?next=/desafio/${p.slug}`} className="btn98 small">
                    {t("signIn")}
                  </a>
                  {status === "solved" && <span className="dim"> {t("solvedNoLogin")}</span>}
                </p>
              )}
              {p.hasSolution && logged && !status && (
                <p>
                  {t("solutionLocked")}{" "}
                  <button type="button" className="btn98 small" onClick={() => setConfirm("giveup")}>
                    {t("giveUp")}
                  </button>
                </p>
              )}
              {logged && status && solution && (
                <>
                  <p>{status === "solved" ? t("solvedCompare") : t("gaveUpReference")}</p>
                  {Object.entries(solution).map(([l, code]) => (
                    <details key={l} open={l === lang}>
                      <summary>{LANGUAGES[l as LanguageId].label}</summary>
                      <pre className="code-block">
                        <code>{code}</code>
                      </pre>
                    </details>
                  ))}
                </>
              )}
              {logged && status && others && others.length > 0 && (
                <section className="others" aria-labelledby="others-title">
                  <h3 id="others-title" className="section-title">
                    {t("othersTitle", { n: others.length })}
                  </h3>
                  {others.map((o) => (
                    <details key={`${o.username}:${o.language}`}>
                      <summary>
                        <b>{o.username}</b> · {LANGUAGES[o.language].label} · {o.bytes} bytes{o.timeMs != null ? ` · ${o.timeMs} ms` : ""}
                        {o.username === account?.username ? t("you") : ""}
                      </summary>
                      <pre className="code-block">
                        <code>{o.code}</code>
                      </pre>
                    </details>
                  ))}
                </section>
              )}
              <p>
                <button type="button" className="btn98 small" onClick={() => setConfirm("reset")}>
                  {t("restoreTemplate")}
                </button>
              </p>
            </div>
          )}
        </div>
      </div>
  );

  return (
    <>
      <SplitColumns storageKey="workspace-v2" initial={75} min={30} max={85} className="workspace" id="editor" left={editorPane} right={ioPane} />
      {confirm && (
        <div className="dialog-backdrop" role="presentation" onClick={() => setConfirm(null)} onKeyDown={(e) => e.key === "Escape" && setConfirm(null)}>
          <div className="window98 dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" onClick={(e) => e.stopPropagation()}>
            <h2 className="title-bar" id="dlg-title">
              {t("confirm")}
            </h2>
            <div className="window-body">
              <p>{confirm === "giveup" ? t("confirmGiveUp") : t("confirmReset")}</p>
              <div className="dialog-actions">
                <button type="button" className="btn98 primary" onClick={doConfirm} autoFocus>
                  {t("ok")}
                </button>
                <button type="button" className="btn98" onClick={() => setConfirm(null)}>
                  {t("cancel")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Enquanto o motor sobe: "loading" e a etapa. Some quando fica pronto. */
export function EngineBadge({ status, stage }: { status: ReturnType<typeof useEngineStatus>; stage?: string }) {
  if (status === "ready" || status === "idle") return null;
  return (
    <span className={`engine-badge ${status}`} role="status" aria-live="polite" title={stage}>
      {status === "loading" ? `loading${stage ? `: ${stage}` : ""}` : "failed to load Python"}
    </span>
  );
}
