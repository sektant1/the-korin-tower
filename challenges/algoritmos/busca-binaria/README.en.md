---
title: "Binary Search"
hints:
  - "Scanning the whole array for each query takes $N \\cdot Q = 5 \\cdot 10^9$ steps. That won't fit in 1 second."
  - "The array is sorted: look at the middle, decide which way to go and discard the other half. That's $\\log_2 N \\approx 17$ steps per query."
  - "With duplicates, stop discarding when `v[mid] >= x`: keep the invariant \"the answer is in `[lo, hi)`\" and, at the end, check whether `v[lo] == x`."
---

In a sorted array you can find any value by looking at only $\log_2 N$ positions.

## Task

Given a sorted array (it may have duplicates) and `Q` queries, print, for each queried value, the index of its first occurrence in the array, or `-1` if it isn't there. Indices start at 0.

## Input

- One line with $N$, where $1 \le N \le 10^5$.
- One line with the $N$ integers, in non-decreasing order, between $-10^9$ and $10^9$.
- One line with $Q$, where $1 \le Q \le 5 \cdot 10^4$.
- $Q$ lines, each with an integer to look up.

## Output

$Q$ lines, one answer per query.

## Example

Input:

```
7
1 3 3 3 8 10 15
4
3
15
4
1
```

Output:

```
1
6
-1
0
```
