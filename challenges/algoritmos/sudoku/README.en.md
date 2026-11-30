---
title: "Sudoku Solver"
hints:
  - "Backtracking: find an empty cell, try the valid digits, recurse; if none works, undo and go back. Ordinary sudokus are solved in milliseconds."
  - "To check \"valid digit\" in O(1), keep three arrays of bitmasks: `row[9]`, `col[9]`, `box[9]`. The box of cell `(r, c)` is `(r/3)*3 + c/3`."
  - "The hard ones (like Arto Inkala's) take down naive backtracking. Always pick the empty cell with the fewest candidates: the number of branches plummets."
  - "Check the initial clues before starting: two equal clues in the same row is an immediate `impossivel`, and backtracking won't detect that on its own."
---

Each row, column and 3x3 box must contain the digits 1 to 9 with no repeats. Backtracking solves it in milliseconds as long as you prune invalid branches early.

## Task

Solve the Sudoku. If there's no solution (the initial clues already contradict each other, or no combination works out), print `impossivel` (impossible). That word is part of the expected output.

## Input

Nine lines of nine characters each: digits `1` to `9` or `.` for an empty cell. When a solution exists, it's unique.

## Output

The nine solved lines, or `impossivel`.

## Example

Input:

```
53..7....
6..195...
.98....6.
8...6...3
4..8.3..1
7...2...6
.6....28.
...419..5
....8..79
```

Output:

```
534678912
672195348
198342567
859761423
426853791
713924856
961537284
287419635
345286179
```
