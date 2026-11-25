# The six P1 tiles, built solid

A plan, and its own project. The site's other work is in [PLAN.md](PLAN.md) and
[NOTES.md](NOTES.md); nothing here changes those pages except the coloring in Part 1.

## The target

Six physical models — `Pe5`, `Pe3`, `Pe1`, `St5`, `St3`, `St1` — each built as the
layer of golden hexahedra under its own patch. Three pentagons, a star, a boat and a
diamond: the complete P1 alphabet, in the hand, and **interlocking into a larger map**.

Generation 2 is the set to build.

| set | what | rhombi | slab faces | note |
|---|---|---|---|---|
| **gen 1, `Pe*` only** | 3 models | 5, 4, 3 | 20, 16, 12 | `St*` emit no rhombi at gen 1 — there is nothing to build |
| **gen 2, all six** | 6 models | 96 total | **286 total** | the interlocking set; a dozen sheets for the lot |
| gen 3, all six | 6 models | 732 total | 1846 total | one model at a time, at most |

Generation 3 was the first target and it is over-ambitious for a map: `St5` alone is
430 faces with 100 walls, and the six together are ten times the paper of the gen-2
set. The gen-3 numbers stay in this document because they are measured and because the
method does not change with size — but the project is gen 2, with gen 1 as the first
thing to cut out.

Why all six rather than the pentagons alone: from NOTES, *"Settled: `Pe*` are
pentagons"* — the `St*` tiles emit no rhombi at generation 1 and first contribute a
generation later, and **mapping the full P1 ↔ P3 correspondence needs the gen-3 rhombi
of `St*` as well as of `Pe*`.** In model terms, one generation lower: the gen-2 `St*`
are the first star, boat and diamond that exist as solids at all.

---

## Part 1 — Rhomb groups, and one list of schemes — **done**

**The name is "rhomb groups".** There are three of them — star, boat and diamond — and
that is what the controls now say. It also settles a naming collision that had been
sitting in the source: the *P1 tiles* `Pe5`, `Pe3`, `Pe1` are pentagons, while the
*rhomb groups* they emit are shaped like a star, a boat and a diamond. Two different
things; calling the coloring "rhomb groups" lets both keep their proper names.

The three palettes are the same scheme three times over, so they are named together:

| scheme | source | character |
|---|---|---|
| **Rhomb groups** | `GROUP_COLORS` | the screen strengths: pale blue-purple, yellow, tan |
| **Classic rhomb groups** | `CLASSIC_COLORS` | penrose-mosaic's own start-up colors, verbatim: blue, yellow, orange — the deep version of the palette above |
| **Plate rhomb groups** | `PLATE_COLORS` | sampled from `deca-shape-expansion.png`; meant to be used *with* the shading and isoglosses |

### What the harmonizing found

Five pages offered the roof's colorings and every one wrote its own `<option>` list.
Four labels covered two schemes — "Cluster", "Star / boat / diamond", "Mosaic classic",
"Mosaic plate" — and a reader moving between pages had no way to know which agreed.
Worse, the palettes themselves had drifted apart:

- **thick / thin** was `#9292e3` / `#eec09b` on paper and `0x8f8fdc` / `0xe2b184` on
  screen — the same bug the sheets were fixed for once already, still live between the
  flat pages and the three-dimensional ones.
- **height** was a four-color ramp in 3D against an eight-color wrapping palette on the
  canvas, although a vertex index is only ever 1, 2, 3 or 4.
- the **five** were declared three times, and `roof3d.ts` kept a fourth private copy.

`FILL_MODES` in `geometry.ts` is now the one list, `tileFill` the one flat answer, and
`roofFill` in `roofview.ts` the same answer as a `THREE.Color`, derived from the same
strings. `src/schemes.ts` fills a `<select>` from the list, so a scheme added once
appears on every page at once. A page with colorings of its own — Centers colors by
proper class — answers those first and delegates the rest.

### Which schemes a tile set can actually wear

A physical tile is one piece of card. If a scheme's pattern changes when the tile is
turned or turned over, you need one piece per variant. Counting distinct pieces among
the generation-1 tiles of `Sun` gen 4 and `Deca` gen 5 (thousands of each type):

| scheme | Pe5 | Pe3 | Pe1 |
|---|---|---|---|
| Kowalewski five — flat drawing | 1 | **5** | **5** |
| Kowalewski five — with heights | 2 | **10** | **10** |
| rhomb groups | 1 | 1 | 1 |
| tinted rhomb groups | 1 | 1 | 1 |

**The Kowalewski five cannot color a tile set.** It is a coloring of the six axes, so
turning a tile permutes it. Jake met this in penrose-mosaic and had to cut five of each
— that is the flat row, and it reproduces exactly. In three dimensions it doubles: a
180° turn about the vertical preserves the flat five-coloring but **inverts the lift**,
because the five generators sit 72° apart while the planar edge directions sit 36°
apart, so a half turn maps each direction to its own negative and every height with it.
Turning the tile over does not merge them back, since a mirrored five-coloring is not a
rotation of any five-coloring.

**The group schemes are the ones that survive.** A rhomb's group is which generation-1
pentagon it came from, which no isometry can change, so the pattern travels with the
tile: one piece per type, either way up.

### Tinted rhomb groups

The groups are not three kinds of rhomb — a boat is three thick and one thin, a diamond
one thick and two thin — so a flat group color hides which rhombus you are looking at.
`tintThin` carries each group's thin rhomb to the same hue and saturation at a lower
lightness, deeper rather than muddier:

| group | thick | thin |
|---|---|---|
| star `Pe5` | `#9292e3` | — |
| boat `Pe3` | `#e6e68e` | `#d6d645` |
| diamond `Pe1` | `#eec09b` | `#e08d4a` |

**The star group has no thin rhomb** and never will: `Pe5` emits five thick and
nothing else, so no rhomb in that group is ever thin. The scheme is five colors, not
six. (The other two are exact by construction — `Pe3` is 3:1 thick to thin and `Pe1` is
1:2, on every patch.)

### The rim as a matching rule — tried, and not needed

The top and the floor of a slab are spoken for. The rim is free, so it is where a
matching rule could live, and there is a natural one: a wall spans one lifting axis
`E_m` and the vertical, and `pairColor(m, 5) = m`, so **a wall's Kowalewski color is
its own axis** — the one place that coloring is a fact about the edge rather than an
orientation-dependent scheme. The axis says how a tile is turned; which end of the
wall's top edge is high says which way up it is.

The which-way-up mark works exactly, and is forced rather than lucky. Going
counter-clockwise round a rhombus the lift steps +1, +1, −1, −1, so **every rhombus has
two climbing walls and two falling ones**, and a shared wall is traversed the opposite
way by its two cells. Measured: **15,910 interior walls over three patches, every one
of them a climbing wall meeting a falling one, no exceptions.**

