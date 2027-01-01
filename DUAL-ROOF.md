# The dual roof

The page is built, creases and soap film both. What is next starts at
"Next: families and roads". Numbers come from `tools/probes/dualroof.mjs`, run on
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

**Bent faces: a cheap option and an expensive one** (Jake, 2026-12-28), on one
**sharpness** slider (Jake, 2026-12-29): 1 is creased, 0 is the film, and between them each
point's height is a blend of the two. `src/film.ts`.

- **Creased** (cheap, the default): the flat panels tabled above. Seven-sided faces use
  A, which keeps a golden triangle, a shape the roof already has. Can be cut from paper.
- **Soap film** (expensive): the surface of least area spanning the face's outline, mean
  curvature zero. Smooth, with no creases and no A-or-B choice, but curved, so it cannot
  be cut from flat paper. Flat faces are unchanged.

The film needs no solving per face. There are three bent outlines, so each is solved
once: triangulate it, hold the boundary, and move the interior points until the area
stops falling. The film saves 3 to 8 percent of the creased area on Penrose's three. Every copy is then that mesh turned, moved or reflected. The cost is in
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
6. **Done.** The soap film, checked in `tools/dualroof.mjs` to have less area than the
   creased version of the same face.
7. **Done.** Any regular Σγ, with the anti-Penrose presets.

## Open

1. **Singular γ** (decagon, couple). The dual has no answer at the concurrence itself.
   Avoided for now. Leaving a hole was the first idea, but it is many holes, not one:
   within radius 12 the decagon grid has 71 concurrences, strung along its five lines.
   Opening them all leaves the dual roof in ten separate sectors.

## Anti-Penrose — **done**

Σγ half way between whole numbers. Presets, as they read on the dials: **sun\*** 100,
**star\*** 300, **flower** 500 on every axis.

The index runs 1 to 5, so rhomb centers lie at 2, 3 and 4 and there are **three
terraces**. A rhomb at 2-3-4 has no extreme corner, so there are no stars, boats or
diamonds. More faces are flat than in Penrose, about 85 percent against 67. The new flat
ones are a **square** tilted 31.7° and a level regular **decagon** of side S, one for each
flower of ten thin rhombs. The new bent ones have up to nine sides.

Any other regular γ works too. Over all of them the same sixteen vertex stars turn up as
in pentagrid's `vertexenv.ts`. When Σγ is a hair off a whole number, a small patch shows only two terraces and
is drawn as the Penrose patch it is.

## Sticks and balls — **done** (Jake, 2026-12-29)

Two independent sets, one for each roof, each switched separately from the surfaces.

**Dual roof — done.** As on the Exceptional page: black balls at the corners, colored sticks
along the edges, chosen separately.

**A stick takes the color of its gridline.** This is more than a coloring. Two rhombs that
share an edge are neighboring crossings on one gridline, so **every edge of the dual roof
is a piece of one gridline and every corner is a crossing**. The dual roof is the
pentagrid itself, bent into space: a chain of same-colored sticks is one grid line. Color
by the shared roof edge's family, using the reticulum's five colors, which are already
the ones on its axes. (`goldenview.ts` already has this choice for its own sticks, under
"parallel" and "perpendicular".)

**Black sticks are the Cage's metal**, pale and dark only where it reflects something dark.
Painting them black was a mistake of material, not of lighting.

**Original roof — done** (2026-12-29). Balls at its vertices, above and below the dual's
faces: none, colored, numbered with the index, or lettered with the vertex star. Colors are
pool balls by index, in three sets from Jake: Traditional, Pro-Cup TV, Tournament Black.
Letters are pentagrid's `VE_CODE`, copied here until its `lib/` publishes them. Every ball
keeps its figure toward the camera.
The size slider takes off belt first, then shrinks the whole ball. A figure under 5.5
pixels tall is left off, circle and all, and the ball is plain color until you zoom in. A rim vertex has no whole star and so no letter.

## Folds and isoglosses — **done** (2026-12-29)

