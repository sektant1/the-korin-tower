---
title: Markdown reference
description: Everything a post's text accepts, with the result right next to it.
kind: referencia
series: bastidores
part: 2
tags: [biblioteca, markdown]
level: 1
date: 2026-11-12
draft: true
challenges: [fizzbuzz]
---

The text uses Markdown with GitHub's extensions (tables, task lists, ~~strikethrough~~), LaTeX formulas and a few tower shortcuts. Raw HTML is ignored.

## Headings and table of contents

Use `##` for sections and `###` for subsections. They go into the table of contents (next to the text on wide screens, or behind the "Contents" button on mobile) and get a `#` anchor on hover, so you can link straight to them.

`####` works, but doesn't go into the table of contents. Don't use `#`: the post title already comes from the frontmatter.

## Links

| Write | Goes to |
| --- | --- |
| `[FizzBuzz](desafio:fizzbuzz)` | [the challenge](desafio:fizzbuzz) |
| `[guide](doc:escrevendo-um-post)` | [another post](doc:escrevendo-um-post) |
| `[section](doc:escrevendo-um-post#series)` | [a section of another post](doc:escrevendo-um-post#series) |
| `[series](serie:bastidores)` | [a series](serie:bastidores) |
| `[site](https://cppreference.com)` | [an external link](https://en.cppreference.com), with a little arrow |

## Code

Blocks with a language get syntax highlighting, a label and the "copy" button. With `title="..."` the file name shows up:

````md
```c title="hello.c"
#include <stdio.h>
```
````

```c title="hello.c"
#include <stdio.h>

int main(void) {
    printf("hello, tower\n");
    return 0;
}
```

```rust
fn main() {
    let v: Vec<u8> = Vec::new(); // allocates nothing
    println!("{}", v.capacity());
}
```

Inline code with backticks: `malloc(sizeof *p)`. Keys with `<kbd>` don't work (raw HTML is ignored); just write `Ctrl+C` as code.

## Callouts

Start a quote with the type between `[! ]`. The title is optional:

```md
> [!TIP] Optional title
> The tip's text.
```

> [!NOTE]
> Extra information you can skip. Also accepts `[!NOTA]` and `[!INFO]`.

> [!TIP] Shortcut
> Something that saves time. Also `[!DICA]`.

> [!IMPORTANT]
> What can't slip by. Also `[!IMPORTANTE]`.

> [!WARNING]
> A common trap. Also `[!CUIDADO]` and `[!ATENCAO]`.

> [!CAUTION] Undefined behavior
> It might wipe your hard drive (or worse: work on your machine). Also `[!PERIGO]`.

> [!SPOILER] Exercise answer
> Stays closed until someone clicks it. Good for solutions.

Without a title, the callout uses the reader's language for the default label ("Tip" or "Dica", and so on).

A plain quote (without `[! ]`) is still a quote:

> Talk is cheap. Show me the code.

## Math

Inline with `$...$`: the cost is $O(n \log n)$. As a block with `$$`:

$$
\sum_{i=1}^{n} i = \frac{n(n+1)}{2}
$$

## Tables and lists

| Type | Typical size (x86-64) |
| --- | ---: |
| `char` | 1 |
| `int` | 4 |
| `void *` | 8 |

1. Numbered lists
2. and bulleted ones:
   - nested too

- [x] task lists
- [ ] work as well

## Images

Store them in `biblioteca/assets/` and use the relative path:

```md
![Call stack](./assets/stack.png)
```

PNG, JPG, GIF, WebP and SVG. Always write the alt text, because that's what the screen reader reads.

---

A line with just `---` becomes a separator, like the one above.