Jake proposed flipping the mark between thick and thin rhombi. Measured, that breaks
it, and on the majority of joins: same-type neighbors still complement (thick\|thick
1,520, thin\|thin 345 on Sun gen 3) but **thick\|thin neighbors come out identical**
(2,850, or 60%) — because the mark already flips when you cross an edge, and flipping
it again by type undoes it exactly when the types differ.

The intuition behind the proposal is real even though the rule is not: **the hill runs
along a different diagonal on the two rhombi** — the long one on a thick rhombus
(1.618 a against 1.176 a), the short one on a thin (0.618 a against 1.902 a). A thin
rhombus lies as a sliver *across* its own slope, so the two do look mirrored.

**Decided: no markers.** At generation 2 the rim's own zigzag is its key — the shape
is intrinsic and a builder needs no other cue. The finding is kept because it is what
a larger set would need. The **Rim** control on `hexroof.html` (*Same as cell*, *By
axis*, *By axis + rise*) stays as a way to see the structure.

**One deliberate exception**, recorded where it lives: the favicon designer keeps its
own deeper group colors. A favicon is read at 16 px against browser chrome of unknown
color, and the page strengths — chosen to be shaded over and crossed by isoglosses —
go to mush at that size.

## Part 2 — What a slab is

The layer is a **prism**. Every cell hangs straight down, so the whole solid is the
roof surface swept one unit along `e_z`:

> **slab** = { (x, y, z) : (x, y) in the patch, h(x,y) − s ≤ z ≤ h(x,y) }

**The boundary is a sphere of golden rhombi, and nothing else.** Top and floor are `F`
rhombi each; the rim is one vertical rhomb per boundary edge. A wall is spanned by
`E_m` and `e_z`, and `E_m · e_z = 1/√5` like every other pair among the six axes — so
a wall is the *same golden rhombus* as every roof face. **One cut shape for the entire
model**, walls included.

**One new fold angle — and it is the tight one.** The first draft of this document
claimed the slab folds on the roof's own {36°, 72°, 108°} and needed no new tooling.
`tools/slab.mjs` measured every crease on fifteen patches and found a fourth:

| crease | fold angles | count over gens 1–3 |
|---|---|---|
| roof \| roof | 36°, 72°, 108° | 879 / 412 / 139 |
| floor \| floor | the same, exactly | 879 / 412 / 139 |
| roof \| wall | 36°, 72°, 108°, **144°** | 216 / 8 / 198 / **78** |
| floor \| wall | 36°, 72°, 108°, **144°** | 78 / 198 / 8 / **216** |
| wall \| wall | 36°, 108° | 330 / 170 |

A **144° fold is a 36° dihedral** — a sharper wedge than anything on the roof, whose
tightest is 72°. It happens wherever a wall meets the rhombus it hangs from on that
rhombus's *downhill* side: the roof face slopes away from the rim edge while the wall
drops straight, and the two close on each other.

Look at the two wall rows and they are each other reversed. That is exact and obvious
once seen: **the roof and the floor are parallel, so a wall's fold to one and its fold
to the other add to 180°.** Every rim edge therefore has a tight joint at one end or
the other, and 294 of the 500 rim edges measured carry the 144° one.

So `tools.html`'s three gauge notches (144° / 108° / 72°, which measure dihedrals) do
**not** cover the model. A fourth at **36°** is needed, and it is the one a builder
will struggle with — that is where the collar wants hinging to the surface rather than
taping to it, since a fold holds an acute joint and tape does not.

### Heads and tails

The floor is a *translate* of the roof, so as a surface it is the same surface, with
the same colors on the same cells — a hexahedron's top and bottom faces carry the same
`pairColor(j,k)`. It does not follow that the two pieces are one drawing printed twice.

**The coloring lives on the outside of the solid.** The roof's outside faces up; the
floor's outside faces *down*. So the floor's sheet is the surface **seen from below**,
and that is a mirror:

- **hills and dales exchange** — a ridge seen from underneath is a trough;
- **mountain and valley exchange** with them;
- **the drawing is reflected**, and a reflection permutes the five axes.

The last one is the reason the two sheets cannot be shared. Colorings that depend only
on the rhomb — rhomb groups, thick/thin, height index — survive the patch's own mirror
and will look alike on both sides. **The Kowalewski five will not**: it is a coloring
of the six axes, a mirror sends axis `j` to `−j`, and the five-coloring is not
invariant under that permutation. There is no re-labeling of the palette that recovers
it.

So: **heads and tails, rendered separately.** Two sheets, mirror images, clearly
labeled so they cannot be swapped at the bench. The vocabulary and the controls for
this already exist — the parity radio, and Sheets' **Back side**, which NOTES records
as turning over *both* halves: `dales` carries the height, `backside` the folds. The
slab needs exactly that, applied to a whole second sheet rather than as an option on
the first.

### Measured

`V`, `E`, `F` are of the roof patch; the slab's counts follow. Heads parity.

| seed | gen | rhombi | thick/thin | V | E int | **walls** | slab faces | collar |
|---|---|---|---|---|---|---|---|---|
| Pe5 | 1 | 5 | 5/0 | 11 | 5 | 10 | 20 | 8.9 s |
| Pe3 | 1 | 4 | 3/1 | 9 | 4 | 8 | 16 | 7.2 s |
| Pe1 | 1 | 3 | 1/2 | 7 | 3 | 6 | 12 | 5.4 s |
| **Pe5** | **2** | 25 | 20/5 | 36 | 40 | 20 | 70 | 17.9 s |
| **Pe3** | **2** | 23 | 16/7 | 33 | 37 | 18 | 64 | 16.1 s |
| **Pe1** | **2** | 21 | 12/9 | 30 | 34 | 16 | 58 | 14.3 s |
| **St5** | **2** | 15 | 5/10 | 26 | 20 | 20 | 50 | 17.9 s |
| **St3** | **2** | 9 | 3/6 | 17 | 11 | 14 | 32 | 12.5 s |
| **St1** | **2** | 3 | 1/2 | 7 | 3 | 6 | 12 | 5.4 s |
| Pe5 | 3 | 140 | 100/40 | 171 | 250 | 60 | 340 | 53.7 s |
| Pe3 | 3 | 139 | 93/46 | 169 | 249 | 58 | 336 | 51.9 s |
| Pe1 | 3 | 138 | 86/52 | 167 | 248 | 56 | 332 | 50.1 s |
| St5 | 3 | 165 | 80/85 | 216 | 280 | 100 | 430 | 89.4 s |
| St3 | 3 | 105 | 50/55 | 141 | 175 | 70 | 280 | 62.6 s |
| St1 | 3 | 45 | 20/25 | 65 | 71 | 38 | 128 | 34.0 s |

Four facts fell out, each load-bearing:

