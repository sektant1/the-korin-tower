// Render de Conteúdo: todo texto do site (enunciados, notas, dicas, fatos e posts) é Markdoc
// (Markdown + tags {% %}) e passa por aqui. O Markdoc faz o parse e as tags (callout, título
// de bloco de código, math, task list); o HTML segue pela mesma cadeia rehype de sempre
// (KaTeX, highlight.js, âncoras e sumário), então as classes e o CSS não mudam.
// Conteúdo escrito por quem administra (confiável); HTML cru vira texto (o Tokenizer não lê HTML).
import Markdoc, { type Config, type Node, type RenderableTreeNode, type Schema } from "@markdoc/markdoc";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import rehypeParse from "rehype-parse";
import rehypeStringify from "rehype-stringify";
import { unified } from "unified";
import type { Locale } from "../i18n/config";
import rehypeMathNowrap from "./rehype-math-nowrap";

export interface TocEntry {
  id: string;
  text: string;
  depth: 2 | 3;
}

/** `post`: âncoras, sumário, moldura de código e atalhos de link. `enunciado`: texto simples de desafio. */
export type RenderMode = { kind: "post" } | { kind: "enunciado"; slug?: string };

export const CALLOUTS = {
  note: { label: "Nota", en: "Note" },
  tip: { label: "Dica", en: "Tip" },
  important: { label: "Importante", en: "Important" },
  warning: { label: "Cuidado", en: "Warning" },
  caution: { label: "Perigo", en: "Caution" },
  spoiler: { label: "Spoiler", en: "Spoiler" },
} as const;
type CalloutKind = keyof typeof CALLOUTS;

/** "Ponteiros & Memória!" → "ponteiros-memoria" */
export function slugify(s: string): string {
  return (
    s
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "secao"
  );
}

// O pacote é CommonJS: as classes vêm do default export.
const { Tag } = Markdoc;

/* ---------- math: protegida antes do Markdoc ---------- */

// Dentro de math, `\,`, `\{` e `\\` são LaTeX, não escapes de Markdown. Cada fórmula vira uma
// tag interna {% math i=N /%} antes do parse, e o LaTeX cru volta na transformação.
// Regra do `$` (a do Pandoc): abre colado no texto, fecha colado e sem dígito logo depois,
// então "custa $5 e $10" não vira fórmula.
interface Protected {
  source: string;
  math: string[];
}

const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;

