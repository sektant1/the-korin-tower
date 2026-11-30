---
title: "Run-Length Encoding"
hints:
  - "Walk the line with two indices: `i` marks the start of the run, `j` advances while `s[j] == s[i]`."
  - "Lines can be long: read with `fgets` into a big buffer (or `getline`) and strip the trailing `\\\\n` before counting."
  - "An empty line becomes an empty line. Don't print `0`."
---

Run-length encoding (RLE) replaces each run of repeated characters with the count followed by the character: `aaaabbc` becomes `4a2b1c`. The PCX format and fax machines used it to save bytes.

## Task

For each line of input, print the compressed version: each run of equal characters becomes the count followed by the character.

## Input

Lines of text until the end of input, each with up to $10^5$ characters, only ASCII letters (`a`-`z`, `A`-`Z`). There may be empty lines.

## Output

One compressed line for each input line. An empty line produces an empty line.

## Example

Input:

```
aaaabbc
KAMEHAMEHAAAAA
z
```

Output:

```
4a2b1c
1K1A1M1E1H1A1M1E1H5A
1z
```
