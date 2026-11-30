---
title: "Vec<T>"
hints:
  - "Fields: `ptr: NonNull<T>`, `cap: usize`, `len: usize`. With `cap == 0`, use `NonNull::dangling()` and allocate nothing."
  - "To grow: `Layout::array::<T>(new_cap)`, then `alloc` (if `cap == 0`) or `realloc` (otherwise). If the pointer comes back null, call `std::alloc::handle_alloc_error`."
  - "`pop` can't copy: use `ptr::read(self.ptr.as_ptr().add(self.len))` after decrementing `len`. The value leaves memory without being duplicated."
  - "`insert`/`remove` shift the elements with `ptr::copy` (which accepts overlapping regions, like `memmove`)."
  - "In `Drop`: first `while self.pop().is_some() {}` (to run the drop of each `T`), then `dealloc` if `cap > 0`."
---

Reimplement a small version of `Vec<T>` with manual allocation (`std::alloc`). You can't use `Vec`, `Box<[T]>` or any std collection inside `MyVec`.

The `main` that reads the commands is hidden and appended to your code when it runs: you only write the struct, with no `fn main`.

## API

```rust
impl<T> MyVec<T> {
    fn new() -> Self;
    fn push(&mut self, x: T);
    fn pop(&mut self) -> Option<T>;
    fn get(&self, i: usize) -> Option<&T>;
    fn insert(&mut self, i: usize, x: T); // 0 <= i <= len (the driver guarantees it)
    fn remove(&mut self, i: usize) -> T;  // 0 <= i <  len (the driver guarantees it)
    fn len(&self) -> usize;
    fn capacity(&self) -> usize;
    fn as_slice(&self) -> &[T];
}
impl<T> Drop for MyVec<T> { ... }
```

### Growth rule

The tests check the capacity. It starts at `0` and, when full, goes to $\max(4, 2 \cdot cap)$:

$$0 \to 4 \to 8 \to 16 \to 32 \to \dots$$

## Input

First line: `i64` or `string`. Then commands until the end:

```
push X | pop | get I | insert I X | remove I | len | cap | print
```

## Output

- `pop` and `get`: the value, or `None`
- `remove`: the removed value
- `insert`/`remove` with an invalid index: `erro` (the `main` handles this)
- `print`: `[a, b, c]`

## Example

Input:

```
i64
push 10
push 20
insert 0 5
print
cap
remove 1
print
```

Output:

```
[5, 10, 20]
4
10
[5, 20]
```
