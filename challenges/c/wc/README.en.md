---
title: "wc: Word Counting"
hints:
  - "Read one character at a time with `getchar()` until it returns `EOF`. Store the return value in an `int`, not a `char`: `EOF` doesn't fit in a `char`."
  - "Bytes is easy: add 1 for every character read. Lines = how many `'\\n'` appeared (a last line without `\\n` doesn't count, just like the real `wc`)."
  - "For words, keep an `in_word` state. A word starts when you leave whitespace (`isspace`) and enter a non-space character."
  - "Accents: `ã` is 2 bytes in UTF-8. You count bytes, not letters, so you don't need to do anything special."
---

Write a version of Unix `wc` that counts the lines, words and bytes of standard input.

## Definitions

Lines is the number of `\n` characters in the input.

A word is a maximal sequence of non-whitespace characters. Whitespace is space, `\t`, `\n`, `\v`, `\f` or `\r`, the same set `isspace` accepts in the C default locale.

Bytes is the total number of bytes read. In UTF-8, `ação` has 4 letters and 6 bytes.

## Input

Any text, possibly empty, with up to $10^6$ bytes.

## Output

One line with three integers separated by spaces: `lines words bytes`.

## Example

Input (note the line break at the end):

```
ola mundo
  tudo   bem?
```

Output:

```
2 4 24
```

## Memory

Read byte by byte, without storing the whole text. That's how `cat`, `grep` and `tr` work. The program must use constant memory, regardless of the input size.
