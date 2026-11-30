---
title: "LRU Cache"
hints:
  - "Combine two structures: a `std::list<std::pair<int,int>>` with the items from most recent (front) to oldest (back), and a `std::unordered_map<int, list_iterator>` to find any item in O(1)."
  - "`get`, and `put` of an existing key: move the node to the front with `list.splice(list.begin(), list, it)`. `splice` doesn't invalidate the iterator stored in the map."
  - "`put` of a new key with the cache full: the oldest is `list.back()`. Erase it from the map and the list before inserting the new one, and report the removed key."
  - "Updating the value of an existing key never evicts anything, even with the cache full."
---

An LRU (*least recently used*) cache holds at most $C$ items. When it fills up, it discards the item used longest ago. CPUs, databases and browsers use variations of this.

Implement the template's `LRUCache` class. The `main` that reads the commands is hidden and appended to your code when it runs: don't write a `main`.

## Operations

| Command | Effect | Output |
|---|---|---|
| `get K` | returns the value of `K` and marks `K` as the most recent | the value, or `-1` |
| `put K V` | stores `V` at `K` and marks `K` as the most recent. If `K` is new and the cache already has $C$ items, removes the least recent item first | `evict X` if key `X` was removed, otherwise nothing |

Both operations must run in O(1) on average.

## Input

The first line has the capacity $C$ ($1 \le C \le 10^5$). Then come up to $2 \cdot 10^5$ commands, one per line. Keys and values are integers from $0$ to $10^9$.

## Output

One line for each `get` and for each `put` that evicted something.

## Example

Input:

```
2
put 1 100
put 2 200
get 1
put 3 300
get 2
put 1 111
get 1
put 4 400
get 3
get 4
```

Output:

```
100
evict 2
-1
111
evict 3
-1
400
```

After `get 1`, key `2` becomes the least recent, so it's evicted when `3` comes in. `put 1 111` only updates (the key already exists), evicting nothing.
