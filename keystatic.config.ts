import { collection, config, fields } from "@keystatic/core";
import { block, inline, wrapper } from "@keystatic/core/content-components";
import { createElement } from "react";
import { DOC_KINDS } from "./src/lib/biblioteca/kinds";
import { GIFS } from "./src/lib/gifs";
import { forEditor, fromEditor } from "./src/lib/keystatic-markdoc";
import { LANGUAGES } from "./src/lib/languages";

const title = (label: string) => fields.slug({ name: { label, validation: { isRequired: true } } });
const text = (label: string, multiline = false) => fields.text({ label, multiline });
const list = (label: string, item: string, multiline = false) => fields.array(text(item, multiline), {
  label,
  itemLabel: (props) => props.value,
});
const order = () => fields.integer({ label: "Ordem", defaultValue: 1, validation: { min: 1, isRequired: true } });
const translation = <K extends "title" | "name" | "nome">(key: K, label: string) => ({
  [key]: text(label),
}) as Record<K, ReturnType<typeof text>>;
const translatedDescription = <K extends "title" | "name">(key: K, label: string) =>
  fields.object({ ...translation(key, label), description: text("Descrição", true) }, { label: "Inglês" });

const calloutTypes = [
  { value: "note", label: "Nota" },
  { value: "tip", label: "Dica" },
  { value: "important", label: "Importante" },
  { value: "warning", label: "Cuidado" },
  { value: "caution", label: "Perigo" },
  { value: "spoiler", label: "Spoiler" },
] as const;

const decoder = new TextDecoder();
const encoder = new TextEncoder();

function content(label: string): ReturnType<typeof fields.markdoc> {
  const tex = { tex: fields.text({ label: "LaTeX", validation: { isRequired: true } }) };
  const markdown = { markdown: fields.text({ label: "Markdown", validation: { isRequired: true } }) };
  const field = fields.markdoc({
    label,
    extension: "md",
    options: { image: false, codeBlock: { schema: { title: text("Título"), process: fields.checkbox({ label: "Processar Markdoc", defaultValue: true }) } } },
    components: {
      callout: wrapper({
        label: "Aviso",
        schema: {
          type: fields.select({ label: "Tipo", options: calloutTypes, defaultValue: "note" }),
          title: text("Título"),
        },
      }),
      formulaEditor: inline({ label: "Fórmula LaTeX", schema: tex, ContentView: ({ value }) => value.tex }),
      equacaoEditor: block({ label: "Equação LaTeX", schema: { tex: fields.text({ label: "LaTeX", multiline: true, validation: { isRequired: true } }) } }),
      imagemEditor: inline({ label: "Imagem do repositório", schema: markdown, ContentView: ({ value }) => value.markdown }),
      codigoEditor: inline({ label: "Exemplo de sintaxe", schema: markdown, ContentView: ({ value }) => value.markdown }),
    },
  });
  return {
    ...field,
    parse(value, args) {
      const content = args.content && encoder.encode(forEditor(decoder.decode(args.content)));
      return field.parse(value, { ...args, content });
    },
    serialize(value, args) {
      const result = field.serialize(value, args);
      const content = result.content && encoder.encode(fromEditor(decoder.decode(result.content)));
      return { ...result, content };
    },
  };
}

const body = { contentField: "body" } as const;
const checker = () => fields.conditional(
  fields.select({
    label: "Corretor",
    options: [{ value: "exact", label: "Saída exata" }, { value: "ppm", label: "Imagem PPM" }],
    defaultValue: "exact",
  }),
  {
    exact: fields.empty(),
    ppm: fields.object({
      tolerance: fields.integer({ label: "Tolerância por canal", defaultValue: 2, validation: { min: 0, max: 255 } }),
      maxBadRatio: fields.number({ label: "Proporção máxima de pixels diferentes", defaultValue: 0.005, step: 0.001, validation: { min: 0, max: 1 } }),
    }),
  },
);