- **Every patch boundary is a simple closed curve.** One loop, no pinch vertices, on
  all fifteen. The rim is a single ring — no islands, no figure-eights, no case
  analysis.
- **Euler = 1 on the patch**, so each is a disc and the slab boundary closes to a
  sphere: `2V − (2E + B) + (2F + B) = 2` exactly.
- **The rim spans a single height step** — 1..2 or 2..3 — at *every* generation
  measured. The collar's zigzag is therefore one step, `s/√5`, and its band height is
  exactly `(1 + 1/√5) s = 1.4472 s`, 36.8 mm at a 1 in side. Measured, not proved.
- **The bays are a gen-3 problem.** Boundary interior angles are always a multiple of
  72°, and the 288° notches are the bays a finger cannot enter:

| | Pe5 | Pe3 | Pe1 | St5 | St3 | St1 |
|---|---|---|---|---|---|---|
| 288° notches, gen 2 | **0** | **0** | **0** | 5 | 2 | **0** |
| 288° notches, gen 3 | 5 | 6 | 7 | 25 | 16 | 8 |

At generation 2 the three pentagons have no notch at all and the star family has
seven between them. Most of Part 4's cleverness is not needed at the size we are
building — which is a good reason to build that size.

---

## Part 3 — The distribution

Jake's question, and the answer is exact. The substitution matrix, counted directly —
row is the parent, column the gen-1 children inside one gen-2 tile:

| parent | Pe5 | Pe3 | Pe1 | St5 | St3 | St1 | total |
|---|---|---|---|---|---|---|---|
| Pe5 | 1 | 5 | 0 | 0 | 0 | 0 | 6 |
| Pe3 | 1 | 3 | 2 | 0 | 0 | 1 | 7 |
| Pe1 | 1 | 1 | 4 | 0 | 0 | 2 | 8 |
| St5 | 0 | 0 | 5 | 1 | 5 | 0 | 11 |
| St3 | 0 | 0 | 3 | 1 | 3 | 0 | 7 |
| St1 | 0 | 0 | 1 | 1 | 1 | 0 | 3 |

Its Perron eigenvalue is **φ⁴ = 6.854102** — tile count multiplies by φ⁴ per
generation, so the linear scale factor is φ². The eigenvector gives the limiting
frequencies, and every one of them is a power of φ:

| tile | frequency | closed form |
|---|---|---|
| `Pe1` diamond-group pentagon | **38.1966%** | φ⁻² |
| `Pe3` boat-group pentagon | **23.6068%** | φ⁻³ |
| `Pe5` star-group pentagon | **10.5573%** | φ⁻³/√5 |
| `St1` diamond | **14.5898%** | φ⁻⁴ |
| `St3` boat | **9.0170%** | φ⁻⁵ |
| `St5` star | **4.0325%** | φ⁻⁵/√5 |

Three relations hold exactly, and they are prettier than the percentages:

- **Each pentagon is φ² times as common as its star-family partner** —
  `Pe5:St5 = Pe3:St3 = Pe1:St1 = φ²`, all three.
- **Both families have the same internal ratio, `1 : √5 : √5 φ`** — for `Pe5:Pe3:Pe1`
  and for `St5:St3:St1` alike.
- **Pentagons are 72.3607% of all tiles** (= φ/√5), the star family 27.6393%
  (= 1/(φ√5)). Their ratio is again φ².

### The classic palette

Jake, 2026-11-25. The blue/yellow/orange scheme — `Pe3` yellow, `Pe1` orange,
`Pe5` *and the whole star family* blue, which is penrose-mosaic's own and is what
`pentagrid` draws (`view/pentagrid.ts`, `geometry/decor.ts`) — collapses the
six-way census into three, and the collapse is clean because blue's two parts add
to a power of φ:

| color | tiles | share of all tiles | closed form |
|---|---|---|---|
| **blue** | `Pe5` + `St5` + `St3` + `St1` | **38.1966%** | **φ⁻²** |
| **yellow** | `Pe3` | **23.6068%** | **φ⁻³** |
| **orange** | `Pe1` | **38.1966%** | **φ⁻²** |

so **blue : yellow : orange = φ : 1 : φ**, over a total of `2φ + 1 = φ³`. Blue is
`φ⁻³/√5 + 1/(φ√5)`, and that is exactly φ⁻² because `φ⁻¹ + φ⁻³ = √5 φ⁻²` — the
difference measured 0.0e0, not merely small. So **blue and orange are exactly
equal**: the ground is as common as the orange pentagons, tile for tile, and
yellow is 1/φ of either.

**By area the same three are not powers of φ**, and the two are worth not
confusing. With the shapes at unit edge (pentagon 1.720477, star 2.126627, boat
1.538842, diamond 0.587785) the area shares are blue **31.6294%**, yellow
**26.1153%**, orange **42.2554%**. Only `orange:yellow = φ` survives there,
because those are two pentagons of one shape; everything blue touches picks up the
pentagon-area constant. The φ : 1 : φ result is a *count*. Two more area facts
from the same weighting: the pentagons hold **80.05%** of the area against 72.36%
of the count, and `St5` and `St1` contribute **equal** area — 0.085757 each —
because `φ⁻⁵/√5 · star = φ⁻⁴ · diamond`.

### Rhomb groups

A pentagon emits its group and the star family emits nothing: `Pe5` → 5 thick, `Pe3` →
3 thick + 1 thin, `Pe1` → 1 thick + 2 thin. Weighting the frequencies by those counts:

| rhomb group | share of all rhombi | closed form |
|---|---|---|
| star (from `Pe5`) | **20.1626%** | √5 / φ⁵ |
| boat (from `Pe3`) | **36.0680%** | 4 / φ⁵ |
| diamond (from `Pe1`) | **43.7694%** | 3φ / φ⁵ |

so **star : boat : diamond = √5 : 4 : 3φ**, and the three add to φ⁵ = 11.090170.
The average P1 tile carries **φ² = 2.618034 rhombi**.

The same weighting gives thick = φ and thin = 1 — **thick : thin = φ exactly**, which
is the check that the eigenvector is right, since that ratio was known independently.

### The same census by color

The rhomb side and the palette are one table, because the three groups are named
for the three pentagons and the star family owns no rhombs: **everything blue
emits is `Pe5`'s star group, so blue is all thick and no thin.** In units of
1/φ⁵, where every entry is an integer or a small multiple of φ or √5:

| color | group | thick | thin | total |
|---|---|---|---|---|
| **blue** (`Pe5`) | star | **√5** = 20.1626% | **0** | √5 = 20.1626% |
| **yellow** (`Pe3`) | boat | **3** = 27.0510% | **1** = 9.0170% | 4 = 36.0680% |
| **orange** (`Pe1`) | diamond | **φ** = 14.5898% | **2φ** = 29.1796% | 3φ = 43.7694% |
| | | **φ⁴** | **φ³** | **φ⁵** |

