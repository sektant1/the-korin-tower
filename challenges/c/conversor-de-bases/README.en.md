---
title: "Base Conversion"
hints:
  - "Dividing by `B` repeatedly gives the digits back to front: the remainder is the digit, the quotient carries on. Store them in an array and print it reversed."
  - "For digits above 9 use a table: `\"0123456789ABCDEF\"[remainder]`."
  - "$10^{18}$ doesn't fit in an `int` or a 32-bit `long`. Use `unsigned long long` and read it with `%llu`."
  - "Zero is the only case that never enters the loop: print `0` directly."
---

The same number changes its face depending on the base: `255` is `11111111` in base 2, `377` in base 8 and `FF` in base 16.

## Task

For each line of input, convert the number `N` to base `B` and print the result. Digits above 9 are the uppercase letters `A` to `F`.

## Input

Several lines, until the end of input. Each has two integers: $N$, where $0 \le N \le 10^{18}$, and the base $B$, where $2 \le B \le 16$.

## Output

One line per conversion, with no leading zeros. The number zero is `0` in any base.

## Example

Input:

```
255 2
255 16
0 7
```

Output:

```
11111111
FF
0
```