function protectInline(line: string, math: string[]): string {
  let out = "";
  let i = 0;
  while (i < line.length) {
    const c = line[i];
    if (c === "\\" && line[i + 1] === "$") {
      out += "\\$";
      i += 2;
      continue;
    }
    if (c === "`") {
      // código inline: copia até a mesma quantidade de crases
      const run = /^`+/.exec(line.slice(i))![0];
      const end = line.indexOf(run, i + run.length);
      if (end < 0) {
        out += run;
        i += run.length;
        continue;
      }
      out += line.slice(i, end + run.length);
      i = end + run.length;
      continue;
    }
    if (c === "$") {
      const display = line[i + 1] === "$";
      const open = display ? 2 : 1;
      const body0 = i + open;
      if (line[body0] && !/\s/.test(line[body0])) {
        let j = body0;
        while (j < line.length) {
          j = line.indexOf(display ? "$$" : "$", j);
          if (j < 0) break;
          if (line[j - 1] === "\\") {
            j++;
            continue;
          }
          const after = line[j + open];
          if (!/\s/.test(line[j - 1]) && !(after && /\d/.test(after))) break;
          j++;
        }
        if (j > body0) {
          math.push(line.slice(body0, j));
          out += `{% math i=${math.length - 1} /%}`;
          i = j + open;
          continue;
        }
      }
    }
    out += c;
    i++;
  }
  return out;
}

function protectMath(source: string): Protected {
  const math: string[] = [];
  const lines = source.split("\n");
  const out: string[] = [];
  let fence: string | null = null;
  for (let k = 0; k < lines.length; k++) {
    const line = lines[k];
    const f = FENCE_RE.exec(line);
    if (fence) {
      if (f && f[1][0] === fence[0] && f[1].length >= fence.length && !line.trim().slice(f[1].length)) fence = null;
      out.push(line);
      continue;
    }
    if (f) {
      fence = f[1];
      out.push(line);
      continue;
    }
    const t = line.trim();
    // Bloco: $$ sozinho na linha, até a linha que termina em $$ (como o remark-math;
    // `$$x$$` numa linha só é inline). O número de linhas se mantém.
    if (t === "$$") {
      let end = -1;
      for (let l = k + 1; l < lines.length; l++) {
        if (lines[l].trim().endsWith("$$")) {
          end = l;
          break;
        }
      }
      if (end >= 0) {
        const block = lines.slice(k + 1, end + 1).join("\n").trim();
        math.push(block.slice(0, -2).trim());
        out.push(`{% math i=${math.length - 1} display=true /%}`, ...Array<string>(end - k).fill(""));
        k = end;
        continue;
      }
    }
    out.push(protectInline(line, math));
  }
  return { source: out.join("\n"), math };
}

/* ---------- Markdoc ---------- */

const mathTag: Schema = {
  selfClosing: true,
  attributes: { i: { type: Number, required: true }, display: { type: Boolean, default: false } },
  transform(node: Node, config: Config) {
    const tex = (config.variables?.__math as string[] | undefined)?.[node.attributes.i as number] ?? "";
    if (node.attributes.display) return new Tag("div", { class: "math math-display" }, [tex]);
    const span = new Tag("span", { class: "math math-inline" }, [tex]);
    // `$$x$$` sozinho na linha: o Markdoc trata a tag como bloco; o texto continua sendo um parágrafo.
    return node.inline ? span : new Tag("p", {}, [span]);
  },
};

const callout: Schema = {
  render: "aside",
  children: ["paragraph", "tag", "list", "fence", "blockquote", "table", "image", "heading", "hr"],
  attributes: {
    type: { type: String, default: "note", matches: Object.keys(CALLOUTS), errorLevel: "critical" },
    title: { type: String },
  },
  transform(node: Node, config: Config) {
    const kind = node.attributes.type as CalloutKind;
    const en = config.variables?.locale === "en";
    const title = (node.attributes.title as string | undefined)?.trim() || (en ? CALLOUTS[kind].en : CALLOUTS[kind].label);
    const spoiler = kind === "spoiler";
    return new Tag(spoiler ? "details" : "aside", { class: `callout callout-${kind}` }, [
      new Tag(spoiler ? "summary" : "p", { class: "callout-title" }, [title]),
      ...node.transformChildren(config),
    ]);
  },
};

const fence: Schema = {
  attributes: {
    content: { type: String, render: false, required: true },
    language: { type: String, render: false },
    process: { type: Boolean, render: false, default: true },
    title: { type: String, render: false },
  },
  transform(node: Node, config: Config) {
    const { language, title, content } = node.attributes as { language?: string; title?: string; content: string };
    const children = node.children.length ? node.transformChildren(config) : [content];
    const attrs: Record<string, string> = {};
    if (language) attrs.class = `language-${language}`;
    if (title) attrs["data-title"] = title;
    return new Tag("pre", {}, [new Tag("code", attrs, children)]);
  },
};

const TASK_RE = /^\[([ xX])\] /;

/** `- [x] feito` → checkbox marcado (como o GFM). */
function taskMarker(children: RenderableTreeNode[]): boolean | null {
  const first = children[0];
  if (typeof first === "string") {
    const m = TASK_RE.exec(first);
    if (!m) return null;
    children[0] = first.slice(m[0].length);
    return m[1] !== " ";
  }
  if (Tag.isTag(first) && first.name === "p") return taskMarker(first.children);
  return null;
}

const item: Schema = {
  ...Markdoc.nodes.item,
  transform(node: Node, config: Config) {
    const children = node.transformChildren(config);
    const checked = taskMarker(children);
    if (checked === null) return new Tag("li", {}, children);
    const box = new Tag("input", checked ? { type: "checkbox", checked: "", disabled: "" } : { type: "checkbox", disabled: "" });
    return new Tag("li", { class: "task-list-item" }, [box, " ", ...children]);
  },
};

const list: Schema = {
  ...Markdoc.nodes.list,
  transform(node: Node, config: Config) {
    const children = node.transformChildren(config);
    const tasks = children.some((c) => Tag.isTag(c) && c.attributes.class === "task-list-item");
    const attrs = node.transformAttributes(config);
    return new Tag(node.attributes.ordered ? "ol" : "ul", tasks ? { ...attrs, class: "contains-task-list" } : attrs, children);
  },
};

const CONFIG: Config = {
  tags: { callout, math: mathTag },
  nodes: {
    fence,
    item,
    list,
    s: { ...Markdoc.nodes.s, render: "del" },
    // sem o <article> que o Markdoc põe em volta
    document: { ...Markdoc.nodes.document, transform: (node: Node, config: Config) => node.transformChildren(config) },
  },
};

const tokenizer = new Markdoc.Tokenizer({ linkify: true });

function parse(source: string) {
  const p = protectMath(source.replace(/\r\n/g, "\n"));
  return { ast: Markdoc.parse(tokenizer.tokenize(p.source)), math: p.math };
}

/** Erros de Markdoc (tag desconhecida, não fechada, atributo inválido). Vazio = ok. */
export function validarConteudo(source: string): string[] {
  const { ast } = parse(source);
  return Markdoc.validate(ast, CONFIG)
    .filter((e) => e.error.level !== "debug" && e.error.level !== "info")
    .map((e) => `linha ${(e.lines[0] ?? 0) + 1}: ${e.error.message}`);
}

/* ---------- rehype: o mesmo acabamento de antes ---------- */

interface HNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HNode[];
}

function walk(node: HNode, fn: (n: HNode, parent: HNode | null, index: number) => void, parent: HNode | null = null, index = 0) {
  fn(node, parent, index);
  node.children?.forEach((c, i) => walk(c, fn, node, i));
}

function textOf(n: HNode): string {
  if (n.type === "text") return n.value ?? "";
  return (n.children ?? []).map(textOf).join("");
}

/** Atalhos de link e imagem dos posts. */
function rewriteUrl(url: string): string {
  if (url.startsWith("desafio:")) return `/desafio/${url.slice(8)}`;
  if (url.startsWith("doc:")) {
    const [slug, hash] = url.slice(4).split("#");
    return `/biblioteca/${slug}${hash ? `#${hash}` : ""}`;
  }
  if (url.startsWith("serie:")) return `/biblioteca/serie/${url.slice(6)}`;
  if (url.startsWith("./assets/")) return `/biblioteca-assets/${url.slice(9)}`;
  return url;
}

interface VFileLike {
  data: Record<string, unknown>;
}

/** Posts: âncoras e sumário nos títulos, links externos marcados, moldura nos blocos de código. */
function rehypePost() {
  return (tree: HNode, file: VFileLike) => {
    const toc: TocEntry[] = [];
    const used = new Map<string, number>();
    const en = file.data.locale === "en";
    walk(tree, (node, parent, index) => {
      if (node.type !== "element") return;
      const props = (node.properties ??= {});
      if (node.tagName === "h2" || node.tagName === "h3" || node.tagName === "h4") {
        const text = textOf(node).trim();
        let id = slugify(text);
        const n = used.get(id) ?? 0;
        used.set(id, n + 1);
        if (n) id = `${id}-${n + 1}`;
        props.id = id;
        if (node.tagName !== "h4") toc.push({ id, text, depth: node.tagName === "h2" ? 2 : 3 });
        node.children = [
          ...(node.children ?? []),
          {
            type: "element",
            tagName: "a",
            properties: { href: `#${id}`, className: ["h-anchor"], ariaLabel: en ? `Link to section ${text}` : `Link para a seção ${text}` },
            children: [{ type: "text", value: "#" }],
          },
        ];
        return;
      }
      if (node.tagName === "a" && typeof props.href === "string") {
        const href = (props.href = rewriteUrl(props.href));
        if (/^https?:\/\//.test(href)) {
          props.rel = ["noopener", "noreferrer"];
          props.className = ["ext"];
        }
        return;
      }
      if (node.tagName === "img" && typeof props.src === "string") {
        props.src = rewriteUrl(props.src);
        props.loading = "lazy";
        return;
      }
      // ```c {% title="main.c" %} → moldura com cabeçalho; o botão de copiar entra no cliente (DocEnhancer).
      if (node.tagName === "pre" && parent && parent.tagName !== "div") {
        const code = node.children?.find((c) => c.tagName === "code");
        if (!code) return;
        const cls = (code.properties?.className as string[] | undefined) ?? [];
        const lang = cls.find((c) => c.startsWith("language-"))?.slice(9) ?? "";
        const title = typeof code.properties?.dataTitle === "string" ? code.properties.dataTitle : "";
        if (code.properties) delete code.properties.dataTitle;
        const head: HNode[] = [];
        if (title) head.push({ type: "element", tagName: "span", properties: { className: ["code-title"] }, children: [{ type: "text", value: title }] });
        if (lang) head.push({ type: "element", tagName: "span", properties: { className: ["code-lang"] }, children: [{ type: "text", value: lang }] });
        parent.children![index] = {
          type: "element",
          tagName: "div",
          properties: { className: ["code-box"] },
          children: [{ type: "element", tagName: "div", properties: { className: ["code-head"] }, children: head }, node],
        };
      }
    });
    file.data.toc = toc;
  };
}