The column sums are the pretty part: thick totals `√5 + 3 + φ = φ⁴` and thin
`1 + 2φ = φ³`, so **thick : thin = φ⁴ : φ³ = φ** falls out of the color classes
too, and the whole table adds to φ⁵ as the group table above does. Per average P1
tile that reads **exactly φ thick rhombi and exactly 1 thin**. And **every thin
rhomb is yellow or orange** — a blue tile has no thin rhomb anywhere in it, which
is the rhomb-side form of `St*` owning nothing.

**A finite patch will not show these numbers.** Convergence is slow and
boundary-dominated: `Pe5` at generation 6 has 12,161 tiles and still reads `St3` at
6.25% against the limiting 9.02%. Verify against the eigenvector, never against a
patch.

---

## Part 4 — Three documents, not one net

**Recommendation: do not unfold the slab as a closed surface.** Record the reason,
because the temptation is real and the mathematics is inviting.

The branch-cut argument generalizes cleanly. On the roof, a disc, `E_int = V_int + F −
1` and the cut set is a spanning tree of the vertex graph with the boundary contracted
to a point. On a sphere, `V − E + F = 2` gives `E = (F − 1) + (V − 1)` — hinges `F −
1`, cuts `V − 1`, and the cut set is a spanning tree of the **whole** vertex graph with
no contraction at all. `src/cuttree.ts` would need the contraction step dropped and
nothing else structural.

It is still the wrong thing to build. A one-piece net of a closed slab puts its seams
wherever the search likes, and a human has to close a cavity `s` deep along them. The
seams a builder wants are the two he would choose himself: **the top rim and the
bottom rim.** So the model is three documents:

| piece | what | how it is produced |
|---|---|---|
| **heads** | the patch's `F` rhombi, seen from above | the existing pipeline, unchanged |
| **tails** | the same `F` rhombi, seen from below | the same pipeline, mirrored — Part 2 |
| **collar** | `B` walls in rim order | new, and trivial |

**The collar needs no search.** Every crease in it is vertical, so the collar is a
genuine generalized cylinder and unrolls to a straight band with a guarantee of no
overlap at any length — the retired ribbon-strip theorem, which finally has the case it
was made for. Each wall advances the strip by `2/√5 = 0.894 s` and steps up or down by
`1/√5`. Nothing to optimize: lay it out, cut it at sheet width, letter the cuts with
the existing join machinery. At gen 2 every collar is 5.4–17.9 s long — a single strip,
one sheet, for any of the six.

---

## Part 5 — Getting a human to tape it together

**The governing constraint: once the tails piece is on, the cavity is closed.** It is
`s` deep and no hand goes in. Every join must be either reachable from outside the
finished model, or made before the last piece goes on.

### Assembly order

1. **Fold heads.** Alone, both hands free. The hard and interesting part, first.
2. **Fold tails.** The mirror sheet, folded the same way its own creases say.
3. **Fold the collar.** All creases parallel; one pass with a scoring comb.
4. **Tape the collar to heads**, working round the rim with the piece upside down on
   the bench. Every one of these joins is made into an open bowl and is reachable.
5. **Close with tails.** The one operation that cannot be inspected.

### The closure

Three ways to make step 5 human, in increasing order of cleverness:

- **Outside tape.** The collar's bottom edge butts the tails rim, and matte tape covers
  the seam from outside. Honest, reliable, visible — and impossible inside a bay.
- **A glue ledge.** Tabs on the collar's bottom edge fold inward; glue them, drop the
  piece on, press. Invisible and strong, but blind, and you get one attempt.
- **Tab through slit — recommended.** Give each tab a slit in the tails piece to pass
  through, just inside the corresponding rim edge, and fold it flat against the
  outside. **This converts an interior join into an exterior one**: you can see it,
  reach it, correct it, and it holds mechanically before any adhesive. The slits fall
  along tiling edges the sheet already prints, so they add no new line to the drawing.

Two aids that cost nothing and decide whether the thing is buildable:

- **Number the ring.** Boundary edges 1…B, printed three times: on the heads rim edge,
  on the collar's top edge, on the tails rim edge. Every face in this model is the same
  rhombus; without numbers there is nothing to align against, and a one-step slip is
  invisible until the ring fails to close.
- **Mark up, and mark which sheet is which.** An arrow on every wall — the collar band
  is 1.4472 s tall with a single-step zigzag, so it is nearly symmetric and will go on
  upside down at least once. And heads and tails are mirror images of each other, which
  is exactly the kind of pair that gets swapped at the bench.

### The bays

Where the rim turns through 288° the roof and the collar meet in a 72° slot that no
tape reaches. **At generation 2 the pentagons have none of these and the star family
has seven in total**, so this is a small, local problem at the size being built — but
it is worth solving properly because gen 3 is made of it.

**Hinge the bay walls, strip the rest.** A wall need not live on the collar; it can
hang off the heads net as a fold-down flap along its own rim edge, arriving already
attached. Run each bay's walls as a *contiguous chain* hinged at one end — the chain is
itself a straight strip, so it costs nothing to draw, and it folds into the bay from a
piece that is still open and flat.

The limit is angular and known in advance: at a boundary vertex of developed interior
angle 288°, only 72° of free plane remains, so **two flaps cannot both hang at a reflex
corner** — hence a chain hinged at one end, not a flap per edge. The chain still has to
be overlap-tested against the rest of the net, with machinery `unfold.ts` already has.

So the wall policy is a per-wall choice of three homes — *collar strip*, *hinged to
heads*, *hinged to tails* — hinging every wall a human cannot otherwise reach and
leaving the rest on one strip. That is the one real search in this project, and at
gen 2 it can be skipped entirely for the pentagons.

### Supports

Two paper surfaces `s` apart, joined only at the rim, will not hold their separation
across a long span. At gen 2 the spans are short and the rim may well be enough —
**build one before drawing any support**. If they are needed:

- Any set of walls standing on a **connected path of tiling edges** unrolls to a
  straight strip, exactly like the collar. Interior bulkheads are as free to draw as
  the rim is.
- A bulkhead cannot generally be hinged along its top edge, because that edge is a
  bent path in the net and a strip hinged along a bent path is not one piece.
- **But a single wall can hang off a cut.** The net's cuts open into the angular-defect
  wedges — real empty plane in the middle of the sheet. A support panel hinged along a
  cut edge folds down to exactly where the surface is weakest, arrives attached, and
  needs only a bottom tab. *This is the idea to try first.*

---

## Part 6 — What changes in the workbench

The workbench is the master document today: patch, method, one net, then split. The
slab is a second kind of document over the same patch, and most of the pipeline is
reused untouched.

