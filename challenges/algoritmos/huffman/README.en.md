---
title: "Huffman Coding"
hints:
  - "Count the frequency of each character. Then, repeatedly, merge the two least frequent nodes into a parent node with the sum; the parent goes back into the set."
  - "The total cost is the sum of the frequencies of all internal nodes created: each merge `a + b` adds `a + b` bits to the total. You don't need to build the codes."
  - "There are at most 95 symbols: an array and a linear search for the minimum work fine. A heap is more elegant, but optional."
  - "A text with a single distinct symbol has no merges at all: by convention, each occurrence costs 1 bit."
---

ZIP, PNG, JPEG and MP3 use Huffman coding (1952) at some stage. Frequent symbols get short codes, rare symbols get long codes, and no code is a prefix of another.

## Task

Given a text, compute how many bits it takes when encoded with an optimal Huffman code. How you break ties doesn't matter: the total is the same for any optimal code.

If the text has a single distinct symbol, each occurrence costs 1 bit.

## Input

One line with the text, 1 to $10^5$ printable ASCII characters (space included). The trailing line break isn't part of the text.

## Output

One integer: the total number of bits.

## Example

Input:

```
abracadabra
```

Output:

```
23
```

Frequencies: `a` 5, `b` 2, `r` 2, `c` 1, `d` 1. An optimal code uses 1 bit for `a`, 3 for `b` and `r`, and 3 or 4 for `c` and `d`: $5 \cdot 1 + 2 \cdot 3 + 2 \cdot 3 + 1 \cdot 3 + 1 \cdot 4 = 23$ (or any other split that adds up to 23).
