---
title: "Generic Linked List"
hints:
  - "Keep `head_`, `tail_` and `size_`. With `tail_`, `push_back` is O(1)."
  - "`pop_front` on a 1-element list must also reset `tail_`. That's bug #1."
  - "To reverse: walk the list with three pointers (`prev`, `cur`, `next`) and at the end swap `head_` and `tail_`."
  - "Deep copy: in the copy constructor, `push_back` each element of `other`. In `operator=`, use *copy-and-swap*: take the argument by value and swap the fields with `std::swap`."
---

Implement `LinkedList<T>`, a generic singly linked list, without using `std::list`, `std::vector` or any STL container inside the class.

The `main` that reads the commands is hidden and appended to your code when it runs: you only write the class, with no `main`.

## What to implement

| Method | Behavior |
|---|---|
| `push_front(x)` / `push_back(x)` | inserts at the front / back, O(1) |
| `pop_front()` | removes the first element and returns `std::optional<T>` (empty if the list is empty) |
| `size()` | number of elements |
| `reverse()` | reverses the list in place, without allocating new nodes |
| `find(x)` | index of the first occurrence, or `-1` |
| `for_each(f)` | calls `f(elem)` for each element, in order |
| copy constructor, `operator=`, destructor | deep copy, no memory leaks |

## Input

The first line is the element type: `int` or `string`. Then come commands, one per line, until the end of input:

```
push_front X | push_back X | pop_front | size | print
reverse | find X | snapshot | print_snapshot
```

`snapshot` copies the current list into a second list (`snap = list;`), and `print_snapshot` prints that copy. If the copy is shallow, whatever you change later in the original list also shows up in the snapshot.

## Output

- `pop_front`: the removed value, or `vazia` (empty)
- `size`, `find`: a number
- `print` / `print_snapshot`: `[a, b, c]` (or `[]`)

The word `vazia` is part of the expected output.

## Example

Input:

```
int
push_back 1
push_back 2
push_front 0
print
reverse
print
pop_front
size
```

Output:

```
[0, 1, 2]
[2, 1, 0]
2
2
```