**New — `src/slab.ts`.** Takes the current patch plus `hexLayer()` and emits the slab
boundary as roles rather than an anonymous face list: `top[]`, `floor[]`, `wall[]` in
rim order, the rim ring as an ordered cycle of boundary edges with their numbers, and
each wall's two dihedrals. Pure geometry, no layout. Everything in Part 2 is checkable
here.

**New — the collar layout.** A few dozen lines: walk the ring, advance `2/√5`, step
`±1/√5`, emit a strip.

**Reused unchanged.** `cuttree.ts` for the net. `paginate.ts` for splitting it —
including tab shapes, letters, the locator mini and the Map, all of which apply to the
collar strip as-is once it is a `Placed` map. `sheet.ts` for the SVG at true size.

**Extended.**

- **Mirrored rendering, as a first-class output rather than a checkbox.** Sheets'
  *Back side* already turns over both the height and the fold halves; the slab needs it
  to produce a *second sheet* alongside the first, with the Kowalewski five re-derived
  rather than re-labeled.
- `unfold.ts` gains flap placement: hang a chain of faces off a named edge of an
  existing piece and overlap-test it. Bay chains and cut-hung supports are one
  operation.
- `paginate.ts` gains **slits** as a drawn primitive and **rim numbers** as a label
  kind.
- One shared rim numbering, computed in `slab.ts`, printed on all three documents.

**UI.** A **Slab** mode on `unfold.html` beside the method selector, and when it is on:
a wall-policy control (*all on the strip* / *hinge the bays* / *hinge what fits*), a
closure control (*outside tape* / *glue ledge* / *tab and slit*), and a support count.
Print-all produces heads, tails, collar, supports and the Map, in build order.

**Verification — `tools/slab.mjs`,** in the style of `tools/hexlayer.mjs`: one wall per
boundary edge; the rim is a single cycle; `2V − (2E + B) + (2F + B) = 2`; every face
congruent to the golden rhombus to 1e-9; the fold set is exactly {36°, 72°, 108°}; the
collar strip has zero overlaps and its ends meet; the tails net is congruent to the
heads net by *reflection*, not translation. All six seeds, generations 1 through 3.

---

## Part 7 — Paper

At the standard 1 in side the existing pagination puts roughly 28 rhombi on a sheet.
For the gen-2 set of six — 286 faces in total:

| model | heads + tails | collar | sheets |
|---|---|---|---|
| Pe5 | 50 | 20 | ~3 |
| Pe3 | 46 | 18 | ~3 |
| Pe1 | 42 | 16 | ~2 |
| St5 | 30 | 20 | ~2 |
| St3 | 18 | 14 | ~2 |
| St1 | 6 | 6 | 1 |
| | | | **~13 sheets for all six** |

Add the three gen-1 pentagons for two more. That is a weekend, not a campaign — which
is the point of downsizing. The gen-3 set, for contrast, is roughly 70 sheets.

**Stay at 1 in for gen 2.** The models are small enough that shrinking buys little, and
`tools.html` puts the floor at about 12 mm side, below which a 72° crease has nothing
to grip. `St1` gen 2 is three cells; at 1 in it is barely 2½ inches across.

---

## The first build — `Pe1` generation 1

`node tools/pe1.mjs > out/pe1-gen1.svg`. Three cells, six walls, twelve faces, on one
Letter sheet at the standard 25.4 mm side. Nothing in it is laid out by hand: the three
documents come off the same general unfolder `nets.html` uses on the polyhedra, and
mountain and valley come from the sign of the dihedral against the outward normal.

| piece | faces | pieces | folds | size |
|---|---|---|---|---|
| heads | 3 | 1, no overlaps | 2 | 62.2 × 45.4 mm |
| tails | 3 | derived from heads by reflection | 2 | 62.2 × 45.4 mm |
| collar | 6 | 1, no overlaps | 5 | **136.3 × 36.8 mm** |

**The collar came out at exactly its closed form.** `B · 2/√5 · s` by `(1 + 1/√5) · s`
is 136.3107 × 36.7592 mm, and the strip measures 136.3107 × 36.7592. Its five creases
are parallel to 0.00e+0° — the ribbon theorem, arrived at by a general unfolder that
knows nothing about it.

**Tails must be derived, not unfolded.** Unfolding the floor faces separately is the
obvious thing and it is wrong: the two surfaces are isometric so both unfoldings are
valid, but the search picks its own cut tree for each and you end up cutting two
different shapes for one model. The floor is the roof translated down by exactly one
(measured: worst error 0.00e+0), so the same cut serves, mirrored — and only the
mountains and valleys have to be worked out again. They come out **exactly reversed**:
every mountain on heads is a valley on tails, which is the "hills become dales" of the
heads-and-tails argument turning up as a fold direction.

Six checks, all passing: developed edges 25.4 mm to 1.4e-14, one piece each with no
overlaps, the collar's creases parallel, the floor a pure translate, the folds reversed
between the two faces, and the strip at its closed form.

**And the rim needs no marking, as Jake said.** The collar's zigzag fits the heads rim
one way round and one way up; the shape is its own key.

## Task 2 — the sheet machinery stops assuming rhombi — **done**

It turned out to be smaller than claimed, and the claim was the problem. `sheet.ts` and
`paginate.ts` say "tiling vertex id" throughout, which reads like a requirement.
**Nothing downstream ever asks what an id means** — not the crease lookup, not the
shared-edge search, not the tab fitting. All they need is that two faces meeting at a
corner name that corner with the same number, and a height per corner. So there was no
refactor to do: there was a promise to write down, and an adapter.

`slabDocument()` in `slab.ts` numbers the slab's corners by position and reports each
one's height as `z·√5` — the roof's index scale continued downward, so a floor corner
under an index-3 roof corner comes out at `3 − √5` and the ramp copes on its own.
Mountain comes from the sign of the dihedral against the outward normal, since
`foldAngle` is an arccos and cannot tell a reflex dihedral from its supplement.

`tools/slabsheet.mjs` runs slabs through `paginateBest` and `renderPage` — the real
path, with joins, tabs and the shared page orientation — and checks every face reaches
a sheet:

| patch | how | pieces | sheets | taped joins |
|---|---|---|---|---|
| Pe1 gen 1 | **whole** | **1** | **1** | **0** |
| St1 gen 2 | whole | 1 | 1 | 0 |
| Pe1 gen 2 | whole | 1 | 4 | 3 |
| Pe1 gen 2 | documents | 3 | 4 | 1 |
| Pe3 gen 2 | documents | 3 | 4 | 1 |
| St5 gen 2 | documents | 3 | 4 | 1 |

**Which settles the policy empirically.** At generation 1 the whole slab unfolds to one
piece on one sheet with nothing to tape — three documents there was three pieces for no
reason. At generation 2 the two cost the same four sheets, but the documents want one
taped join where the whole slab wants three, because heads, tails and the collar are
already the seams a builder would choose. So: **whole for the small ones, three
documents from generation 2 up**, and it is a setting rather than a rule.

