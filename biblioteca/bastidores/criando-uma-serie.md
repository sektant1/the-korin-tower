---
title: Creating a series
description: From series.yml to the last post, step by step, with a three-part example.
kind: tutorial
series: bastidores
part: 3
tags: [biblioteca, series]
level: 1
date: 2026-11-12
draft: true
---

A series groups posts that should be read in order. Readers see the list of parts, the previous and next buttons, the progress ("2/5 read") and a button that takes them straight to the first unread part.

The example here is a three-part series called "Pointers by hand".

## 1. Declare the series in series.yml

Every series starts in `biblioteca/series.yml`. Add an item to the file:

```yaml {% title="biblioteca/series.yml" %}
- id: bastidores
  title: Bastidores da Biblioteca
  description: Como escrever e publicar posts na Biblioteca.

- id: pointers-by-hand
  title: Ponteiros na unha
  description: De endereço de memória a linked list genérica, em C.
  scene: 6
  en:
    title: Pointers by hand
    description: From memory addresses to a generic linked list, in C.
```

| Field | Required | What it does |
| --- | --- | --- |
| `id` | yes | The identifier used in the posts and in the URL (`/biblioteca/serie/pointers-by-hand`). Lowercase letters, numbers and hyphens only. |
| `title` | yes | The name shown in the index, on the series page and at the top of each part. |
| `description` | no | One or two sentences about what the series covers. |
| `scene` | no | Banner image, from 1 to 8 (the same as the floors). Without it, the site picks a fixed one from the `id`. |
| `en` | no | `title` and `description` for readers browsing in English. |

{% callout type="note" title="The file order is the site order" %}
Series show up in the index in the same order as in `series.yml`, and the volume number (VOL.01, VOL.02...) comes from that position. To feature a new series, put it at the top.
{% /callout %}

{% callout type="warning" title="Don't change the id after publishing" %}
The `id` is in the series URL and it's how each reader's browser stores their progress. To change the displayed name, change only the `title`.
{% /callout %}

### The scenes

| `scene` | Scene |
| ---: | --- |
| 1 | Kame House |
| 2 | World Martial Arts Tournament |
| 3 | Korin Tower |
| 4 | Kami's Lookout |
| 5 | King Kai's Planet |
| 6 | Planet Namek |
| 7 | Cell Games |
| 8 | Sacred World of the Kai |

Every part of the series uses the series' scene, unless a post sets its own `scene:` in the frontmatter.

## 2. Create a folder for the parts

It's not required. It just keeps the repository tidy, with one folder per series and one file per part.

```text {% title="biblioteca/" %}
biblioteca/
├── series.yml
└── pointers-by-hand/
    ├── what-is-a-pointer.md
    ├── pointer-arithmetic.md
    └── generic-linked-list.md
```

The folder name doesn't matter to the site. Each post's URL comes from its file name: `/biblioteca/what-is-a-pointer`.

{% callout type="tip" title="File names without numbers" %}
Avoid `01-what-is-a-pointer.md`: the number becomes part of the URL and goes wrong if you reorder. The order comes from `part`, not from the name.
{% /callout %}

## 3. Link each post to the series

In each part's frontmatter, state the series and the position:

```yaml {% title="pointers-by-hand/what-is-a-pointer.md" %}
---
title: What is a pointer
description: Addresses, the & operator and the * operator.
kind: tutorial
series: pointers-by-hand
part: 1
tags: [c, pointers]
level: 1
date: 2026-11-20
---
```

```yaml {% title="pointers-by-hand/pointer-arithmetic.md" %}
---
title: Pointer arithmetic
kind: tutorial
series: pointers-by-hand
part: 2
tags: [c, pointers, arrays]
level: 2
date: 2026-11-27
---
```

```yaml {% title="pointers-by-hand/generic-linked-list.md" %}
---
title: Generic linked list
kind: tutorial
series: pointers-by-hand
part: 3
tags: [c, pointers, data-structures]
level: 3
date: 2026-12-04
challenges: [linked-list-generica]
---
```

- `series` must be exactly the `id` from `series.yml`.
- `part` sets the order. The numbers don't have to be consecutive: `10`, `20`, `30` works and leaves room to slot in a part without renumbering the others. The site always shows "part 1, 2, 3" in order.
- A series can mix kinds: a tutorial followed by a reference, for example.

## 4. Check before you commit

```sh
npm run dev   # open /biblioteca/serie/pointers-by-hand
npm test      # validates series.yml and every post
```

`npm test` reports the most common mistakes with the file name (the messages are in Portuguese):

| Message | Cause |
| --- | --- |
| `série 'x' não está em series.yml` | A typo in `series:`, or the series was never declared. |
| `série 'x' tem duas partes 2` | Two posts with the same `part`. |
| `'part' deve ser um inteiro >= 1` | `part: 0`, `part: 1.5` or `part: two`. |
| `'scene' vai de 1 a 8` | A scene outside the list. |

## 5. Publishing a little at a time

You can publish before the whole series is done:

- With `draft: true`, the part is visible only to admins.
- With a future `date`, the part shows up on its own on that day. In the example above, the dates Nov 20, Nov 27 and Dec 4 release one part a week without you touching anything.

Readers only see the parts already published: with one part live, the series shows "part 1 of 1" and grows as the others come out. A series with no published part doesn't appear in the index.

{% callout type="important" %}
Drafts and scheduled posts never go into the RSS feed. Each part enters the feed on the day it's published.
{% /callout %}

## 6. Changes after publishing

To reorder, change the `part` numbers. The URLs don't change.

To insert a part in the middle, use an in-between number (`part: 15` between `10` and `20`) or renumber the following ones.

To take a post out of the series, delete the `series` and `part` lines. It stays live as a standalone post.

To end the series, delete its item from `series.yml` and the `series`/`part` lines from the posts. If any post still points to the series, `npm test` tells you.

For the other frontmatter fields, see [Writing a post](doc:escrevendo-um-post). What you can use inside the text is in the [Markdown reference](doc:referencia-do-markdown).
