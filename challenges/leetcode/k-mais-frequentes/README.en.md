---
title: "Top K Frequent Elements"
hints:
  - "First count: a map `value -> how many times`. In C, sort the array and count the runs of equal values."
  - "Then sort the `(count, value)` pairs by decreasing count and, on ties, increasing value. $O(N \\log N)$ passes easily."
  - "Want the original problem's $O(N \\log K)$? Use a *min-heap* of size $K$ (`std::priority_queue` with `std::greater`, or `BinaryHeap<Reverse<_>>`)."
---

Given an array of integers and a $K$, print the $K$ most frequent values.

## Input

The first line has $N$ and $K$ ($1 \le K \le$ number of distinct values $\le N \le 2 \cdot 10^5$). The second has the $N$ integers ($-10^9 \le a_i \le 10^9$).

## Output

$K$ lines, each with `value count`, from the highest count to the lowest. When counts tie, the smaller value comes first.

## Example

Input:

```
7 2
1 1 1 2 2 3 3
```

Output:

```
1 3
2 2
```

`2` and `3` show up twice each, and the tie goes to the smaller one.

---

> stdin/stdout version of [LeetCode #347 Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/). The tie-breaking rule exists so the output is always the same.
