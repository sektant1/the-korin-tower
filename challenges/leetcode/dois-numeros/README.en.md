---
title: "Two Sum"
hints:
  - "Two nested loops are $O(N^2)$: with $N = 2 \\cdot 10^5$ that's $4 \\cdot 10^{10}$ pairs. It times out."
  - "Walk the array once. For each `x`, ask a hash table whether `target - x` has already shown up; if not, store `x -> index`."
  - "C has no built-in hash map: sort a copy of the `(value, index)` pairs and use two pointers (one at each end), or write an open-addressing table."
---

Given an array of integers and a target, find the two indices whose values add up to the target.

There is always exactly one answer. You can't use the same element twice.

## Input

The first line has $N$ ($2 \le N \le 2 \cdot 10^5$). The second has the $N$ integers of the array ($-10^9 \le a_i \le 10^9$). The third has the target $T$ ($-2 \cdot 10^9 \le T \le 2 \cdot 10^9$).

## Output

The two indices (0-based), smaller first, separated by a space.

## Example

Input:

```
4
2 7 11 15
9
```

Output:

```
0 1
```

Because $a_0 + a_1 = 2 + 7 = 9$.

---

> stdin/stdout version of [LeetCode #1 Two Sum](https://leetcode.com/problems/two-sum/). There you only implement the function. Here it's the whole program.
