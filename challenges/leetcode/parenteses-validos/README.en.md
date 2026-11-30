---
title: "Valid Parentheses"
hints:
  - "Use a stack: on an opening symbol, push; on a closing one, the top must be its matching pair, otherwise it's invalid."
  - "At the end, the stack must be empty. `((` isn't valid, even without any mismatch."
  - "A closing symbol with an empty stack (`)(`) is also invalid. In C, a `char` array the size of the line works as a stack."
---

Given a string containing only the characters `(`, `)`, `[`, `]`, `{` and `}`, tell whether it's valid. A string is valid when:

1. every opening symbol is closed by a symbol of the same type;
2. pairs close in the right order (the last one opened is the first one closed);
3. every closing symbol has a matching open one.

## Input

The first line has $T$ ($1 \le T \le 10^4$), the number of cases. Each of the next $T$ lines has a non-empty string. The sum of the lengths doesn't exceed $10^6$.

## Output

For each case, `sim` (yes) if the string is valid, otherwise `nao` (no). Those words are part of the expected output.

## Example

Input:

```
5
()
()[]{}
(]
([)]
{[]}
```

Output:

```
sim
sim
nao
nao
sim
```

---

> stdin/stdout version of [LeetCode #20 Valid Parentheses](https://leetcode.com/problems/valid-parentheses/).
