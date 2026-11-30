---
title: "Merge Intervals"
hints:
  - "Sort the intervals by start. After that, an interval can only overlap the one being built right now."
  - "Keep the `current` interval. For each next `[a, b]`: if `a <= current.end`, extend `current.end = max(current.end, b)`; otherwise, print `current` and start over."
  - "Intervals that touch (`[1,3]` and `[3,5]`) merge. And don't forget to print the last `current` after the loop."
---

Given a list of closed intervals $[a_i, b_i]$, merge all the ones that overlap (or touch) and print the result in increasing order.

## Input

The first line has $N$ ($1 \le N \le 2 \cdot 10^5$). Each of the next $N$ lines has `a b` with $-10^9 \le a \le b \le 10^9$. The input order is arbitrary.

## Output

The resulting intervals, one per line, `a b`, in increasing order of start.

## Example

Input:

```
4
1 3
8 10
2 6
15 18
```

Output:

```
1 6
8 10
15 18
```

`[1,3]` and `[2,6]` overlap and become `[1,6]`.

---

> stdin/stdout version of [LeetCode #56 Merge Intervals](https://leetcode.com/problems/merge-intervals/).
