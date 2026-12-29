# The dual roof

The page is built, creased; the soap film is not. Numbers come from `tools/probes/dualroof.mjs`, run on
three reticulum patches (sun, star, deca) of about 8,500 vertices each.

## The idea (Jake, 2026-12-28)

Draw the Penrose–Wieringa roof, then join the centers of neighboring golden rhombs. Each
vertex of the roof becomes a face, and each rhomb becomes a corner. It is a new roof, on
a fresh experimental page like Centers, with patches from the **reticulum** instead of a
seed and a generation. Penrose first; non-integer classes later.

**On the name.** The roof is made of the triacontahedron's faces, and the dual of the
triacontahedron is the **icosidodecahedron**: 12 pentagons, 20 triangles, 30 corners.
The *truncated* icosidodecahedron is a different solid, with 120 corners. So this is the
icosidodecahedron's roof. Its regular pentagon and equilateral triangle both appear
here at exactly the solid's own size.

## What the faces are

Rhomb edge is 1. Every side of every dual face is one of two lengths, half a diagonal of
the golden rhomb:

    S = 0.5257 (half the short diagonal)     L = 0.8507 (half the long one)     L/S = φ

Penrose has eight vertex stars. "Star" lists the rhomb angles round the vertex in units
of 36°.

| where | star | share | dual face | flat? |
|---|---|---|---|---|
| **extreme**, star group | 22222 | 4% | regular pentagon, side L | yes, level |
| **extreme**, boat group | 2224 | 9% | **rhombus** 72/108, side L | yes, level |
| **extreme**, diamond group | 244 | 15% | golden triangle 72/72/36, sides L L S | yes, level |
| middle | 334 | 38% | equilateral triangle, side L | yes, tilted 37.4° |
| middle | 22222 | 2% | regular pentagon, side L | yes, level |
| middle | 12133 | 24% | five sides | **bent** |
| middle | 112222 | 3% | six sides | **bent** |
| middle | 1121122 | 6% | seven sides | **bent** |

So about two thirds of the faces are flat and one third are bent.

**The extremes always lie flat.** At index 1 or 4 every edge leaves in the same vertical
sense, so all the neighbors are at one height and so are the rhomb centers.

**The boat gives a rhombus, not a trapezoid.** Four edges give four centers, which are
half the midpoint figure of a quadrilateral, and that is always a parallelogram.

### The trapezoid is in the bent faces

Each bent face creases into flat panels along diagonals:

| face | fewest panels | panels |
|---|---|---|
| five sides | 2, one way | level **trapezoid** 72/108/108/72 + 36/108/36 triangle, tilted 63.4° |
| six sides | 2, one way | level **trapezoid** 72/108/108/72 + trapezoid 60/120/120/60, tilted 37.4° |
| seven sides | 3, **two** ways | A: level golden triangle + two trapezoids 60/120/120/60 at 37.4° |
| | | B: level trapezoid + trapezoid at 37.4° + 36/108/36 triangle at 63.4° |

The crease lengths are φL = 1.3764 and, in B only, 2L = 1.7013.

### Two terraces

A rhomb runs 1–2–3 or 2–3–4, so its center is at index 2 or index 3, never anywhere
else. **Every corner of the dual roof lies on one of two level planes**, 1/√5 = 0.447
apart. The extremes are flats on those terraces, and the tilted panels are the slopes
between them. The original roof is three times as deep.

## The page

`dualroof.html` with `src/dualroof3d.ts` (view) and `src/dualroof.ts` (geometry, no
three.js, so a node tool can check it).

**Patch.** The floating reticulum supplies γ, its presets and the radius. No seed menu
and no generation. The radius is pentagrid's own decagon trim. A radius of 20 is about
1,600 rhombs and 30 about 3,600, and either generates in under 30 ms.

**Layers**, each with its own visibility and opacity:

1. the Wieringa roof, ghosted by default
2. the dual roof
3. dual edges, and creases drawn differently from edges

**Color**, by the kind of dual face first. The three extremes take the existing
star / boat / diamond palette, so a pentagon, rhombus and golden triangle match the
groups they sit on.

**Bent faces: a cheap option and an expensive one** (Jake, 2026-12-28), on one switch.

- **Creased** (cheap, the default): the flat panels tabled above. Seven-sided faces use
  A, which keeps a golden triangle, a shape the roof already has. Can be cut from paper.
- **Soap film** (expensive): the surface of least area spanning the face's outline, mean
  curvature zero. Smooth, with no creases and no A-or-B choice, but curved, so it cannot
  be cut from flat paper. Flat faces are unchanged.

The film needs no solving per face. There are three bent outlines, so each is solved
once: triangulate it, hold the boundary, and move the interior points until the area
stops falling. Every copy is then that mesh turned, moved or reflected. The cost is in
triangles drawn, so the mesh density should drop as the radius grows. Each face is its
own film on its own frame; this is not one foam, and films meeting along a shared edge
do not meet at Plateau's 120°.

**Edge of the patch.** A vertex gets a face only when all its rhombs are present. Generate
a little beyond the radius and trim afterwards, so faces are not lost at the rim.

## The generator — **done**

`src/pentapatch.ts` was written for the Exceptional page and no page uses it. Three
changes make it serve here, with a fourth, `openSingular`, that leaves out every rhomb
on a concurrence:

1. **Subtract Σγ from the index.** It assumed Σγ = 0. At sun (Σγ = 1) it silently dropped
   part of the tiling, and at star (Σγ = 2) it returned nothing.
2. **Trim by radius** as well as by its line-number window.
3. **Fill in `group`.** Each rhomb has exactly one corner at index 1 or 4, and the rhombs
   round that corner are its star, boat or diamond. Checked against the deflation's own
   labels on eight seed patches: 5,972 of 5,972.

`tools/vendor-pentagrid.mjs` copies only the `grow.js` closure. The reticulum, γ and grow
entries together are 24 modules, 227 KB, plus three stylesheets, all already published.

## Correction owed to NOTES.md

"Settled: no de Bruijn generator" says a pentagrid cannot give Sun, Star or the Queen.
It can. Up to a rotation, and a small shift for Deca, every rhomb of the generation 3
seed is in the pentagrid patch: Sun 2,440 of 2,440 at γ = 1/5 each, Star 2,075 of 2,075
at 2/5 each, Deca 610 of 610 at (0, 1, −1, −1, 1)/1000.

## Steps

1. **Done.** Generator changes above, checked in `tools/pentapatch.mjs`.
2. **Done.** `src/dualroof.ts` and `tools/dualroof.mjs`, asserting the tables in this file.
3. **Done.** The page with a fixed sun patch: roof, dual, creases.
4. **Done.** The reticulum on the page, with buttons for sun, star and cartwheel (`deca`).
   Singular presets are avoided for now (Jake, 2026-12-29): the last good patch is held.
5. **Done.** Color, opacity and saved settings.
6. The soap film: solve the three outlines in `src/dualroof.ts`, check in
   `tools/dualroof.mjs` that each has less area than its creased version, add the switch.

## Open

1. **Singular γ** (decagon, couple). The dual has no answer at the concurrence itself.
   Avoided for now. Leaving a hole was the first idea, but it is many holes, not one:
   within radius 12 the decagon grid has 71 concurrences, strung along its five lines.
   Opening them all leaves the dual roof in ten separate sectors.
2. **Non-integer Σγ.** Later. Until then the page keeps the last good patch and says why.
   A first look at one such class found new stars, including a ten-sided flat face, and
   centers on three levels instead of two.
