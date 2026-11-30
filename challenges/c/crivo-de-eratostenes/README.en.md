---
title: "Sieve of Eratosthenes"
hints:
  - "Testing each number by dividing it by all the previous ones works, but for $N = 2 \\cdot 10^5$ it gets slow. The sieve solves it without that cost."
  - "Create an array of `N + 1` flags, all true. For each `i` from 2 that is still flagged, unflag `i*i`, `i*i + i`, `i*i + 2i`..."
  - "You only need to run `i` while `i * i <= N`. Then print the indices that are still flagged."
---

The Sieve of Eratosthenes dates from the 3rd century BC. To find the primes up to `N`, cross out the multiples of 2, then those of 3, then those of 5, and so on. Whatever is left is prime.

## Task

Print all primes from `2` to `N`, in increasing order, one per line.

## Input

One line with the integer $N$, where $2 \le N \le 2 \cdot 10^5$.

## Output

The primes up to $N$, one per line.

## Example

Input:

```
20
```

Output:

```
2
3
5
7
11
13
17
19
```
