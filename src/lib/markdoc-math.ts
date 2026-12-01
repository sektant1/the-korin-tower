const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;

type RenderMath = (tex: string, display: boolean) => string;
type RenderMarkdown = (markdown: string, kind: "code" | "image") => string;
const IMAGE_RE = /^!\[(?:\\.|[^\]\\])*\]\((?:<[^>\n]+>|[^)\s]+)(?:[ \t]+(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'))?\)/;

function replaceInline(line: string, render: RenderMath, renderMarkdown?: RenderMarkdown): string {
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
      let end = line.indexOf(run, i + run.length);
      while (end >= 0 && (line[end - 1] === "`" || line[end + run.length] === "`")) {
        end = line.indexOf(run, end + 1);
      }
      if (end < 0) {
        out += run;
        i += run.length;
        continue;
      }
      const markdown = line.slice(i, end + run.length);
      out += renderMarkdown ? renderMarkdown(markdown, "code") : markdown;
      i = end + run.length;
      continue;
    }
    if (renderMarkdown && c === "!" && line[i - 1] !== "\\") {
      const image = IMAGE_RE.exec(line.slice(i));
      if (image) {
        out += renderMarkdown(image[0], "image");
        i += image[0].length;
        continue;
      }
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
          out += render(line.slice(body0, j), false);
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

export function replaceMath(source: string, render: RenderMath, preserveLines = false, renderMarkdown?: RenderMarkdown): string {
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
        out.push(render(block.slice(0, -2).trim(), true));
        if (preserveLines) out.push(...Array<string>(end - k).fill(""));
        k = end;
        continue;
      }
    }
    out.push(replaceInline(line, render, renderMarkdown));
  }
  return out.join("\n");
}