Left for the Workbench: the locator mini has no `tilingPoly` for a slab. Top and floor
faces map to their rhombus, but a wall is vertical and projects to a line, so the mini
needs to know to draw the rim rather than the wall.

## Task 1 — branch cuts on a closed surface — **done**

The argument carries over exactly. On a disc the whole boundary contracts to one node
and a spanning tree of what is left runs from each interior vertex out to the edge. On
a **closed** surface there is no boundary to contract, and Euler gives
`E = (F − 1) + (V − 1)` — hinges still `F − 1`, but the cut set is a spanning tree of
the *whole* vertex graph, `V − 1` edges. `buildCutGraph` now takes the surface it is
routing and switches the contraction off when there is no boundary; `boundaryDistance`
becomes distance from an arbitrary root, which is all the heuristic ever wanted.

**Branch cuts unfold every slab to one piece with no overlaps**, against the simple
BFS unfolder that shatters them:

| patch | faces | BFS pieces / overlaps | branch cuts | ms |
|---|---|---|---|---|
| Pe1 gen 1 | 12 | 1 / 0 | **1 / 0** | 2 |
| Pe5 gen 2 | 70 | 2 / 28 | **1 / 0** | 129 |
| St5 gen 2 | 50 | 1 / 26 | **1 / 0** | 6 |
| Pe1 gen 3 | 332 | 7 / 162 | **1 / 0** | 1239 |

### The bug this turned up

`faceLinks(faces)` took a face list and then quietly read `edgeMap` — the tiling's own
edge registry — for the adjacency. It therefore worked only for the roof, and handed
back an **empty graph** for anything else, since the ids in `edgeMap` are rhomb ids. A
slab given to it came back with every face isolated, which develops into one piece per
face: 12 pieces and 66 overlaps for a twelve-face solid, and it looks like an unfolding
that merely failed rather than a function reading the wrong data.

It now derives adjacency from the faces, which is what its name always said. Checked
bit-for-bit identical against the old implementation on five roof patches up to 2,440
faces, so the roof is untouched: still one piece with zero overlaps through generation
3, and the gen-4 overlap count moves only with the time budget.

### Which changes the piece policy

With branch cuts the whole slab now beats the three documents at generation 2 as well:

| patch | whole | three documents |
|---|---|---|
| Pe1 gen 2 | **1 piece, 3 sheets, 2 joins** | 3 pieces, 4 sheets, 1 join |
| Pe3 gen 2 | **1 piece, 3 sheets, 2 joins** | 3 pieces, 4 sheets, 1 join |
| St5 gen 2 | **1 piece, 2 sheets, 1 join** | 3 pieces, 4 sheets, 1 join |

Fewer sheets in every case and never more than one extra taped join. So the earlier
recommendation — three documents from generation 2 up — no longer has data behind it,
and **whole is the default**. Heads, tails and collar stay available, because the
seams a builder would choose himself are still worth having on a large model even when
they cost a sheet; but that is now a preference rather than a measurement.

## Task 3 — the Slab switch on the Workbench

`unfold.html` gains a **solid** checkbox on the drawing line. It does not change the
patch — the same rhombi are still the roof of it — it changes what gets unfolded: the
surface, or the solid underneath. With it on, `runTraceBody` builds the slab, hands
`cutTreeUnfold` the closed surface, and everything downstream runs unaltered: the same
net canvas, the same layers, the same Sheets view, the same print buttons.

Three places had to be told where to look, because a wall is not a rhombus and has no
tiling identity:

- **the locator mini** draws only the roof faces of the slab. A floor rhombus lies
  exactly under its roof one and would draw twice; a wall is vertical and projects to
  a line. Drawing the roof alone gives the mini the patch, which is the picture that
  can be recognized — and it answers the loose end left by task 2.
- **the height fill** takes the slab's own corner heights, which run below the roof's.
- **the partition on the tiling canvas** needs to know which sheet a *rhombus* went to,
  and only its roof face answers that. Built once when the pagination is indexed rather
  than searched per rhombus per redraw.

**Editing is off while the solid is unfolded.** Nothing on the tiling canvas addresses
a slab face, so placing, removing and hovering would all be addressing the wrong thing.
`findRhombAt` and `netRhombAt` return nothing in slab mode, which turns all three off
at once rather than guarding a dozen handlers.

Measured through the same path the page uses:

| patch | faces | pieces | overlaps | layers | ms |
|---|---|---|---|---|---|
| Pe1 gen 1 | 12 | 1 | 0 | 1 | 2 |
| Pe1 gen 2 | 58 | 1 | 0 | 1 | 17 |
| St5 gen 2 | 50 | 1 | 0 | 1 | 11 |
| Pe3 gen 3 | 336 | 1 | 0 | 1 | 2204 |

**Not verified in a browser.** The data path is checked end to end in node and every
tool passes, but whether the checkbox appears where it should and the canvases redraw
correctly is exactly the kind of thing that has only ever been caught by looking.

## Task 4 — the overlay, and the creases the sheets were not showing

**A bug first.** In solid mode the sheets drew every edge as a solid black cut and no
mountains or valleys at all. The sheets asked `analysis.creases` — the *roof's* — whose
keys are pairs of tiling vertices, so no slab edge ever matched one and everything fell
through to "cut". A page of solid black outlines is what a net looks like when its
creases are being looked up in the wrong surface. All four readers now go through
`activeCreases()`, which returns the creases of whatever is being unfolded.

A slab still shows more black than a patch does, and that part is real: its cut set is
`V − 1` of `E = (F−1) + (V−1)` edges, so more than half the edges of a closed surface
are cuts by construction.

**Severed hinges now fold.** Where pagination cuts a hinge to fit the page, the edge
was drawn plain black. But cutting it is a papering decision — the model does not know
the net ran out of page — so once the two halves are taped the edge folds through the
angle it always did. It keeps its heavier stroke, so it still reads as a join, and
takes the fold's own color and dash. **This applies to ordinary roof sheets too**, and
it is the one crease hardest to judge by eye, being made across a join.

**The tiling canvas shows the pair hinged open.** In solid mode the patch is drawn as
before and the tails copy — the same surface seen from underneath — is reflected about
a line just below it. The collar has no plan view, standing vertically, so it shows as
the **rim**: the boundary edges highlighted, on both surfaces, since every wall meets
both. The tails pass is deliberately plainer than the patch above it: it is a preview
of what is about to be cut, not a second working canvas.

Two arithmetic traps, both caught before they shipped. The reflection has to be scoped
to the tails pass alone or the patch above it flips too. And the view has to reach the
mirror of the *highest* point, `axis − maxY`; subtracting the patch height instead
leaves the axis's own offset in and crops the copy by exactly `minY`.

