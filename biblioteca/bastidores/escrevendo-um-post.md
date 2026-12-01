---
title: Writing a post
description: Where the files live, what goes in the frontmatter, and how series, drafts and scheduling work.
kind: guia
series: bastidores
part: 1
tags: [biblioteca, markdown]
date: 2026-11-12
draft: true
---

Every Library post is a `.md` file inside the repository's `biblioteca/` folder. To edit it, run `npm run dev` locally and open `/keystatic` → **Posts**. The editor saves to Git working files, not to the database. The next deploy publishes your committed changes.

## Where the file goes

Any `.md` inside `biblioteca/` (in any subfolder) becomes a post. Subfolders are just for organizing; the URL comes from the file name:

```text {% title="layout" %}
biblioteca/
├── assets/                        ← images
│   └── stack.png
├── pointers/
│   ├── 01-what-is-a-pointer.md    ← /biblioteca/01-what-is-a-pointer
│   └── arithmetic.md
└── gdb-reference.md               ← /biblioteca/gdb-reference
```

Left out: `README.md`, files starting with `_` (good for notes) and everything inside `assets/`.

{% callout type="tip" title="Pretty URLs" %}
The file name becomes the URL. To change it without renaming, use `slug: another-name` in the frontmatter. Lowercase letters, numbers and hyphens only.
{% /callout %}

## The frontmatter

The block between `---` at the top of the file says what the post is:

```yaml {% title="full frontmatter" %}
---
title: Pointers without fear        # required
date: 2026-11-12                    # required (YYYY-MM-DD)
description: One sentence shown in the list and in the feed.
kind: tutorial                      # tutorial | guia | referencia | artigo
series: pointers-by-hand            # filename of a series, without .yaml
part: 1                             # position in the series
tags: [c, pointers, memory]
level: 2                            # 1 to 5 dragon balls
challenges: [linked-list-generica]  # challenges to practice with
updated: 2026-11-20                 # when you revised it
draft: true                         # only admins see it
---
```

| Field | What it's for |
| --- | --- |
| `kind` | The colored badge and the index filter. Without it, the post is an `artigo` (article). |
| `tags` | The tag filter and the "see also" box at the end of each post. |
| `level` | Shows the difficulty with dragon balls, on the same scale as the challenges. |
| `challenges` | Generates the "Practice in the tower" box and, on the challenge page, a link back under "Recommended reading". |
| `updated` | Shows as "updated on" and moves the post to the top of the list. |

### The four kinds

A tutorial (`tutorial`) is step by step, from zero to working, for someone following along. A guide (`guia`) solves a specific problem, like "how to debug a segfault with gdb". A reference (`referencia`) is for quick lookup, the page that stays open in a tab with tables, flags or APIs. An article (`artigo`) is everything else: explanation, history, opinion.

## Series

A series is a sequence of posts read in order. Create it in **Séries** in Keystatic, or add a file:

```yaml {% title="conteudo/series/pointers-by-hand.yaml" %}
title: Ponteiros na unha
description: De endereço de memória a linked list genérica.
order: 2
en:
  title: Pointers by hand
  description: From memory addresses to a generic linked list.
```

And in each post of the series, `series: pointers-by-hand` and `part: 1`, `part: 2`... The list of series in the index, the series page, the "part 2 of 5", the previous/next buttons and the reading progress are all generated from that.

{% callout type="note" %}
The index sorts series by `order`. A series with no published post doesn't show up.
{% /callout %}

## Languages

The site shows each reader their language (Portuguese in Brazil, English elsewhere, or whatever they pick in the header switch). A post is shown as written. To offer a second language, put a `post.en.md` next to `post.md`: its frontmatter only needs `title` (and optionally `description`), and its body replaces the original for English readers. Everything else (date, tags, series, slug) comes from the original. The `en:` block in each series file does the same for series titles.

## Drafts and scheduling

- `draft: true`: the post only shows up for admins (and for everyone running `npm run dev`), with the DRAFT banner.
- `date` in the future: the post stays hidden until that day arrives (Brasília time zone). Use it to schedule a post.

Neither goes into the RSS feed.

## Checking before you commit

```sh
npm run dev   # open /biblioteca: drafts show up, text updates on save
npm test      # loads the whole folder and flags bad frontmatter
```

{% callout type="warning" title="A typo takes down the index" %}
A post with invalid frontmatter (a series that doesn't exist, a repeated `part`, a bad date) makes the index show the error instead of the list. `npm test` catches it before the deploy.
{% /callout %}

What you can write inside the text is in the [Markdown reference](doc:referencia-do-markdown).
