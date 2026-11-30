---
title: "Dijkstra"
hints:
  - "Store the graph as an adjacency list. In C, the CSR format is great: count each vertex's degree, take the prefix sums and fill a single array of edges."
  - "Distances add up to $10^5 \\cdot 10^9 = 10^{14}$: use `long long`/`int64_t`. Start everything at infinity, except the source, which is 0."
  - "Use a priority queue of `(distance, vertex)` pairs. In C++: `std::priority_queue` with `std::greater<>` to make it a *min-heap*. In C, write a binary heap in an array."
  - "You don't need *decrease-key*: push again when you find a shorter distance, and when popping, skip the pair if `d > dist[v]` (a stale entry)."
  - "Weights can be 0, and the graph can have self-loops and parallel edges. The algorithm handles that with no special case."
---

Given a directed graph with non-negative weights, compute the shortest distance from the source $S$ to every vertex.

With tens of thousands of vertices, naive Dijkstra, $O(V^2)$, runs out of time. With a priority queue it's $O((V + E) \log V)$.

## Input

The first line has $N$, $M$ and $S$ ($1 \le N \le 10^5$, $0 \le M \le 2 \cdot 10^5$, $1 \le S \le N$). Each of the next $M$ lines has `u v w`: an edge from `u` to `v` with weight $0 \le w \le 10^9$. Vertices are numbered from $1$ to $N$.

## Output

$N$ lines: on line $i$, the shortest distance from $S$ to $i$, or `-1` if $i$ is unreachable.

## Example

Input:

```
5 6 1
1 2 4
1 3 1
3 2 2
2 4 5
3 4 8
5 1 3
```

Output:

```
0
3
1
8
-1
```

The path to vertex 2 is $1 \to 3 \to 2$ (cost 3), cheaper than the direct edge (cost 4). Vertex 5 has an edge going out to 1, but none coming in, so it can't be reached.