**The mini reflects too**, and carries **only this sheet's walls, in this sheet's
color**. Showing every wall colored by whichever sheet it went to read as though the
collar were partly here and partly elsewhere; what it meant was "not on this page at
all", and a mini says what you are about to hold. Checked on `Pe3` gen 2: 4 + 8 + 6 =
18 walls across three sheets, the whole rim partitioned with nothing doubled.

An earlier draft carried the rim in each edge's sheet color — so a
sheet's mini says not only which faces it holds but which parts of the collar go with
them. The mini draws tiling `y` downward where the canvas draws it upward, so its axis
sits above the patch rather than below, which puts the copy in the same place on the
page as on screen.

## A cut is not a free edge

Jake's walkthrough turned up the general form of the join fix, and it is a better rule
than the one the sheets had been drawing for as long as they have existed.

**An interior edge the unfolding cut still folds in the finished model.** You cut it,
tape it to its partner, and it then bends through the angle it always had. Drawing it
plain black threw that away. So now:

> **unbroken means cut, dashed means fold, and the color says which way it goes either
> way.** Only an edge with no crease at all — a genuine free boundary — is black.

On a slab this is not a nicety. A closed surface has no free edges at all, so *every*
cut is one of these and the whole sheet came out in black outline. Measured on `Pe3`
generation 2 solid: 45 of 45 cuts now carry their fold direction, and the only black
line left on the page is the legend's own swatch.

And it earns something beyond legibility, which was Jake's point: **knowing which way an
edge folds lets a builder leave a tab instead of taping**, on the correct side.

The same rule now applies on the net canvas and to severed hinges across a page join.

## Solid belongs on the patch line

It is not a way of drawing the patch; it is a choice of what is being unfolded. Hung on
the drawing line it only re-ran the search, so the view stayed fitted to the patch alone
and the tails copy fell off the bottom of the canvas — while changing seed or generation
*did* draw it, because those go through `regenerate()` and its `fitView()`. It now sits
beside Seed and Gen and takes the same path they do.

The tails copy also drew from its own simplified painting code, and came out flat and
faded where the patch above it was shaded and colored, and did not follow the replay at
all. Both now call one `rhombFill`, and the tails pass carries the same placed-and-
current wash — a copy that does not look like what it copies is worse than no copy.

## The tails copy looked symmetric because it was — and that was the bug

Jake, walking the gen-2 patches: *"the tiling canvas mirror images are always
symmetric. I'm skeptical. The bottom half is a tail configuration so mountains and
valleys would at least be reversed."*

Both halves of that are right, and they fit together. Measured on all six seeds at
generations 2 and 3:

> **The horizontal mirror of a patch is congruent to the patch, heights and all** — Pe5
> and St5 after a 36° turn, the other four after 180°. Not one is congruent to its
> mirror with the heights *reversed*.

So a reflected copy drawn with the roof's own heights is not merely similar to the
patch, it is **the same picture**, and no amount of staring would have found anything
in it. The one thing that distinguishes the lower surface is exactly the thing that had
been left out.

The floor is the roof translated down, so its heights are the same numbers — but you
are looking at the other side of it, and from there a hill is a trough. The tails copy
now reverses them, the same `dales` reversal the sheets use, and the two halves are
genuinely different pictures. It is the plan-view form of the fact `tools/pe1.mjs`
already asserts: **every mountain on heads is a valley on tails.**

Still open, and the same question one level along: a **floor face on a printed sheet**
is shaded by its own corner heights, which are the roof's minus √5 — the same pattern,
not the reversed one. Its ink faces downward in the finished model, so by the same
argument it should shade as seen from below. A corner shared by a floor face and a wall
has one id and one height, so this cannot simply be negated per corner; it needs
deciding rather than patching.

## The collar, drawn the same way in all three places

Three pictures show the patch — the **tiling canvas**, the sheet **mini**, and the
cover-sheet **map** — and the collar had a different answer in each, none of them good.
Jake's rule replaces all three.

> The collar is a ring around each outline, **half a side deep**. The inner base is the
> rim edge. The legs bisect the angle between consecutive inner bases. **The depth is a
> distance**, so where the rim turns outward the outer boundary is an **arc** at that
> radius. The outer base is not drawn unless it is a cut. The fill follows the rules of
> the rhombus the wall hangs from.

**Half a side, because half of each wall is drawn here** and the other half on the
opposite surface's ring. That is what the open outer base means: the rhombus is not
finished, it continues over the fold. The two halves together are the wall.

**The depth is a distance, and that is what decides the corners.** Where the rim turns
outward there is no edge to offset, only the vertex — and the points half a side from a
*point* lie on an arc. Mitring instead, which is what this did first, pushes the corner
out to `h/sin(θ/2)`: at a 72° spike that is 1.7 times the depth, and those points are
simply further from the patch than the band is meant to reach. Where the rim turns
inward there is no arc; the two offset lines cross, and the crossing is the corner. It
lies on the bisector too, so the legs are bisectors either way and consecutive cells
still share them exactly.

Measured on four patches, `Pe1` gen 1 through `Pe1` gen 3:

| | |
|---|---|
| depth against half a side | exact |
| every outer point's distance from the outline | off by ≤ **8e-15** |
| consecutive cells' shared legs | coincide to ≤ **4e-15** |
| heads-to-tails closest approach against one side | exact |

`collarBand()` in `slab.ts` is the one implementation; the canvas, the mini and the map
all draw its output.

Four things fell out of doing it:

- **The map had no tails copy at all** — it was showing the upper surface of a solid,
  which is half a model.
- **The band stands outside the outline, and no one's bounds knew.** All three scaled to
  fit the *faces*, so the drawing ran off by exactly the band's depth.
- **The two rings touch** at the reflection point. Held a side apart they cost scale on
  every one of the three pictures, and with no outer boundary drawn on either, touching
  is what makes a wall's two halves read as the one rhombus they are — which answers
  "treat the rhombus as one where reasonable" without a special case for it.
- **The outer boundary is never drawn.** It is the middle of a rhombus, not the edge of
  anything.
- **The mini and the map draw tiling y downward where the canvas draws it upward**, so
  their reflection axis has to sit *above* the patch for the copy to land below on the
  page. Getting that backwards put heads under tails on the map.

And one that had been chopping the picture all along: **`fitView` runs from
`regenerate`, long before the unfolding does**, so the band did not exist yet when the
view was measured. The canvas was being fitted to the faces alone and cutting the collar
off the top and bottom. The band is built in `generate()` now, where the patch is.

## The tiling canvas grows instead of the patch shrinking

