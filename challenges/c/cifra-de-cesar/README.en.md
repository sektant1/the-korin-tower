---
title: "Caesar Cipher"
hints:
  - "Letters are numbers: `'a'` is 97 and `'z'` is 122. `c - 'a'` gives the position in the alphabet, from 0 to 25."
  - "Shifting is `(pos + k) % 26`, then going back to a letter with `'a' + ...`. Uppercase uses `'A'`."
  - "For negative `K`, `%` in C can give a negative remainder. Normalize first: `k = ((k % 26) + 26) % 26`."
  - "Read character by character with `getchar()` until `EOF`: anything that isn't a letter passes through unchanged, including the newline."
---

In the Caesar cipher each letter moves `K` positions in the alphabet. With `K = 3`, `A` becomes `D` and `Z` wraps around to `C`.

## Task

Read the shift `K` and then a multi-line text. Print the encrypted text.

Lowercase stays lowercase and uppercase stays uppercase. Spaces, punctuation, digits and line breaks come out as they went in. If `K` is negative, letters move backwards.

## Input

The first line has the integer $K$, where $-25 \le K \le 25$. The following lines, until the end of input, are the text. There may be empty lines.

## Output

The encrypted text, line by line, in the same order.

## Example

Input:

```
3
Ola, Mundo!
xyz
```

Output:

```
Rod, Pxqgr!
abc
```
