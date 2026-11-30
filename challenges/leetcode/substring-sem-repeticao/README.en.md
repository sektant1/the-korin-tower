---
title: "Longest Substring Without Repeating Characters"
hints:
  - "Testing every substring is $O(N^2)$ or worse. Think of a window `[i, j)` that only grows to the right."
  - "Store, for each character, the last position where it appeared (an array of 128 or 256 integers is enough: the input is ASCII)."
  - "When advancing `j`, if `s[j]` appeared at a position $\\ge i$, jump `i` to `last[s[j]] + 1`. The answer is the largest `j - i + 1`."
---

Given a string, find the length of the longest substring (contiguous stretch) with no repeated characters.

## Input

The first line has $T$ ($1 \le T \le 10^4$). Each of the next $T$ lines has a non-empty string of visible ASCII characters (no spaces). The sum of the lengths doesn't exceed $10^6$.

## Output

For each case, the requested length.

## Example

Input:

```
4
abcabcbb
bbbbb
pwwkew
abba
```

Output:

```
3
1
3
2
```

In `abcabcbb` the answer is `abc`; in `pwwkew` it's `wke` (`pwke` is a subsequence, not a substring). In `abba`, by the time you reach the last `a`, the window's start is already past the first `a`.

---

> stdin/stdout version of [LeetCode #3 Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/).
