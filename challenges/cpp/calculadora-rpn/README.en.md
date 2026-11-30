---
title: "RPN Calculator"
hints:
  - "Read line by line (`std::getline`) and split the tokens with a `std::istringstream`. Each line is an independent expression, with an empty stack."
  - "Number or operator? `-` on its own is an operator; `-7` is a number. Check whether the token has more than one character or whether the first one is a digit."
  - "Binary operator: pop `b` from the top, then `a`, and push `a op b`. Order matters: `10 3 -` is `10 - 3`."
  - "Possible errors: the stack has fewer operands than the operator needs, division or remainder by zero, and ending with 0 or 2+ items on the stack. In any of these, the whole line is `erro`."
  - "In C and C++, `/` truncates toward zero and `%` takes the sign of the dividend: `-7 2 /` gives `-3` and `-7 2 %` gives `-1`. That's exactly what the output expects."
---

In RPN (reverse Polish notation) the operands come before the operator, and a stack is all you need to evaluate the expression. `3 4 + 2 *` is $(3 + 4) \times 2$. HP calculators used it.

## Tokens

| Token | Effect on the stack (top on the right) |
|---|---|
| integer (e.g. `42`, `-7`) | pushes the number |
| `+` `-` `*` `/` `%` | `a b → (a op b)` |
| `dup` | `a → a a` |
| `swap` | `a b → b a` |
| `drop` | `a → ` |

`/` and `%` follow C's rules: division truncated toward zero.

## Input

Up to 1000 lines, each with an expression of 1 to 1000 space-separated tokens. All intermediate values fit in a signed 64-bit integer.

## Output

For each line, the single value left on the stack, or `erro` (error) if the expression is invalid: a missing operand, division or remainder by zero, or the stack didn't end with exactly one item. The word `erro` is part of the expected output.

## Example

Input:

```
3 4 + 2 *
10 3 -
-7 2 /
-7 2 %
5 dup *
1 2 swap -
1 +
1 2
8 0 /
```

Output:

```
14
7
-3
-1
25
1
erro
erro
erro
```
