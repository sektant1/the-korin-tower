---
title: "Brainfuck Interpreter"
hints:
  - "Eight instructions and a 30000-byte tape. The only real care needed is the `[` `]` pair: precompute, for each bracket, the index of its match, with a stack, before executing."
  - "Cells are `unsigned char`: `255 + 1` wraps to `0` on its own in C. Don't use `int` for the tape."
  - "The program's input (`,`) is whatever comes after the first line. Read the program with `fgets` and the rest with `getchar()`; on `EOF`, store `0`."
  - "Count the executed instructions and stop at $10^6$. Without that, `+[]` hangs your judge."
---

Brainfuck is a Turing-complete language with eight symbols, a tape and a pointer. The interpreter fits in a few dozen lines.

## The machine

A tape of 30000 one-byte cells (0 to 255, wrapping around), a pointer starting at cell 0, and a program with the symbols:

| symbol | effect |
|---|---|
| `>` `<` | moves the pointer right / left |
| `+` `-` | increments / decrements the current cell (modulo 256) |
| `.` | writes the current cell's byte to the output |
| `,` | reads one byte of input into the current cell; at the end of input, stores `0` |
| `[` | if the current cell is 0, jumps past the matching `]` |
| `]` | if the current cell isn't 0, jumps back past the matching `[` |

Any other character in the program is a comment and must be ignored.

## Errors

- unmatched brackets: print `erro: colchetes` before executing anything
- pointer leaving the tape: `erro: fita` and stop
- more than $10^6$ instructions executed: `erro: limite de passos` and stop

The error message comes after whatever was already written, on its own line. The messages are part of the expected output: print them exactly as above.

## Input

The first line is the program (up to $10^4$ characters). Everything after the line break is the program's input, byte by byte.

## Output

Exactly the bytes written by the program, plus the error message, if any.

## Example

Input:

```
,[.,]
ola korin
```

Output:

```
ola korin
```
