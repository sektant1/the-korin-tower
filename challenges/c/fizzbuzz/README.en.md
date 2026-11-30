---
title: "FizzBuzz"
hints:
  - "Read the number with `scanf(\"%d\", &n)` and loop with a `for` from `1` to `n`, including `n`."
  - "The `%` operator gives the remainder of a division: `i % 3 == 0` means `i` is a multiple of 3."
  - "Check 15 first: a multiple of both 3 and 5 is a multiple of 15. The order of the `if`s matters."
---

An interview question since 2007, used to see whether someone can write a loop with an `if`.

## Task

Read an integer `N` from standard input and print the numbers from `1` to `N`, one per line, replacing:

- multiples of 3 with `Fizz`
- multiples of 5 with `Buzz`
- multiples of both 3 and 5 with `FizzBuzz`

## Input

One line with the integer $N$, where $1 \le N \le 10^5$.

## Output

$N$ lines, following the rules above.

## Example

Input:

```
5
```

Output:

```
1
2
Fizz
4
Buzz
```