export default config({
  storage: { kind: "local" },
  ui: {
    brand: {
      name: "A Torre de Korin",
      mark: () => createElement("img", { src: GIFS.sphere.src, width: 24, height: 24, alt: "" }),
    },
  },
  collections: {
    andares: collection({
      label: "Andares", path: "conteudo/andares/*", slugField: "nome", columns: ["nome", "ordem"],
      schema: {
        nome: title("Nome"),
        ordem: order(),
        imagem: fields.text({ label: "Imagem", description: "Use /andares/arquivo, a partir de public/.", validation: { isRequired: true } }),
        foco: text("Foco da imagem"),
        emObras: fields.checkbox({ label: "Em obras" }),
        en: fields.object({ nome: text("Nome") }, { label: "Inglês" }),
      },
    }),
    categorias: collection({
      label: "Categorias", path: "conteudo/categorias/*", slugField: "name", columns: ["name", "order"],
      schema: { name: title("Nome"), icon: text("Ícone"), description: text("Descrição", true), order: order(), en: translatedDescription("name", "Nome") },
    }),
    trilhas: collection({
      label: "Trilhas", path: "conteudo/trilhas/*", slugField: "title", columns: ["title", "order"],
      schema: {
        title: title("Título"), description: text("Descrição", true), order: order(),
        steps: list("Passos (slugs dos desafios, sem categoria)", "Slug"),
        en: translatedDescription("title", "Título"),
      },
    }),
    series: collection({
      label: "Séries", path: "conteudo/series/*", slugField: "title", columns: ["title", "order"],
      schema: {
        title: title("Título"), description: text("Descrição", true), order: order(),
        scene: fields.integer({ label: "Andar do cenário", validation: { min: 1 } }),
        en: translatedDescription("title", "Título"),
      },
    }),
    mural: collection({
      label: "Mural", path: "conteudo/mural/*", slugField: "pt", columns: ["data", "pt"],
      schema: {
        pt: title("Texto em português"), en: text("Texto em inglês", true),
        data: fields.date({ label: "Data", validation: { isRequired: true } }),
      },
    }),
    fatos: collection({
      label: "Fatos", path: "conteudo/fatos/*", slugField: "pt", columns: ["pt"],
      schema: { pt: title("Texto em português (Markdoc)"), en: text("Texto em inglês (Markdoc)", true) },
    }),
    posts: collection({
      label: "Posts", path: "biblioteca/**", slugField: "title", format: body, columns: ["title", "date"],
      schema: {
        title: title("Título"), slug: text("Slug público (opcional)"), description: text("Descrição", true),
        kind: fields.select({ label: "Tipo", options: Object.entries(DOC_KINDS).map(([value, { label }]) => ({ value, label })), defaultValue: "artigo" }),
        series: fields.relationship({ label: "Série", collection: "series" }),
        part: fields.integer({ label: "Parte na série", validation: { min: 1 } }),
        tags: list("Tags", "Tag"),
        date: fields.date({ label: "Publicação (post original)" }),
        updated: fields.date({ label: "Atualização" }),
        challenges: list("Desafios relacionados", "Slug"),
        level: fields.integer({ label: "Nível", validation: { min: 1, max: 5 } }),
        scene: fields.integer({ label: "Andar do cenário", validation: { min: 1 } }),
        draft: fields.checkbox({ label: "Rascunho" }),
        body: content("Post"),
      },
    }),
    desafios: collection({
      label: "Desafios", path: "challenges/**/README", slugField: "title", format: body, columns: ["title", "floor"],
      schema: {
        title: title("Título"), slug: text("Slug público (opcional)"), category: text("Categoria (opcional)"),
        difficulty: fields.integer({ label: "Dificuldade", validation: { min: 1, max: 5, isRequired: true } }),
        floor: fields.integer({ label: "Andar", validation: { min: 1, isRequired: true } }),
        tags: list("Tags", "Tag"),
        languages: fields.multiselect({ label: "Linguagens", options: Object.entries(LANGUAGES).map(([value, { label }]) => ({ value, label })) }),
        timeLimitMs: fields.integer({ label: "Tempo por teste (ms)", validation: { min: 1, max: 5000 } }),
        memoryLimitMb: fields.integer({ label: "Memória (MB)", validation: { min: 1, max: 512 } }),
        order: fields.integer({ label: "Ordem" }),
        hints: list("Dicas (Markdoc)", "Dica", true),
        checker: checker(),
        kind: fields.select({ label: "Tipo", options: [{ value: "stdio", label: "Entrada e saída padrão" }], defaultValue: "stdio" }),
        body: content("Enunciado"),
      },
    }),
    desafiosEn: collection({
      label: "Desafios em inglês", path: "challenges/**/README.en", slugField: "title", format: body, columns: ["title"],
      schema: { title: title("Título"), hints: list("Dicas (Markdoc)", "Dica", true), body: content("Enunciado") },
    }),
  },
});
