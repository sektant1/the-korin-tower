---
title: "Union-Find"
hints:
  - "A breadth-first search per query costs $O(N + M)$ each: with $10^5$ queries, it times out. Preprocess the components once."
  - "Union-Find: each node points to a parent; the root represents the component. `find` climbs to the root; `union` links one root to the other."
  - "Without optimization, a chain of $2 \\cdot 10^5$ nodes makes `find` cost $O(N)$. Use path compression (on the way up, point each node straight at the root) and that's enough."
---

The only question here is whether you can get from `u` to `v`. Since there are many queries, use Union-Find (disjoint set union).

## Task

You get an undirected graph with `N` nodes (`0` to `N-1`) and `M` edges. For each query `u v`, answer `sim` (yes) if there's a path between `u` and `v`, and `nao` (no) otherwise. Those words are part of the expected output.

## Input

- One line with $N$ and $M$, where $1 \le N \le 2 \cdot 10^5$ and $0 \le M \le 2 \cdot 10^5$.
- $M$ lines `u v` (there may be self-loops and repeated edges).
- One line with $Q$, where $1 \le Q \le 10^5$.
- $Q$ lines `u v`.

## Output

$Q$ lines with `sim` or `nao`.

## Example

Input:

```
5 3
0 1
1 2
3 4
3
0 2
0 3
4 4
```

Output:

```
sim
nao
sim
```