The canvas was square, so a slab's two surfaces had to shrink to fit the taller
dimension: the patch came out at less than half the size it does without the slab, and
the canvas's whole width went unused. **The width holds the patch and the height gives
way** — the canvas grows downward, as far as the net canvas beside it, past which the
two stop lining up and the drawing goes back to scaling down.

| patch | with collar and tails | square canvas | grown canvas |
|---|---|---|---|
| Pe3 gen 2 | 64 × 110 | ×4.10 | **×7.06** |
| Pe5 gen 3 | 136 × 259 | ×1.74 | **×3.05** |
| St5 gen 2 | 53 × 102 | ×4.40 | **×7.73** |

Between 72% and 76% bigger, and the width is what binds at a slab's aspect of about
1.7 against the net canvas's 1.72.

Splitting `viewBounds()` out of `fitView()` is what makes it possible: the canvas has to
be sized from what it will hold, and until now only the fit knew that.

**And a patch change clears the split.** Changing Seed or Gen left the old pagination in
place — a split of a net that no longer exists, whose face ids mean nothing against the
new one — so the sheet list, the minis and the partition drawn back onto the tiling were
all still answering for the previous patch. Cleared in `regenerate()`, since every
control on the patch line comes through it and none of them should have to remember.

## The collar as a face of the model, and one orientation for every picture

**The tiling canvas was drawing y upward.** Nothing else was: the net canvas, the
printed net, the locator mini and the map all draw it downward, so the tiling canvas
had been showing the patch mirrored against every other picture of it since the first
day. It is invisible on a patch with a mirror axis — which every patch here has — which
is how it lasted this long. The canvas draws y downward now, and with all five agreeing
there is one reflection axis rather than one per convention.

**The lower half was a reflection because it was drawn as one.** It took the roof's
sheet colors and the roof's place in the replay, mirrored. But a rhomb's floor face is
a face in its own right: it goes to its own sheet, which can differ from the roof's
above it, and it is placed at its own moment. Each copy is drawn from its own face now,
which is why the mini and the map already looked more accurate — they had been filled
from the sheet's floor faces since the day the mini learned to reflect.

**And the collar is a face of the model like any other.** It was colored from the
rhombus above it and sat outside the animation entirely, appearing whole from the first
frame. A wall goes to its own sheet and is placed at its own moment, and both now show.

**Its legs carry their real state.** A leg is the vertical edge two neighboring walls
share, and the net either kept it as a fold or cut it — so it is drawn like every other
edge: dashed for a fold, unbroken for a cut, colored by which way it goes. On `Pe3`
gen 2 that is all 72 legs across the two copies, none of them a plain line any more.
Found by intersecting the two walls' corners rather than by working out which of a
wall's four sides is vertical: the shared edge is the thing being asked about.

## Open, and worth settling before building

1. **Settled: they interlock, and they need turning over to do it.** Every one of the
   six drops into a composite arrangement as a rigid piece — same rhombi, same heights,
   nothing distorted. `tools/probes/compose.mjs` searches for a turn about the vertical,
   a translation and a whole-number height shift that lands a tile inside `Sun`, `Star`
   or `Deca`, and finds:

   | host | Pe5 | Pe3 | Pe1 | St5 | St3 | St1 | covered |
   |---|---|---|---|---|---|---|---|
   | Sun gen 3 | 1 | 5 | 10 | 5 | 25 | 35 | 2440 / 2440 |
   | Star gen 3 | — | 5 | 5 | 6 | 30 | 50 | 2075 / 2075 |
   | Deca gen 3 | — | 1 | 2 | — | 3 | 15 | 610 / 610 |

   Two exact regularities run through every placement found, with no exceptions:

   - **Even tenths sit upright; odd tenths are turned over.** All of them. The five
     generators sit 72° apart while the planar edge directions sit 36° apart, so a
     half-step turn maps each direction to its own negative and inverts the lift.
     (This is also the answer to why the first version of the probe found no `Pe3`
     anywhere in a `Sun`: it turned patches without inverting their heights.)
   - **Nothing is ever raised.** An upright placement takes a height shift of 0 and a
     turned-over one takes 5, which is exactly the reflection sending 1↔4 and 2↔3. Every
     tile occupies the same four levels, so every slab sits at the same z.

   So the set is a kit, it is six pieces rather than twelve, and **turning a tile over
   is not an optimization — it is required**, since the ring of a Sun is five `Pe3`
   upside down.

2. **Double walls where models meet.** If they interlock, two abutting models put two
   thicknesses of paper between them. Accept it, or key them with alternating tab and
   slot on the collar.
3. **Settled: the rim is always one height step.** `tools/slab.mjs` asserts it on all
   six seeds at generations 1, 2 and 3 — every rim edge climbs or falls by exactly one.
   The collar band height `(1 + 1/√5) s = 1.4472 s` is a constant of the construction.
4. **Are supports needed at all at gen 2?** Only building one answers it.
5. **Settled: the gen-2 star family is one color under rhomb groups.** `St5`, `St3` and
   `St1` at generation 2 are *entirely* diamond group — 15, 9 and 3 rhombi, all `Pe1`.
   The scheme says nothing on exactly the three models it might have been most wanted
   on, and only comes alive a generation later (`St1` gen 3 is 36 diamond, 5 star, 4
   boat). Nothing to fix — but for the star family at gen 2, color by Kowalewski five
   or by height instead.

---

## Tasks, in order

**A. Rhomb groups** — **done**
1. ~~One shared scheme list across the five pages that offer one.~~
2. ~~`cluster` renamed to `group` throughout; the palettes renamed with it.~~
3. ~~Page checks and the tool suite.~~

**B. The geometry** — **done**
4. ~~`src/slab.ts` — roles, the rim as an ordered ring, creases with measured folds.~~
5. ~~`tools/slab.mjs` — eight checks, all six seeds, generations 1–3. It caught the
   fourth fold angle the plan had claimed did not exist.~~
6. ~~`tools/probes/compose.mjs` — the set interlocks, and needs turning over to do it.~~
7. Still open: a 36° dihedral gauge for `tools.html`, now that the model needs one.

**C. Build the smallest thing that exists** — **the sheet is drawn**
7. ~~`Pe1` at generation 1 — `tools/pe1.mjs`, one Letter sheet at a 25.4 mm side.~~
8. Cut it and fold it. Everything below waits on what that build says.

**D. The collar and the sheets**
8. Strip layout, paginated with the existing join machinery.
9. Mirrored tails rendering as a second sheet.
10. Rim numbering on all three documents.

**E. Assembly refinements** *(only what the first build proves necessary)*
11. Slits and tabs in `paginate.ts`; the closure control.
12. Flap placement in `unfold.ts`; bay chains, for the gen-2 star family.
13. Cut-hung support panels.

**F. The set, and the page**
14. All six at generation 2.
15. A chapter-5 page, or an extension of `hexroof.html`, carrying Part 2's mathematics
    and the print buttons.
