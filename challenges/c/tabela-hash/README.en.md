---
title: "Hash Table"
hints:
  - "Start with chaining: an array of `Entry*` (the buckets), where each bucket is a linked list. To find the bucket: `hash(key) % capacity`."
  - "A good hash function for strings is FNV-1a: start with `h = 1469598103934665603`, and for each byte do `h ^= byte; h *= 1099511628211;` (in `uint64_t`)."
  - "If the capacity is a power of 2, replace `% cap` with `& (cap - 1)`: faster and gives the same result."
  - "With 200 thousand keys and 16 buckets, each list would have 12 thousand nodes. Resize: when `count > 0.75 * cap`, double the capacity and reinsert every node (no new `malloc`, just relink them)."
  - "Removing from a linked list without a special case for the head: walk with a pointer to a pointer (`Entry **pp = &buckets[i]`) and do `*pp = (*pp)->next`."
---

Implement a `string → integer` dictionary in plain C, with no libraries. The `main` that reads the commands is hidden and appended to your code when it runs; you only write the `ht_*` functions, with no `main`.

## Commands

| Command | Effect | Output |
|---|---|---|
| `set K V` | maps key `K` to `V` (overwrites if it already exists) | nothing |
| `get K` | lookup | the value, or `nil` |
| `del K` | removes | `1` if it removed, `0` if it didn't exist |
| `count` | | number of keys |

Keys have 1 to 32 characters `[a-z0-9_]`. Values are signed 64-bit integers.

## Input

Up to $2 \cdot 10^5$ commands, one per line, until the end of input.

## Output

One line for each `get`, `del` and `count`.

## Example

Input:

```
set goku 9001
set vegeta 8000
get goku
set goku 9002
get goku
get kuririn
count
del vegeta
del vegeta
count
```

Output:

```
9001
9002
nil
2
1
0
1
```

## Performance

The hidden tests have tens of thousands of keys. A plain list, $O(n)$ per lookup, runs out of time: you need $O(1)$ on average, and for that the table has to grow (rehash) when it fills up.
