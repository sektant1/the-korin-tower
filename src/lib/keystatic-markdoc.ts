import { replaceMath } from "./markdoc-math";

export function forEditor(source: string) {
  return replaceMath(source, (tex, display) =>
    `{% ${display ? "equacaoEditor" : "formulaEditor"} tex=${JSON.stringify(tex)} /%}`, false,
    (markdown, kind) => {
      if (kind === "code" && !markdown.startsWith("``") && !markdown.includes("{%")) return markdown;
      return `{% ${kind === "image" ? "imagemEditor" : "codigoEditor"} markdown=${JSON.stringify(markdown)} /%}`;
    });
}

export function fromEditor(source: string) {
  return source.replace(/{%\s+(formulaEditor|equacaoEditor|imagemEditor|codigoEditor)\s+(?:tex|markdown)=("(?:\\.|[^"\\])*")\s+\/%}/g,
    (_, tag: string, encoded: string) => {
      const raw = JSON.parse(encoded) as string;
      if (tag === "equacaoEditor") return `$$\n${raw}\n$$`;
      if (tag === "formulaEditor") return `$${raw}$`;
      return raw;
    });
}
