---
title: "Cache Simulator"
hints:
  - "An address splits into three fields: `block = address / B`, `set = block % numSets`, `tag = block / numSets`. Since everything is a power of two, these are shifts and masks."
  - "Each set has `A` ways. Store, per way, `valid`, `tag` and a timestamp of the last time it was used."
  - "On a miss with the set full, replace the way with the oldest timestamp (LRU). On a hit, just update the timestamp."
---

Walking a matrix row by row is usually much faster than column by column because of the cache. In this challenge you simulate one.

## The cache

- `S` bytes in total, blocks (lines) of `B` bytes, associativity `A` (ways per set). `S`, `B` and `A` are powers of two and `A` divides `S / B`. So there are `S / (B * A)` sets.
- An address `e` falls in block `e / B`; the set is `block mod sets`; the tag is `block / sets`.
- An access is a hit if some way in the set holds that tag. Otherwise it's a miss, and the block goes into the set. If there's no free way, the least recently used one leaves (LRU).
- The cache starts empty. There are only reads.

## Input

One line with $S$, $B$ and $A$ (up to $2^{20}$, $2^{10}$ and $64$). Then up to $10^5$ lines, each with a hexadecimal address prefixed with `0x`, less than $2^{32}$.

## Output

Two lines: `hits: H` and `misses: M`.

## Example

Input:

```
64 16 1
0x0
0x4
0x40
0x0
0x10
```

Output:

```
hits: 1
misses: 4
```

The cache has 4 sets of 1 way. `0x0` and `0x4` are in the same block (a hit on the second). `0x40` falls in set 0 and evicts `0x0`'s block, so the next `0x0` is a miss.
