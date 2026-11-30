// Erros do jogador em formato legível: diagnósticos de compilação (gcc/g++,
// rustc, SyntaxError do Python) e explicação dos erros de execução (sinais,
// panic, exceção). Puro: o OutputPanel só desenha o que sai daqui.
import type { LanguageId } from "@/lib/languages";

export type Severity = "error" | "warning" | "note";

export interface Diagnostic {
  severity: Severity;
  message: string;
  /** "main.c", "main.rs", "main.py", "tests.c"... */
  file?: string;
  line?: number;
  col?: number;
  /** linhas de contexto que o compilador mostrou (código + ^~~~) */
  snippet: string[];
  /** código do erro, quando há (E0308 do rustc, -Wunused-variable do gcc) */
  code?: string;
}

const SEVERITY: Record<string, Severity> = {
  error: "error",
  "fatal error": "error",
  erro: "error",
  warning: "warning",
  aviso: "warning",
  note: "note",
  help: "note",
  nota: "note",
};

// gcc/g++: "main.c:12:5: error: 'x' undeclared (first use in this function)"
const GCC = /^([\w./-]+\.(?:c|cpp|h|hpp)):(\d+):(\d+): (fatal error|error|warning|note): (.*?)(?: \[(-W[\w=-]+)\])?$/;
// gcc sem coluna: "main.c: In function 'main':" (cabeçalho de contexto, vira nota)
const GCC_CONTEXT = /^([\w./-]+\.(?:c|cpp)): (In function|In member function|At top level|In instantiation of)/;
// rustc: "error[E0308]: mismatched types" e depois " --> main.rs:1:25"
const RUST_HEAD = /^(error|warning|note|help)(?:\[(E\d+)\])?: (.*)$/;
const RUST_LOC = /^\s*--> ([\w./-]+\.rs):(\d+):(\d+)/;

function parseGccLike(text: string): Diagnostic[] {
  const out: Diagnostic[] = [];
  let cur: Diagnostic | null = null;
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\s+$/, "");
    const m = GCC.exec(line);
    if (m) {
      cur = { severity: SEVERITY[m[4]], file: m[1], line: Number(m[2]), col: Number(m[3]), message: m[5], code: m[6], snippet: [] };
      out.push(cur);
      continue;
    }
    if (GCC_CONTEXT.test(line)) {
      cur = null;
      continue;
    }
    // "   12 |   int x = y;" e "      |       ^"
    if (cur && /^\s*\d*\s*\|/.test(line)) cur.snippet.push(line);
  }
  return out;
}

function parseRust(text: string): Diagnostic[] {
  const out: Diagnostic[] = [];
  let cur: Diagnostic | null = null;
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\s+$/, "");
    const h = RUST_HEAD.exec(line);
    if (h && !/^(error|warning): aborting due to|^(error|warning): \d+ (warning|error)s? emitted|could not compile/.test(line)) {
      // "help:" e "note:" soltos (sem -->) são continuação do erro anterior.
      if ((h[1] === "help" || h[1] === "note") && cur) {
        cur.snippet.push(line);
        continue;
      }
      cur = { severity: SEVERITY[h[1]], code: h[2], message: h[3], snippet: [] };
      out.push(cur);
      continue;
    }
    if (!cur) continue;
    const loc = RUST_LOC.exec(line);
    if (loc && cur.line === undefined) {
      cur.file = loc[1];
      cur.line = Number(loc[2]);
      cur.col = Number(loc[3]);
      continue;
    }
    if (line.trim() === "" && cur.snippet.length) {
      cur = null; // linha em branco fecha o bloco
      continue;
    }
    if (/^\s*(\d+\s*)?\||^\s*=|^\s*\.\.\.|^\s*::: /.test(line)) cur.snippet.push(line);
  }
  return out.filter((d) => !/^aborting due to/.test(d.message));
}

// Python: format_exception_only do SyntaxError
//   File "main.py", line 3
//     print(x
//          ^
// SyntaxError: '(' was never closed
const PY_FILE = /^\s*File "([^"]+)", line (\d+)(?:, in (.*))?$/;
const PY_EXC = /^([A-Za-z_][\w.]*(?:Error|Exception|Warning|Exit|Interrupt|Iteration)|[A-Z]\w*Error): ?(.*)$/;

function parsePythonSyntax(text: string): Diagnostic[] {
  const lines = text.split("\n");
  let file: string | undefined;
  let line: number | undefined;
  const snippet: string[] = [];
  for (const raw of lines) {
    const f = PY_FILE.exec(raw);
    if (f) {
      file = f[1];
      line = Number(f[2]);
      snippet.length = 0;
      continue;
    }
    const e = PY_EXC.exec(raw.trim());
    if (e) return [{ severity: "error", message: e[2] ? `${e[1]}: ${e[2]}` : e[1], file, line, snippet: [...snippet] }];
    if (raw.trim()) snippet.push(raw.replace(/^ {4}/, ""));
  }
  return [];
}

/** Diagnósticos de compilação. Vazio = não deu para entender (o painel mostra o texto cru). */
export function parseDiagnostics(language: LanguageId, output: string): Diagnostic[] {
  if (!output.trim()) return [];
  if (language === "python") return parsePythonSyntax(output);
  if (language === "rust") return parseRust(output);
  return parseGccLike(output);
}

