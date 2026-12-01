---
title: Creating a challenge
description: "From an empty folder to a live challenge: statement, templates, solution, tests, hidden driver, translation and verification, with a complete example."
kind: guia
series: bastidores
part: 4
tags: [desafios, testes]
date: 2026-11-26
draft: true
challenges: [fizzbuzz, tabela-hash]
---

A tower challenge is a folder in `challenges/`. There's no admin panel or database to edit: the files are the challenge, and `npm run seed` copies everything into the database on deploy.

The example in this guide is a new challenge, "Sum of evens", built from scratch.

## 1. Create the folder

The folder goes in `challenges/<category>/<slug>/`. The category must exist in `conteudo/categorias/`, and the slug (folder name) becomes the URL: `/desafio/soma-dos-pares`. Run `npm run dev` and open `/keystatic` → **Desafios** (or **Desafios em inglês**) to edit the READMEs. Use `<category>/<slug>` as the entry path. Write the templates, drivers, solutions and tests in your code editor.

```
challenges/algoritmos/soma-dos-pares/
  README.md            statement + configuration (Portuguese)
  README.en.md         English statement (optional, recommended)
  template.c           starting code, one per language
  template.py
  solution.c           reference solution (optional, but do it)
  solution.py
  tests/public/01-exemplo.in    tests the player can see
  tests/public/01-exemplo.out
  tests/hidden/02-grande.in     tests that only run on :submit
  tests/hidden/02-grande.out
```

## 2. Write the README.md

The top of the file is the configuration (YAML frontmatter). The rest is the statement in Markdown, with formulas in `$...$`.

````markdown {% title="challenges/algoritmos/soma-dos-pares/README.md" %}
---
title: Soma dos pares
difficulty: 1
floor: 1
tags: [laços, entrada-e-saída]
languages: [c, cpp, rust, python]
timeLimitMs: 1000
order: 9
hints:
  - "Um número é par quando `n % 2 == 0`."
  - "Cuidado: a soma passa de 2^31. Use 64 bits."
---

Some todos os números pares de uma lista.

## Entrada

Uma linha com $N$ ($1 \le N \le 10^5$) e uma linha com $N$ inteiros entre $-10^9$ e $10^9$.

## Saída

A soma dos pares.

## Exemplo

Entrada:
```
5
1 2 3 4 5
```
Saída:
```
6
```
````

| Field | What it is |
|---|---|
| `title` | the challenge's name |
| `difficulty` | 1 to 5. Worth 100 × difficulty in points |
| `floor` | the tower floor, from 1 to the number of files in `conteudo/andares/`. Independent of difficulty |
| `languages` | `c`, `cpp`, `rust`, `python`. Each needs a `template.<ext>` |
| `timeLimitMs` | limit **per test**, calibrated in C (default 2000, maximum 5000). Python gets 3x |
| `checker` | `exact` (default) or `{ type: ppm, tolerance: 2, maxBadRatio: 0.01 }` for images |
| `hints` | Markdown hints, revealed one at a time. Each one takes 20% off the points |
| `order` | position inside the category |

## 3. The English version

Readers outside Brazil (or anyone who picks English in the header) see `README.en.md` when it exists. Its frontmatter only has `title` and `hints`; everything else (difficulty, languages, limits, tests) comes from `README.md`. The body is the translated statement.

````markdown {% title="challenges/algoritmos/soma-dos-pares/README.en.md" %}
---
title: Sum of evens
hints:
  - "A number is even when `n % 2 == 0`."
  - "Careful: the sum goes past 2^31. Use 64 bits."
---

Add up every even number in a list.

## Input
...
````

- The hints must match one to one: same count and same order as in `README.md`. The loader refuses the challenge otherwise.
- Don't translate what the program prints. If the expected output has words like `sim`/`nao` or `erro`, keep them and say in the English statement that they're part of the output.
- `NOTES.en.md` translates `NOTES.md`, the same way.
- A challenge without `README.en.md` shows up in Portuguese for everyone. `npm run verify` lists the ones still missing a translation.

Category files (`conteudo/categorias/`) and track files (`conteudo/trilhas/`) get an `en:` block with `name`/`title` and `description`.

## 4. Templates: just the starting point

