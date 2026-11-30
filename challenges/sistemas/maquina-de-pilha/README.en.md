---
title: "Stack Machine"
hints:
  - "Read the whole program into an array of instructions before executing: jumps need to see the entire program."
  - "A `switch` on the opcode and a `pc` (program counter) are enough. `jmp` changes the `pc`; everything else does `pc++`."
  - "Check the stack size before every operation: `add` needs 2 values, `print` needs 1. On an error, print the message and stop right away."
  - "Division in C already truncates toward zero and `%` follows the sign of the dividend: exactly what's asked. Use `long long` and, to add without UB, do the arithmetic in `unsigned long long`."
---

Write the interpreter for a stack machine (a stack-based VM), similar to what sits underneath many languages.

## The machine

A stack of signed 64-bit integers and a program counter `pc`, starting at 0. Instructions (`L` is an instruction index, starting at 0):

| instruction | effect |
|---|---|
| `push N` | pushes `N` |
| `pop` | discards the top |
| `dup` | duplicates the top |
| `swap` | swaps the top two |
| `over` | pushes a copy of the second element (`a b` → `a b a`) |
| `add` `sub` `mul` `div` `mod` | `a b` → `a op b` (the top is `b`); `div` truncates toward zero, `mod` takes the sign of `a` |
| `print` | pops and prints the value on a line |
| `jmp L` | jumps to `L` |
| `jz L` | pops; if it's zero, jumps to `L` |
| `jnz L` | pops; if it isn't zero, jumps to `L` |
| `halt` | stops |

Execution also stops when the `pc` goes past the last instruction. Addition, subtraction and multiplication wrap around in 64 bits (two's complement).

## Errors

When you detect an error, print the message on a line and stop:

- operation without enough values on the stack: `erro: pilha vazia`
- `div` or `mod` by zero: `erro: divisao por zero`
- jump outside the program: `erro: salto invalido`
- more than 100000 values on the stack: `erro: pilha cheia`
- more than $10^6$ instructions executed: `erro: limite de passos`

The messages are part of the expected output: print them exactly as above.

## Input

One line with the number of instructions $N$, where $1 \le N \le 10^4$, and $N$ lines, one instruction per line. `N` in `push` fits in a signed 64-bit integer.

## Output

Everything `print` printed, in order, plus the error message, if any.

## Example

Input:

```
9
push 5
dup
print
push 1
sub
dup
jnz 1
pop
halt
```

Output:

```
5
4
3
2
1
```
