---
title: "Counting Inversions"
hints:
  - "Two nested loops count correctly, but that's $N^2 / 2 = 2 \\cdot 10^{10}$ comparisons. Not going to happen."
  - "Merge sort: when merging two sorted halves, every time an element from the right half goes first, it's smaller than all the ones left in the left half. Add that amount."
  - "The answer can exceed $2^{31}$: use `long long` for the counter."
---

An inversion is an out-of-order pair: positions $i < j$ with $v_i > v_j$. A sorted array has zero inversions and an array in decreasing order has $N(N-1)/2$. The number measures how far the array is from being sorted.

## Task

Count the array's inversions.

## Input

One line with $N$, where $1 \le N \le 2 \cdot 10^5$, and one line with the $N$ integers, between $-10^9$ and $10^9$.

## Output

One integer: the number of inversions.

## Example

Input:

```
5
2 4 1 3 5
```

Output:

```
3
```

The pairs are `(2,1)`, `(4,1)` and `(4,3)`.