// ---- erros de execução ---------------------------------------------------------

export interface RuntimeExplanation {
  /** resumo curto: "Segmentation fault", "ZeroDivisionError: division by zero", "panic" */
  title: string;
  /** o que costuma causar, em uma frase */
  hint?: string;
  /** onde o erro aconteceu no código do jogador, se o stderr disser */
  file?: string;
  line?: number;
  col?: number;
}

const SIGNALS: Record<number, [string, string]> = {
  4: ["illegal instruction (SIGILL)", "usually a path that returns no value in a function that should, or __builtin_unreachable reached"],
  6: ["aborted (SIGABRT)", "an assert failed or libc detected memory corruption (double free, invalid free)"],
  7: ["bus error (SIGBUS)", "misaligned memory access or invalid mapping"],
  8: ["arithmetic exception (SIGFPE)", "integer division by zero (or INT_MIN / -1)"],
  9: ["process killed (SIGKILL)", "too much memory or time ran out"],
  11: ["segmentation fault (SIGSEGV)", "invalid memory access: null or dangling pointer, index out of bounds, or recursion too deep (stack overflow)"],
  13: ["broken pipe (SIGPIPE)", "wrote to a pipe nobody reads"],
  25: ["output too large (SIGXFSZ)", "the program wrote more than the limit"],
};

/** Por que o programa terminou com erro (em inglês, como todo o console). */
export function explainRuntime(language: LanguageId, exitCode: number | null, stderr: string): RuntimeExplanation | null {
  if (exitCode === 0 || exitCode === null) return null;

  if (language === "python") {
    const lines = stderr.trimEnd().split("\n");
    const last = [...lines].reverse().find((l) => PY_EXC.test(l.trim()));
    // O frame mais fundo dentro do código do jogador.
    let file: string | undefined;
    let line: number | undefined;
    for (const l of lines) {
      const f = PY_FILE.exec(l);
      if (f && /main\.py$/.test(f[1])) {
        file = f[1];
        line = Number(f[2]);
      }
    }
    if (last) {
      const name = PY_EXC.exec(last.trim())![1];
      return { title: last.trim(), hint: PY_HINTS[name], file, line };
    }
    return { title: `exited with code ${exitCode}`, file, line };
  }

  if (language === "rust") {
    // thread 'main' panicked at main.rs:5:9:
    // index out of bounds: the len is 3 but the index is 7
    const m = /panicked at ([\w./-]+\.rs):(\d+):(\d+):\n(.*)/.exec(stderr);
    if (m) return { title: `panic: ${m[4]}`, hint: RUST_HINT(m[4]), file: m[1], line: Number(m[2]), col: Number(m[3]) };
    if (/stack overflow/.test(stderr)) return { title: "stack overflow", hint: "recursion too deep (or no base case)" };
  }

  if (exitCode > 128 && SIGNALS[exitCode - 128]) {
    const [title, hint] = SIGNALS[exitCode - 128];
    // C/C++: o assert diz onde foi. "main: main.c:12: soma: Assertion `x > 0' failed."
    const a = /([\w./-]+\.(?:c|cpp)):(\d+): .*Assertion `(.*)' failed/.exec(stderr);
    if (a) return { title: `assert failed: ${a[3]}`, file: a[1], line: Number(a[2]) };
    if (/free\(\): |double free|malloc\(\): |corrupted/.test(stderr)) return { title, hint: "libc detected heap corruption: double free, free of an invalid pointer, or a write outside the allocated block" };
    return { title, hint };
  }
  return { title: `exited with code ${exitCode}`, hint: language === "c" || language === "cpp" ? "main returned non-zero (or exit() with an error)" : undefined };
}

const PY_HINTS: Record<string, string> = {
  ZeroDivisionError: "division (or %) by zero",
  IndexError: "list index out of range: check the loop bounds",
  KeyError: "key not in the dictionary: use .get() or check first",
  ValueError: "invalid conversion, e.g. int() of text that isn't a number (leftover space or empty line?)",
  TypeError: "operation between incompatible types, e.g. adding str and int",
  NameError: "name not defined: a typo or a variable used before it exists",
  AttributeError: "the object has no such method or attribute",
  RecursionError: "recursion too deep: missing base case, or switch to a loop",
  EOFError: "input() with no more lines: the program read more than the input has",
  UnboundLocalError: "local variable used before assignment (missing global/nonlocal?)",
  MemoryError: "too much memory",
  OverflowError: "number too large for the operation (float)",
};

function RUST_HINT(msg: string): string | undefined {
  if (/index out of bounds/.test(msg)) return "index out of bounds: check the limits (use .get() to check)";
  if (/called `Option::unwrap\(\)` on a `None`/.test(msg)) return "unwrap() on a None: the value didn't exist";
  if (/called `Result::unwrap\(\)` on an `Err`/.test(msg)) return "unwrap() on an Err: the operation failed (number parse? empty line?)";
  if (/attempt to (add|subtract|multiply).*overflow/.test(msg)) return "arithmetic overflow (Rust checks in debug): use a larger type or wrapping_*";
  if (/attempt to divide by zero/.test(msg)) return "division by zero";
  return undefined;
}
