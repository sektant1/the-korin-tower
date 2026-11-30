---
title: "Mark and Sweep"
hints:
  - "It's reachability in a directed graph: mark everything reachable from the roots (mark) and sweep the rest (sweep)."
  - "Reference counting would fail here: dead cycles (A points to B, B points to A, nobody points to them) must be collected."
  - "The chain has $1.5 \\cdot 10^5$ objects: depth-first recursion blows C's stack. Use an explicit stack in an array (or breadth-first search)."
  - "Read the references into a compact adjacency list: one array with all the references and, for each object, the start and end of its slice."
---

A garbage collector frees whatever is no longer reachable. Mark and sweep, created by McCarthy in 1960 for Lisp, starts from the roots and marks everything reachable by following references. Whatever is left unmarked is freed.

## Task

The heap has `N` objects, numbered from `0` to `N-1`. Each object holds references to others. A set of roots (live variables) points to some of them. List the objects the collector frees: the ones not reachable from any root by following references.

## Input

- One line with $N$, where $1 \le N \le 2 \cdot 10^5$.
- $N$ lines; line $i$ describes object $i$: an integer $k$ followed by $k$ referenced indices. The sum of the $k$ doesn't exceed $4 \cdot 10^5$. There may be self-references and repeats.
- One line with $R$ followed by $R$ roots.

## Output

The indices of the collected objects, in increasing order, one per line. If nothing is collected, `nada` (nothing). That word is part of the expected output.

## Example

Input:

```
7
2 1 2
1 3
0
1 1
1 5
1 4
0
1 0
```

Output:

```
4
5
6
```

`4` and `5` point to each other, but no live object points to them, so the whole cycle is collected. Nobody points to `6`.
