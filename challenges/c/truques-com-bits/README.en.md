---
title: "Bit Twiddling"
hints:
  - "Use `uint64_t` (from `<stdint.h>`) and read with `scanf(\"%\" SCNu64, &n)`, from `<inttypes.h>`. The numbers go up to $2^{64}-1$, which doesn't fit in a signed `long long`."
  - "Popcount: Kernighan's trick `n &= n - 1` clears the lowest set bit. Count how many times you can do that until `n` becomes 0."
  - "A power of 2 has exactly one bit set. Test it without a loop: `n != 0 && (n & (n - 1)) == 0`."
  - "Highest bit: shift `n` right until it becomes zero, counting the steps. For `n = 0` the answer is `-1`."
  - "Gray code is a one-liner: `n ^ (n >> 1)`."
---

## Task

For each unsigned 64-bit integer $n$, print four facts about its binary representation:

1. `popcount`: how many bits are `1`;
2. `msb`: the position of the most significant `1` bit (bit 0 is the least significant), or `-1` if $n = 0$;
3. `potencia` (power): `sim` (yes) if $n$ is a power of 2, otherwise `nao` (no) (0 is not a power of 2);
4. `gray`: the Gray code of $n$, that is, $n \oplus (n \gg 1)$, in decimal.

Avoid `__builtin_popcount` and friends. The point is to do it by hand with bit operations.

## Input

The first line has $T$ ($1 \le T \le 10^5$). Then come $T$ lines, each with an integer $0 \le n \le 2^{64} - 1$.

## Output

$T$ lines in the format `popcount msb potencia gray`. The words `sim` and `nao` are part of the expected output: print them exactly like that.

## Example

Input:

```
4
0
1
12
18446744073709551615
```

Output:

```
0 -1 nao 0
1 0 sim 1
2 3 nao 10
64 63 nao 9223372036854775808
```

$12 = 1100_2$: two bits set, the highest at position 3, and $1100 \oplus 0110 = 1010_2 = 10$.
