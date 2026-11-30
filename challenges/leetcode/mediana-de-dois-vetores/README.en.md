---
title: "Median of Two Sorted Arrays"
hints:
  - "The $O(N + M)$ solution exists: advance two pointers like in merge sort's *merge* until you reach the middle. It passes the tests. But the real challenge is the next hint."
  - "For $O(\\log \\min(N, M))$: binary search on how many elements of $A$ go in the left half (`i`); that determines how many of $B$ go there (`j = (N + M + 1) / 2 - i`)."
  - "The cut is right when `A[i-1] <= B[j]` and `B[j-1] <= A[i]`. If `A[i-1] > B[j]`, `i` is too big; if `B[j-1] > A[i]`, it's too small. Treat the edges (`i = 0`, `i = N`) as $\\pm\\infty$."
  - "Odd total: the median is the largest of the left half. Even total: the average of the largest on the left and the smallest on the right. Print it with one decimal place."
---

Given two already sorted arrays, $A$ and $B$, find the median of their union.

A linear solution passes. The original problem asks for $O(\log \min(N, M))$, which is why this one's difficulty is higher.

## Input

The first line has $N$ and $M$ ($0 \le N, M \le 5 \cdot 10^5$, $N + M \ge 1$). The second has the $N$ integers of $A$ in non-decreasing order; the third, the $M$ of $B$ ($-10^6 \le$ values $\le 10^6$). An empty line means an empty array.

## Output

The median with exactly one decimal place (`printf("%.1f")`).

## Examples

Input:

```
2 1
1 3
2
```

Output:

```
2.0
```

Input:

```
2 2
1 2
3 4
```

Output:

```
2.5
```

---

> stdin/stdout version of [LeetCode #4 Median of Two Sorted Arrays](https://leetcode.com/problems/median-of-two-sorted-arrays/).
