---
title: "First-Fit Allocator"
hints:
  - "Keep all blocks (free and used) in a doubly linked list in address order. Each node: `address`, `size`, `free`, `id`, `prev`, `next`. At the start there's a single free block `[0, H)`."
  - "Round the request up to a multiple of 8: `(n + 7) & ~7`. That's how the real `malloc` guarantees alignment."
  - "`malloc`: walk from the start and stop at the first free block that's big enough. If there's room left over, split it: the block becomes `[addr, addr+need)` used and a new free node `[addr+need, end)` goes right after it."
  - "To find an `id`'s block on `free` in O(1), keep an array `block_of_id[id]` (ids go up to $10^6$)."
  - "Coalescing: after marking a block free, if `next` is also free, absorb it; then, if `prev` is free, let it absorb you. That way two free blocks are never neighbors."
---

Implement the core of a `malloc`: a first-fit allocator over a simulated heap of $H$ bytes, which splits blocks and coalesces neighboring free blocks.

No real memory is involved. The heap is just the address range `[0, H)` and you keep track of who's using each piece.

## Rules

- `malloc ID N`: round the requested size up to the next multiple of 8. Search, in increasing address order, for the first free block that fits. If you find one, take its beginning (the rest stays free) and print the address. If no block fits, print `NULL`.
- `free ID`: frees the block allocated with that `ID` and merges it with the free blocks immediately before and after it, if any. If `ID` isn't allocated (it never was, it was already freed, or its `malloc` returned `NULL`), print `erro` (error).
- `dump`: print the free blocks in address order, in the format `livre: [a,b) [c,d) ...`, or `livre: (nada)`.
- `stats`: print `usado U livre L maior M` (used, free, largest), where `M` is the size of the largest free block (0 if there's none).

The output words (`erro`, `livre`, `nada`, `usado`, `maior`) are part of the expected output: print them exactly like that.

Each `ID` is used in at most one successful `malloc` at a time. A freed `ID` can come back in a later `malloc`.

## Input

The first line has $H$ ($8 \le H \le 2^{24}$, a multiple of 8). Then come up to $10^4$ commands, one per line. $1 \le ID \le 10^6$ and $1 \le N \le 2^{24}$.

## Output

One line per `malloc` (address or `NULL`), per failed `free` (`erro`), per `dump` and per `stats`.

## Example

Input:

```
64
malloc 1 10
malloc 2 8
malloc 3 48
dump
free 1
dump
malloc 4 20
free 2
dump
free 2
stats
```

Output:

```
0
16
NULL
livre: [24,64)
livre: [0,16) [24,64)
24
livre: [0,24) [48,64)
erro
usado 24 livre 40 maior 24
```

Step by step: the 10-byte request becomes 16 (`[0,16)`), the 8-byte one gets `[16,24)`, and the 48-byte one fails because only 40 free bytes remain. `malloc 4 20` (becomes 24) doesn't fit in `[0,16)`, so it goes to `[24,48)`. When `2` is freed, the block `[16,24)` merges with `[0,16)` into `[0,24)`. The second `free 2` is a *double free*.