Creases are Yoshizawa–Randlett lines seen from above: mountain `12 3 1 3 1 3`, valley
`4 3`. The middle of a crease falls in the middle of a long dash, so it reads the same from
both ends. The unit grows with the radius so the dots do not vanish.

Isoglosses stand at quarters of an index step, the heights the rhomb roof's own do. They
run straight on slopes and curve on films, from one rule: `src/contour.ts`.

## Next: families and roads

The level faces join edge to edge into **roads** along each terrace. Options to come: one
color per terrace and a brighter road. To measure first: whether each terrace is one connected road or many, and
how that changes off Penrose.

## Grow — both roofs **done** (Jake, 2026-12-29), slab still to do

Each roof has a Grow section with its own checkbox, and one pair of numbers drives both:
**grow** from the grid to the tiling, **fold** from flat to full height. `src/growth.ts`.

- **A rhomb grows from an intersection.** It is a dot on its crossing and opens there,
  with gaps between it and its neighbors that close at the end.
- **A dual face grows from a K-region**, the cell of the grid whose K-tuple is its vertex.
  It is never small, and the regions fill the plane from the start. It bends into place.
- **They stay together**, since the dual's corners are the rhombs' centers.
- **A gridline has two routes.** Through the rhombs it is half a tile, the gap, half the
  next tile. Along the dual it is the straight sum of those three. One line at the start,
  and touching at every crossing after. Finished, the first is always 1 long and the second
  0.8507 or 0.5257, with 0.263 or 0.425 between them at most.

Checked in `tools/growth.mjs`: no dual face or panel turns over on the way, and no crossing
travels more than about one rhomb edge. That needs the grid shifted by `Σ γⱼvⱼ` as well as
scaled by 5/2. pentagrid does not shift, and its tiling slides that far when γ is not
symmetric.

Films are exact only when fully grown and folded. On the way they are the finished film
carried along by its corners, since every half-grown face is a different shape.

Next here: the **slab**, the roof's growth and then thickness along the vertical axis.

## One page, three grids (Jake, 2026-12-30)

`dualroof.html` is P₅, `?n=7` is P₇ and `?n=4` is P₄, chosen by a switch at the top of the
panel. Names follow Lutfalla: `P_n(a/b)` is n families with every offset a/b. The Sun is
P₅(1/5), the Star P₅(2/5), the Flower P₅(1/2). Each grid has its own text and its own saved
settings, and P₇ has a menu entry of its own.

**P₄ does not lift like the odd ones.** Its directions are spread over half a turn and do not
add to zero, so equal climbs lean. Measured on P₄(1/2) in `tools/probes/fourroof.mjs`,
checked in `tools/tetraroof.mjs`:

| | leaning, every step ½ | level |
|---|---|---|
| slope | 33.2° | 0 |
| tiles | true rhombs, edges all alike | edges of two lengths |
| climbs | ½ | ±0.462, ±0.191 |
| flat dual faces | 77% | 77% |

Level needs `Σ hⱼvⱼ = 0`, and no four equal climbs manage it, whatever their signs: the least
lean is 15.1°. All three- and four-sided dual faces are flat either way, no five-, seven- or
eight-sided one is. A level P₄ has no terraces: its centers stand at ever more heights.

## Looking for the heptagrid's own rise (Jake, 2026-12-31)

`tools/probes/nativerise.mjs`, `tools/probes/singular7.mjs`. Every rule below gives ½ for
five. For seven they part company, and no rise found satisfies them all.

| rule | general | seven |
|---|---|---|
| two rhombs alike, 1 and 3 | | 1/(2√ρ) = 0.3725 |
| an edge is square to the sum of the others | 1/√(n − 1) | 1/√6 = 0.4082 |
| **dihedrals in n-ths** | **x / 2√(1 + x)**, x = φ or ρ | **0.5382** |
| edges and an equal axis spread evenly | √((n − 2) / 2(n + 1)) | √5/4 = 0.5590 |
| two rhombs alike, 2 and 3 | | ½√σ = 0.7495 |

At 0.5382 the 133 hexahedron has dihedrals 4/7, 4/7, 2/7 of a half-turn, as the pentagrid's
122 has 3/5, 3/5, 2/5, and seven of them close up around an edge. Family 2 stays out: seen
along an edge, families 1 and 3 fall on a regular 14-gon and family 2 does not.