The template is what shows up in the editor. It doesn't solve anything: it brings the `#include`/`use`/`import` the challenge needs and an empty `main`.

```c {% title="template.c" %}
#include <stdio.h>

int main(void) {
    /* your code here */
    return 0;
}
```

```python {% title="template.py" %}
import sys

# your code here
```

Only include the imports the reference solution uses. If the challenge is about writing a heap, don't import `heapq` in the Python template.

## 5. The reference solution

`solution.<ext>` is the official answer. It's the proof that the challenge can be solved within the time limit, and it unlocks for the player when they solve it or give up.

```c {% title="solution.c" %}
#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 1;
    long long sum = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        scanf("%lld", &x);
        if (x % 2 == 0) sum += x;
    }
    printf("%lld\n", sum);
    return 0;
}
```

Write the Python solution with fast input (`sys.stdin.buffer.read().split()`) when the input is large: it runs in the player's browser, and the heaviest test has to fit within the limit.

## 6. Tests

Each test is a pair `NN-name.in` / `NN-name.out` with the input and the expected output, exactly what the program reads and writes.

- `tests/public/`: shown in the statement and run on `:test`. Put the example and one or two simple cases there.
- `tests/hidden/`: only run on `:submit`. That's where the edge cases go (empty list, negatives, the largest N) and the big tests that take down the slow solution.

The comparison ignores trailing spaces, CRLF and empty lines at the end. Other than that, it's exact.

Hidden tests aren't secret: the panel shows the input and output of all of them (cut at 8 KB). They exist so the player doesn't have to test the edges alone, not to hide the answer.

> Generate the `.out` files by running the reference solution, never by hand: `python3 solution.py < tests/hidden/02-grande.in > tests/hidden/02-grande.out`.

### How much fits

The whole batch (compiling and running every test) gets **5 seconds**. In practice:

- up to about 3 MB of input across all tests;
- the heaviest test in C should run in under half of `timeLimitMs` (`verify` warns with ⚠ when it goes over);
- each test's output up to 2 MB.

## 7. Hidden driver (the player only writes the function)

LeetCode style: the player implements a function or class and doesn't write `main`. For that, create `driver.<ext>`: it's appended **after** the player's code, reads stdin, calls the function and prints.

```c {% title="template.c" %}
#include <stdint.h>

/* returns the sum of the evens in v[0..n) */
int64_t sum_evens(const int64_t *v, int n);
```

```c {% title="driver.c" %}
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 1;
    int64_t *v = malloc(sizeof *v * (size_t)n);
    for (int i = 0; i < n; i++) scanf("%lld", (long long *)&v[i]);
    printf("%lld\n", (long long)sum_evens(v, n));
    free(v);
    return 0;
}
```

- The driver sees everything the player declared, so use the template's names and types.
- In C/C++, driver errors show up as `tests.c:line` (so they aren't confused with the player's code).
- In C++ and Rust, put the driver's helpers in their own `namespace`/`mod` so they don't collide with the player's names. See `challenges/cpp/linked-list-generica/driver.cpp` and `challenges/rust/vec-simplificado/driver.rs`.
- The reference solution has no `main` either: `verify` appends the driver to it.
- Say in the statement that `main` already exists and is appended when it runs.

## 8. Verify and publish

```bash
npm run verify -- soma-dos-pares   # runs each solution against every test
npm run seed                       # copies into the local database
npm run dev                        # open /desafio/soma-dos-pares
```

`verify` needs `gcc`, `g++`, `rustc` and `python3` on the machine. It checks the README structure (including `README.en.md`), compiles each solution and runs every test. In CI it runs before every deploy: a broken challenge never reaches the site.

To add it to a track, append the slug (without the category) to `steps` in the track's `conteudo/trilhas/<id>.yaml` file or edit **Trilhas** in Keystatic.

## Checklist

- [ ] `README.md` with `title`, `difficulty`, `floor`, `languages` and a statement with an example
- [ ] `README.en.md` with `title`, the same number of `hints` and the translated statement
- [ ] a minimal `template.<ext>` for each language
- [ ] `solution.<ext>` in at least one language (ideally all of them)
- [ ] public tests with the statement's example
- [ ] hidden tests with the edges and one big case
- [ ] `npm run verify -- <slug>` passing without ⚠
