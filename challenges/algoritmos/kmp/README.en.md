---
title: "KMP"
hints:
  - "The naive approach compares the pattern at every position: $|T| \\cdot |P| = 10^{10}$ in the worst case. There's a test built for exactly that."
  - "Precompute, for each prefix of the pattern, the length of its longest border (a prefix that is also a suffix). That's KMP's failure table."
  - "On a mismatch at position `k` of the pattern, don't move back in the text: move back in the pattern to `fail[k-1]` and compare again. After a full match, do the same to find overlaps."
---

`strstr` only finds the first occurrence. Here you need to find all of them, in linear time. Some tests are built to take down the naive search.

## Task

Given a pattern `P` and a text `T`, print every position (starting at 0) where `P` occurs in `T`, in increasing order, including overlapping occurrences.

## Input

Two lines: the pattern $P$ and the text $T$, only lowercase letters, with $1 \le |P| \le |T| \le 2 \cdot 10^5$.

## Output

One position per line. If there's no occurrence, `nenhuma` (none). That word is part of the expected output.

## Example

Input:

```
aba
abababa
```

Output:

```
0
2
4
```