**The slab points at the same rise** (Jake's clue). Drop the roof by one edge and the walls
are rhombs with cosine h/L. They match rhomb k when `h = |cₖ| / √(1 − 2cₖ)`: ½ for both of
the pentagrid's rhombs, and for seven 0.5382 for rhomb 3, 0.1851 for rhomb 2, never for
rhomb 1. So at 0.5382 the slab needs no new rhomb, and the cell under a rhomb 3 has all six
faces alike.

**And so does the solid.** At 0.5382 an axis of one edge puts ring 3's normals through the
center, as it does for both rings of the triacontahedron. Ring 3 and the belt are then 28
congruent rhombs touching one sphere, of radius 2.1906. At rise ½ the axis that centers ring
3 is exactly ρ − ½ = 1.3019, Jake's favorite, but the belt is not rhomb 3 there.

All of it is on `zonohedra.html` under Demonstration, and checked in `tools/zonohedra.mjs`.

**Settled (Jake, 2026-12-31): 0.5382 is the heptagrid's rise**, and the default everywhere.
1/(2√ρ) and ½√σ stay as "earlier tries".

**It generalizes to every odd n**, with x = 2cos(π/n) in `x / 2√(1 + x)`. The slab's walls
are rhomb m = (n−1)/2, since cₘ = −x/2 turns `|cₘ| / √(1 − 2cₘ)` into the same formula. n of
the gem 1mm close round an edge, because `tan(π/n)·tan(mπ/n) = 1 + 2/x`. The slab's piece
under rhomb 1 is congruent to that gem. One edge of axis centers rhomb m and the belt, 4n of
n(n+1) faces. Measured for n = 3 to 15 and 101 in `tools/probes/oddrise.mjs`. At n = 3 the
solid is the rhombic dodecahedron, 12 of 12 centered; at 5 the triacontahedron, 30 of 30;
from 7 on it is partial. The rise tends to 1/√3. Even n has no level roof to apply it to.

## Gems at the singular points (2026-12-31)

`src/gems.ts`, checked by `tools/gems.mjs`. Where k lines meet, the 2k-gon is one tile of the
roof and the zonohedron on its k lifted generators stands in it. In the dual the middle of
that solid is one corner, with 2k sides. Kinds are named by the gaps between families. P₇
has 115 and 124 (saddles, pink), 133 and 223 (peaks and pits, green). With rational offsets a
124 needs whole-number offsets on all three of its families, and there is only one per
triple; the others come in rows. Four lines are blue, five or more lavender.

## Heptagrid — base work **done** (Jake, 2026-12-29)

`dualroof.html?n=7`, or Patch → Grid. Seven families in place of five, chosen at loading.
`pentaPatch` takes seven offsets, `dualRoof` takes the number of families, and growing,
creasing, films and isoglosses follow without change. Checked in `tools/heptaroof.mjs`.

At radius 16, low rise, every offset equal:

| | 1/7 | 2/7 | 3/7 | 1/2 |
|---|---|---|---|---|
| flat faces | 82% | 76% | 75% | 79% |
| kinds of face, mirror images as one | 36 | 35 | 38 | 39 |
| of them bent | 15 | 15 | 19 | 17 |
| most sides | 10 | 7 | 7 | 14 |
| most panels in one bent face | 3 | 3 | 3 | 5 |

The pentagrid is 68% flat, so a heptagrid's dual has **more of it flat, not less**. No face
turns over while growing, and no crossing travels more than about 1.4 edges.

**Three rhombs, and two special heights.** Generators `(vⱼ, h)` that are c families apart
have dot product `cos(2πc/7) + h²`. Two shapes become one rhomb when theirs are equal and
opposite. At five there is one pair to match, at h = 1/2, and that is the golden rhomb. At
seven no height matches all three, but two heights each match a pair. Both are made of the
heptagon's diagonals, ρ = 1.80194 and σ = 2.24698:

| rise h | shape 1 | shape 2 | shape 3 | |
|---|---|---|---|---|
| 0 | 51.43° | 77.14° | 25.71° | flat |
| 1/(2√ρ) = 0.3725 | **47.98°** | 85.78° | **47.98°** | diagonals σ : 1. Low, the default |
| 1/√(2σ) = 0.4717 | 46.21° | 90° | 56.29° | shape 2 is a square |
| √σ/2 = 0.7495 | 40.63° | **77.45°** | **77.45°** | diagonals σ : ρ. High |
| √(ρ/2) = 0.9492 | | | 90° | shape 3 is a square |

So a paper heptagrid roof can be made from two rhombs instead of three.

**Terraces: four when Σγ is whole, five when not.** They are far from equal. At 1/7 the
middle two hold 91% of the rhombs. At 1/2 the middle one alone holds 61% and the outer two
0.75% each, the nearest 24 edges from the center, so a small patch shows three.

What stays the pentagrid's: rhomb groups and their palettes, the sixteen letters, and the
names of faces. On a heptagrid a face's color says how many sides it has, green for bent.

### Its solid: `zonohedra.html` (Jake, 2026-12-29)

The seven generators span a **polar zonohedron**: 42 rhombs in six rings of seven, shapes 1,
2, 3, 3, 2, 1. Geometry in `src/zonohedra.ts`, checked by `tools/zonohedra.mjs`.

- **The tiling's star is its cap.** The star at index 6 (every offset 1/7) holds all 21
  rhombs of the first three rings and none of the fourth. The solid spans eight layers and a
  roof has six, so a roof holds half at most.
- **Layer radii are 1, ρ, σ, σ, ρ, 1.**
- **Even spacing of the layers is forced**, not assumed: a rhomb on layers k−1, k, k, k+1 is
  flat only if the middle one is half way.
- **Normals.** Each ring's meet at a point on the axis. Rings k and k+1 share it exactly when
  their rhombs are congruent, `h² = −(cₖ + cₖ₊₁)/2`. So at √σ/2 rings 2 and 3 share one, and
  touch one sphere. Rings 1 and 2 never can: their points stay at least 0.8955 apart.
- **The triacontahedron's analog.** At five, h = 1/2, both rings share a point, and an axis
  generator of one edge brings it to the center: the triacontahedron, all 30 normals through
  the center. At seven, √σ/2 with an axis of 0.4526 brings 42 of 56 normals to the center.
  The 14 at the poles miss it by 1.017, and the belt touches a slightly larger sphere.

- **It dissects** into one hexahedron per three generators: 35, or 56 with the axis. At any
  rise there are four shapes, 7 of volume 1, 14 of σ, 7 of 1 + ρ, 7 of ρ + σ = ρσ. At
  1/(2√ρ) and √σ/2 their faces are only two rhombs, one shape has all six alike, and the 14
  are all one shape rather than mirror pairs. With the axis there are seven shapes and a
  third kind of face. No dissection has the sevenfold turn.
  Wider survey in `tools/probes/hexcells.mjs`.

Next here: whether any dual faces deserve names. To make all the normals meet, the faces
have to stop being rhombs: 42 kites round a sphere are possible, and not looked at yet.

### Opening a gem, and the heptagrid's slab (2026-12-31)

**A click opens a gem** into its underside and top, with one *reading* between them: rhombs
that fill the hole. `readings` in `src/gems.ts` puts a plane across each generator and takes
level slices. Each slice's dual tiles the 2k-gon, and raising it steps over one hexahedron
at a time, so there are C(k, 3) steps: 1, 4, 10, 20, 35 for three to seven lines. This is one
path. The decagon has 62 readings in all, and ten are legal Penrose.

**The slab** is on `hexroof.html` (`?n=7`), from `gridLayer` in `src/hexlayer.ts`, checked by
`tools/slab7.mjs`. Three pieces: under rhomb 1 the 133 gem standing on edge, under rhomb 3
one with six faces alike, and one under rhomb 2. Volumes for rhombs 3, 1, 2 are 1 : ρ : σ,
and so are their numbers in the limit: 1 : 1.807 : 2.243 at radius 40. Every wall is rhomb 3.
