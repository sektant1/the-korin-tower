---
title: "Regex Matcher"
hints:
  - "It's Rob Pike's matcher from *The Practice of Programming*: three recursive functions, under 40 lines."
  - "`match` tries to match from every position of the text (or only from the start, with `^`). `matchhere` matches the pattern at the start of the text. `matchstar` handles `c*`: it tries the rest with zero, one, two... repetitions."
  - "Look at the pattern's second character before the first: if it's `*`, the first one is what repeats. `$` only counts at the end of the pattern, and only matches an empty text."
---

Rob Pike wrote a regex matcher of about 30 lines for the book *The Practice of Programming*. This challenge uses the same dialect.

## The dialect

| pattern | matches |
|---|---|
| `c` | the character `c` |
| `.` | any character |
| `c*` | zero or more `c` (and `.*`, zero or more of anything) |
| `^` | the start of the text (only at the beginning of the pattern) |
| `$` | the end of the text (only at the end of the pattern) |

Without `^`, the pattern can match at any position of the text. `*` is greedy, but backtracks: `a*ab` matches `aab`.

## Task

Read the pattern and, for each line of text, answer whether it matches.

## Input

The first line is the pattern, with 1 to 100 characters, printable ASCII only. The following lines, until the end of input, are texts of up to 1000 characters; an empty line is an empty text.

## Output

For each text, `sim` (yes) or `nao` (no). Those words are part of the expected output.

## Example

Input:

```
^k.*n$
karin
kamehameha
korin
```

Output:

```
sim
nao
sim
```
