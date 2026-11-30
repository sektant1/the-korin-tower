---
title: "BigInt"
hints:
  - "Store each number as an array of digits in reverse (`d[0]` is the ones digit). That way index `i` is the $10^i$ place and the carry moves toward higher indices."
  - "Addition: go up to the larger length + 1, adding `a[i] + b[i] + carry`. The digit is `% 10` and the new carry is `/ 10`."
  - "Subtraction: if `A < B`, compute `B - A` and print a `-` in front. To compare, compare the lengths first and, if they tie, the strings (`strcmp`)."
  - "Schoolbook multiplication: `r[i + j] += a[i] * b[j]` for every pair, and only then propagate the carry once. The result has at most `la + lb` digits."
  - "At the end, strip leading zeros (but keep at least one digit) and never print `-0`."
---

C integers go up to $2^{63}-1$, and here the numbers have up to 1000 digits. Implement addition, subtraction and multiplication the way you'd do them on paper.

## Input

Several lines (up to 200), until the end of input. Each has the form

```
A op B
```

where `op` is `+`, `-` or `*`, and $A$, $B$ are non-negative integers with 1 to 1000 digits, with no leading zeros (except `0` itself).

## Output

For each line, the exact result, with no leading zeros. Negative results (only possible in subtraction) start with `-`. Zero is always `0`, never `-0`.

## Example

Input:

```
99999999999999999999 + 1
5 - 12
123456789 * 987654321
42 - 42
```

Output:

```
100000000000000000000
-7
121932631112635269
0
```

## Performance limits

The largest multiplications are $1000 \times 1000$ digits. The schoolbook algorithm, $O(n \cdot m)$, passes easily. Karatsuba isn't needed, but you can use it if you want.