/** Enunciados: só `./assets/x` → `/challenge-assets/<slug>/x`. */
function rehypeEnunciado() {
  return (tree: HNode, file: VFileLike) => {
    const slug = file.data.slug as string | undefined;
    walk(tree, (node) => {
      if (node.type !== "element") return;
      if (node.properties?.dataTitle !== undefined) delete node.properties.dataTitle;
      if (!slug) return;
      for (const k of ["src", "href"] as const) {
        const v = node.properties?.[k];
        if (typeof v === "string" && v.startsWith("./assets/")) node.properties![k] = `/challenge-assets/${slug}/${v.slice(9)}`;
      }
    });
  };
}

const base = () =>
  unified()
    .use(rehypeParse, { fragment: true })
    .use(rehypeKatex)
    .use(rehypeMathNowrap)
    .use(rehypeHighlight, { detect: false, ignoreMissing: true });
const postProcessor = base().use(rehypePost).use(rehypeStringify);
const enunciadoProcessor = base().use(rehypeEnunciado).use(rehypeStringify);

export async function renderConteudo(source: string, opts: { mode: RenderMode; locale?: Locale }): Promise<{ html: string; toc: TocEntry[] }> {
  const { ast, math } = parse(source);
  const locale = opts.locale ?? "pt";
  // Tolerante: tag inválida não derruba a página (o seed/verify é quem barra com validarConteudo).
  const tree = Markdoc.transform(ast, { ...CONFIG, variables: { locale, __math: math } });
  const html = Markdoc.renderers.html(tree);
  const processor = opts.mode.kind === "post" ? postProcessor : enunciadoProcessor;
  const file = await processor.process({ value: html, data: { locale, slug: opts.mode.kind === "enunciado" ? opts.mode.slug : undefined } });
  return { html: String(file), toc: (file.data.toc as TocEntry[] | undefined) ?? [] };
}
