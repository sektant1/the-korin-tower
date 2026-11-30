---
title: "Sphere Ray Tracer"
hints:
  - "Build a `Vec3` struct with addition, subtraction, multiplication by a scalar and the dot product (`dot`). Everything else follows from that."
  - "The ray direction for pixel `(i, j)` is `(-vw/2 + (i+0.5)*vw/W, vh/2 - (j+0.5)*vh/H, -1)`. Mind the sign of `y`: row 0 is the top of the image."
  - "Use the form with $h = \\vec d \\cdot (C - O)$: the discriminant becomes $h^2 - a c$ and the nearest root is $t = (h - \\sqrt{\\Delta}) / a$."
  - "The normal is $(P - C) / r$. Map it from $[-1, 1]$ to $[0, 1]$ with $0.5 \\cdot (n + 1)$ and convert each channel with `(int)(255.999 * c)`."
---

Generate a P3 PPM image of a sphere colored by its normals, with a gradient sky behind it. Run it with the input `256 128` and the image shows up in the output panel.

![Camera, viewport and sphere](./assets/camera.svg)

## Scene

- camera at the origin $O = (0, 0, 0)$, looking toward $-z$
- viewport with height $v_h = 2$ and width $v_w = 2 \cdot W / H$, at focal distance $1$ (on the plane $z = -1$)
- sphere with center $C = (0, 0, -1)$ and radius $r = 0.5$

For the pixel at column $i$ and row $j$ (row 0 at the top), the ray is $O + t\,\vec d$ with

$$
\vec d = \left(-\frac{v_w}{2} + \frac{(i + 0.5)\,v_w}{W},\ \frac{v_h}{2} - \frac{(j + 0.5)\,v_h}{H},\ -1\right)
$$

## Ray-sphere intersection

Substituting the ray into the sphere equation $\lVert P - C \rVert^2 = r^2$:

$$
a = \vec d \cdot \vec d,\quad h = \vec d \cdot (C - O),\quad c = \lVert C - O \rVert^2 - r^2,\quad \Delta = h^2 - a c
$$

If $\Delta \ge 0$ and $t = \dfrac{h - \sqrt{\Delta}}{a} > 0$, the ray hits the sphere at the point $P = O + t\,\vec d$.

## Color

- On a hit: normal $\hat n = (P - C) / r$, color $= 0.5\,(\hat n + 1)$.
- On a miss (sky): with $\hat d = \vec d / \lVert \vec d \rVert$ and $\alpha = 0.5\,(\hat d_y + 1)$, color $= (1 - \alpha)\,(1, 1, 1) + \alpha\,(0.5, 0.7, 1.0)$.

Each channel becomes an integer with $\lfloor 255.999 \cdot c \rfloor$.

## Input

One line with `W H` (width and height, $1 \le W, H \le 512$).

## Output

A P3 PPM image: the header `P3`, `W H`, `255`, then one `r g b` pixel per line, left to right, top to bottom.

```
P3
4 2
255
...
```

The checker compares pixel by pixel with a tolerance of ±2 per channel, because different compilers give slightly different floating-point results.
