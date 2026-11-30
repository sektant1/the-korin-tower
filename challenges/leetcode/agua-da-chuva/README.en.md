---
title: "Trapping Rain Water"
hints:
  - "The water above column $i$ is $\\min(\\text{max to the left}, \\text{max to the right}) - h_i$, if that's positive."
  - "You can precompute two arrays: `maxLeft[i]` and `maxRight[i]`. $O(N)$ time, $O(N)$ memory. That already passes."
  - "For $O(1)$ memory: two pointers, one at each end, and two maxima. Always advance the side with the smaller maximum height: its water is already decided."
  - "The total can exceed 32 bits ($2 \\cdot 10^5$ columns $\\times 10^5$ height). Sum in `long long`/`i64`."
---

An elevation map is given by $N$ columns of width 1 with heights $h_i$. After it rains, how much water is trapped between the columns?

```
        #
    #~~~##~#
  #~##~#####
  0 1 0 2 1 0 1 3 2 1 2 1   ->  6 units
```

## Input

The first line has $N$ ($1 \le N \le 2 \cdot 10^5$). The second has the $N$ heights ($0 \le h_i \le 10^5$).

## Output

The total trapped water.

## Example

Input:

```
12
0 1 0 2 1 0 1 3 2 1 2 1
```

Output:

```
6
```

---

> stdin/stdout version of [LeetCode #42 Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/).
