---
title: "Priority Queue"
hints:
  - "An array kept sorted on every `push` costs $O(N)$. With $2 \\cdot 10^5$ operations that runs out of time. The right structure is a binary heap."
  - "A heap in an array: the children of `i` are at `2i+1` and `2i+2`, the parent at `(i-1)/2`. `push` appends at the end and sifts up while smaller than the parent; `pop` swaps the root with the last element and sifts down."
  - "Keep the size and check for empty before `pop`/`top`. The array can start with capacity $Q$: there will never be more elements than operations."
---

C has no `priority_queue`, so here you write your own as a min-heap. It's the same structure used in Dijkstra, in Huffman and in process schedulers.

## Task

Process `Q` operations on a priority queue of integers:

- `push X`: inserts `X`
- `pop`: removes and prints the smallest value
- `top`: prints the smallest value without removing it

`pop` and `top` on an empty queue print `vazia` (empty). That word is part of the expected output.

## Input

One line with $Q$, where $1 \le Q \le 2 \cdot 10^5$, and $Q$ lines of operations. Values between $-10^9$ and $10^9$, with duplicates.

## Output

One line for each `pop` and each `top`, in order.

## Example

Input:

```
7
push 5
push 2
top
push 9
pop
pop
pop
```

Output:

```
2
2
5
9
```
