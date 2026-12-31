// The patch, from the pentagrid instead of from a deflation.
//
// EXCEPTIONAL.md §7.1. The Exceptional page is about one point — the five-fold
// singularity — and it used to hunt for it inside a Queen patch grown by recursive
// deflation. That is why its angles were hard to predict: the decagon sat somewhere
// inside the patch at some orientation, and both had to be measured off the drawing.
//
// De Bruijn's construction puts it at the origin instead, and names it. pentagrid's own
// catalog carries both states this page is about:
//
//     decagon   γ = [0,0,0,0,0]          every phase integral, the unique 5-fold
//     deca      γ = [0,1,-1,-1,1]/1000   what γ = 0 resolves into under a
//                                        mirror-symmetric nudge — Jake's "jiggle"
//
// So unresolved and resolved become two numbers from one generator.
//
// **THE ANGLES ARE NOW ARGUMENTS.** A gridline of family j is the locus `x·vⱼ = const`,
// so it runs perpendicular to `vⱼ`, and the ribbon — the spoke — runs with it. With
// generators at 0° + 72k the five spokes are at 18° + 36k. Nothing is fitted.
//
// **ONE CONVERSION, APPLIED ONCE.** pentagrid's planar edge is 1 and its lift adds
// `RISE = 0.5` per step, so a lifted edge is `√5/2`; this project's `E5` is a unit
// lifted edge, planar part `2/√5` and rise `1/√5`. Everything below is scaled by
// `2/√5` on the way out, so every consumer downstream — `goldenview`, the zonohedra,
// the readings — sees the conventions it already has. pentagrid-lib.md §2.

import { gapsOf } from "./gems.js";
import type { Gem } from "./gems.js";
import { nthsRise } from "./zonohedra.js";
import { makeDirections, collectRhombs, vertexIndex } from "../vendor/pentagrid/lib/grow.js";
import type { RoofData, RoofFaceInfo } from "./roofgeom.js";
import type { V3 } from "./solids.js";

/** pentagrid's lifted edge against this project's: `√5/2` to 1. */
const TO_UNIT_EDGE = 2 / Math.sqrt(5);
/** pentagrid lifts by this per step; scaled, it is this project's `1/√5`. */
const RISE = 0.5;

/**
 * A roof, plus the one thing de Bruijn has that a deflation does not hand over the
 * same way: the **K-tuple of every vertex**.
 *
 * `geometry.ts` calls it `lift.n[vid]` and the page uses it to recognize figures — a
 * zonohedron's corners are exactly the vertices whose K-tuples differ from a base by 0
 * or 1 in each place. It is the K-tuple the grid was built from, so here it is free
 * rather than integrated along edges.
 */
export interface PentaRoof extends RoofData {
    /** With `openSingular`, the solid that stands in each hole. Empty otherwise. */
    gems: Gem[];
    /** K-tuple per vertex id, parallel to `P` */
    n: (number[] | null)[];
    /**
     * Points of the grid where three or more lines meet, inside this patch. Zero for a regular γ. With `openSingular` each one is a hole; without it
     * the rhombi there are whatever rounding made of them.
     */
    singular: number;
    /**
     * Where each rhomb grows from, parallel to `faces`: its crossing, at the scale and
     * place where the grid lies over the tiling, in the frame `point` uses.
     *
     * The scale is pentagrid's registration gain, n/2. The shift is `Σ γⱼvⱼ`, since a
     * vertex is `Σ Kⱼvⱼ` and `Kⱼ` is `x·vⱼ + γⱼ` rounded up. (The rounding adds a half on
     * average, which only shows when the directions do not add to zero.) pentagrid leaves it out, and
     * its tiling slides that far as it grows.
     */
    from: [number, number][];
    /** how many families of gridlines: five, or whatever number of offsets was given */
    families: number;
    /** how far one step of the index climbs, in edges of the finished rhomb */
    step: number;
    /**
     * Which rhomb each face is, parallel to `faces`: how many family steps apart its two
     * gridlines are, 1 to (families − 1) / 2. At five, 1 is thick and 2 is thin.
     */
    shape: number[];
}

export interface PentaPatchOptions {
    /** the five phases. All zero is the singularity; a nudge is a jiggle. */
    gamma?: readonly number[];
    /**
     * How much of the cartwheel: keep a crossing only when **both** its line numbers
     * satisfy `|n| ≤ window`. Jake's control — "compute gridlines where all |k|'s less
     * than x" — and a better one than a generation here, since the singularity is at
     * the origin and the interest falls off with radius.
     *
     * Defaults to 8, unless `radius` is given.
     */
    window?: number;
    /**
     * The other way to say how much: a radius in **rhomb edges of the flat tiling**,
     * trimmed to pentagrid's own decagon — five normals, the tile's center inside all
     * ten sides — so the number means what the reticulum's `r` box means.
     */
    radius?: number;
    /** drop every rhomb sitting on a concurrence, so a singular γ leaves honest holes */
    openSingular?: boolean;
    /** turn the surface over, as `buildRoof` does */
    flip?: boolean;
    /** vertical scale, as `buildRoof`'s `vscale` */
    vscale?: number;
    /**
     * How far each generator climbs, against a flat length of 1. Half makes every rhomb of
     * a pentagrid golden, and is the default there. For seven it is `nthsRise`.
     */
    rise?: number;
    /**
     * A climb of its own for each generator, in place of one `rise` for all. A level roof
     * on four families needs it: see `LEVEL4`.
     */
    climbs?: readonly number[];
}

/**
 * Climbs that keep a four-family roof level.
 *
 * A roof is level when `Σ hⱼvⱼ = 0`. With an odd number of families the directions add to
 * zero and equal climbs will do. The four directions do not, being spread over half a turn,
 * so equal climbs lean. These are one coordinate of the tiling's own star map, turned by π/8 so
 * that two families climb ±0.462 and two ±0.191.
 */
export const LEVEL4: readonly number[] = [0, 1, 2, 3].map((j) => Math.cos((3 * Math.PI * j) / 4 + Math.PI / 8) / 2);

/**
 * Two earlier tries at a heptagrid's rise, kept to compare: `nthsRise` is the one to use.
 * These are where its rhombs come closest to being one shape.
 *
 * Generators `(vⱼ, h)` c steps apart have dot product `cos(2πc/n) + h²`, and two shapes are
 * one rhomb when theirs are equal and opposite. At five that is a single pair, met at
 * h = 1/2. At seven there are three shapes and each of these unites two of them:
 * `low` the first and third, `high` the second and third. No height unites all three.
 */
export const RISES: { readonly low: number; readonly high: number } = (() => {
    const c = [1, 2, 3].map((k) => Math.cos((2 * Math.PI * k) / 7));
    return { low: Math.sqrt(-(c[0] + c[2]) / 2), high: Math.sqrt(-(c[1] + c[2]) / 2) };
})();

/** γ for the two presets this page cares about, from pentagrid's `geometry/hunt.ts`. */
export const GAMMA_SINGULAR: readonly number[] = [0, 0, 0, 0, 0];
export const GAMMA_JIGGLE: readonly number[] = [0, 0.001, -0.001, -0.001, 0.001];

/**
 * Σγ as the whole number it has to be, or null when it is not one.
 *
 * Penrose tilings are the integer sums, and their index runs 1 to 4. Off them it runs
 * 1 to 5: a rhomb can stand at 2-3-4 with no extreme corner, so there are no rhomb
 * groups. Half-integer sums are the class Jake calls anti-Penrose.
 */
export function penroseSum(gamma: readonly number[]): number | null {
    const s = gamma.reduce((a, b) => a + b, 0);
    const n = Math.round(s);
    return Math.abs(s - n) < 1e-9 ? n : null;
}

/** Star, boat or diamond, from the thick and thin rhombi round an index extreme. */
const GROUP_OF: Record<string, string> = { "5,0": "Pe5", "3,1": "Pe3", "1,2": "Pe1" };

const KEY = 1e6;
/** two crossings closer than this are one point */
const SAME = 1e-7;
const vkey = (x: number, y: number) => `${Math.round(x * KEY)},${Math.round(y * KEY)}`;

/**
 * A patch of the pentagrid, shaped as `RoofData` so every existing layer takes it.
 *
 * Returning the roof's own interface rather than a new one is the point: the page's
 * decagon-finding, skewb-finding, readings and drawing all go through `d.faces` and
 * `d.point`, and none of them has to know where the rhombi came from.
 *
 * Any Σγ will do, and any number of offsets: four, where the index has no bounds; five for the pentagrid, seven for the
 * heptagrid, where the index runs to 6 or 7 and nothing is star, boat or diamond. Null for
 * an empty patch.
 */
export function pentaPatch(o: PentaPatchOptions = {}): PentaRoof | null {
    const gamma = o.gamma ?? GAMMA_SINGULAR;
    const N = gamma.length;
    const sum = penroseSum(gamma), penrose = N === 5 ? sum : null;
    const rise = o.rise ?? (N === 7 ? nthsRise(7) : RISE);
    // edges come out 1 long once lifted
    const climbs = o.climbs;
    const unit = climbs ? 1 / Math.sqrt(climbs.reduce((s, h) => s + (1 + h * h) / N, 0)) : N === 5 && rise === RISE ? TO_UNIT_EDGE : 1 / Math.hypot(1, rise);
    /** the sides of pentagrid's patch, a 2n-gon, as n normals */
    const TRIM = gamma.map((_, k) => [Math.cos((k * Math.PI) / N), Math.sin((k * Math.PI) / N)]);
    /** ΣK runs strictly between Σγ and Σγ + n, so this puts the lowest index at 1 */
    const shift = sum ?? Math.floor(gamma.reduce((a, b) => a + b, 0));
    const top = sum === null ? N : N - 1;
    const win = o.window ?? (o.radius === undefined ? 8 : Infinity);
    const flip = o.flip ?? false;
    const vscale = o.vscale ?? 1;

    // The fan at 0° + 72k, matching this project's `E5`, so axis numbering and the
    // five-coloring line up with every other page. `verticalSymmetry` would put the
    // generators at 18° instead — a different object at an angle this page also uses
    // for its spokes, and exactly the confusion pentagrid-lib.md §2 records.
    const dirs = makeDirections(false, N);
    const pg = { n: N, directions: dirs, gamma: [...gamma] };

    // A line of family j sits at `x·vⱼ = n − γⱼ`, so lines out to |n| ≤ win reach about
    // `win` from the origin; ask for a little more and then filter exactly. A radius
    // likewise: the margin is more than a rhomb group, so a group cut by the trim is
    // still counted whole when it is named below.
    const r = Math.min(win + 2, (o.radius ?? Infinity) + 4);
    const all = collectRhombs(pg, { xMin: -r, xMax: r, yMin: -r, yMax: r }, {});
    const win_ok = all.filter((t) => Math.abs(t.nj) <= win && Math.abs(t.nk) <= win);

    // **The pole is not part of the tiling.** At γ = 0 the five lines meet at one
    // point, so all ten crossings there are the same crossing and the dual hands back
    // a *fan* of ten rhombi sharing a corner at `ΣK = 0`. That corner is the
    // singularity's lower pole, and a Penrose vertex index runs 1…4 — "no path through
    // an extreme", §4. So the fan is the construction's degenerate answer at the
    // singular point, not a legal reading of it, and the ten are dropped: what is left
    // is a legal tiling with a decagonal hole where the superposition belongs. The page
    // fills that hole with F₂₀ itself, which is the whole claim — a singularity is a
    // solid, and the solid is what stands where no tiling is determined.
    //
    // **Less Σγ, which is the index's zero.** Adding a whole number to the sum shifts
    // every index by it, so sun (Σγ = 1) runs 2…5 and star (Σγ = 2) runs 3…6 as built.
    // This read them raw once, and dropped half of one and all of the other.
    const height = (K: number[]) => vertexIndex(K) - shift;
    // an even number of directions do not add to zero, and nothing bounds the index
    const legal = N % 2 === 0 ? win_ok : win_ok.filter((t) => t.kTuples.every((K) => height(K) >= 1 && height(K) <= top));

    // ── concurrences ──────────────────────────────────────────────
    // Two crossings at one point mean three lines through it. Found by sorting on x
    // rather than by rounding to a grid, which splits a pair that straddles a cell.
    const at = [...win_ok].sort((a, b) => a.x0 - b.x0);
    type Tile = (typeof all)[number];
    const pointOf = new Map<Tile, number>();
    let points = 0;
    for (let i = 0; i < at.length; i++) {
        for (let j = i + 1; j < at.length && at[j].x0 - at[i].x0 < SAME; j++) {
            if (Math.abs(at[j].y0 - at[i].y0) >= SAME) continue;
            const id = pointOf.get(at[i]) ?? points++;
            pointOf.set(at[i], id);
            pointOf.set(at[j], id);
        }
    }
    const whole = o.openSingular ? legal.filter((t) => !pointOf.has(t)) : legal;

    // ── the rhomb groups ──────────────────────────────────────────
    // A rhomb runs 1-2-3 or 2-3-4, so exactly one corner is an extreme, and the rhombi
    // round that corner are its star, boat or diamond. Local, so no hierarchy is needed;
    // agrees with the deflation's own labels on every rhomb (`tools/pentapatch.mjs`).
    // Counted before the trim, so a rhomb at the rim still knows its group.
    const extreme = (t: Tile): string => {
        const i = t.kTuples.findIndex((K) => height(K) === 1 || height(K) === 4);
        return vkey(t.vertices[i][0], t.vertices[i][1]);
    };
    const round = new Map<string, [number, number]>();
    if (penrose !== null) for (const t of whole) {
        const k = extreme(t);
        const c = round.get(k) ?? [0, 0];
        c[t.thick ? 0 : 1]++;
        round.set(k, c);
    }

    const R = o.radius;
    const inside = (t: Tile): boolean => {
        if (R === undefined) return true;
        let x = 0, y = 0;
        for (const v of t.vertices) { x += v[0] / 4; y += v[1] / 4; }
        return TRIM.every(([a, b]) => Math.abs(x * a + y * b) <= R);
    };
    const kept = whole.filter(inside);
    // counted inside the trim only: one out in the margin is not in this patch
    const singular = new Set([...pointOf].filter(([t]) => inside(t)).map(([, id]) => id)).size;
    if (!kept.length) return null;

    // ── vertices ──────────────────────────────────────────────────
    const idOf = new Map<string, number>();
    const P: (V3 | null)[] = [];
    /**
     * The height index per vertex, kept rather than recovered from `z`.
     *
     * **De Bruijn's `Σ K`, less Σγ, is already this project's index.**
     * Measured on both presets: a jiggle gives 1…4, the roof's own range, and the
     * singular case gives the same 1…4 plus a single vertex at **0** — the origin,
     * which is the lower pole, exactly as §4 has it. So the five-fold point is not an
     * exception to the 1…4 rule; it is the pole, and the pole was never on the roof.
     */
    const idx: number[] = [];
    const n: (number[] | null)[] = [];
    const vid = (x: number, y: number, K: number[]): number => {
        const k = vkey(x, y);
        let id = idOf.get(k);
        if (id === undefined) {
            id = idOf.size;
            idOf.set(k, id);
            // The height is de Bruijn's own: the sum of the K-tuple, which is what
            // `vertexIndex` returns and what the lift has always been here too.
            const h = height(K);
            idx[id] = h;
            n[id] = [...K];
            const z = climbs ? K.reduce((s, k, j) => s + k * climbs[j], 0) : h * rise;
            P[id] = [x * unit, y * unit, z * unit * (flip ? -1 : 1)];
        }
        return id;
    };

    // ── faces ─────────────────────────────────────────────────────
    const faces: RoofFaceInfo[] = kept.map((t, id) => {
        const vids = t.vertices.map((v, i) => vid(v[0], v[1], t.kTuples[i]));
        // `dirs` is the pair **in edge order**: which family the edge v0→v1 runs along
        // and which v0→v3 does. Read off the geometry rather than assumed from j, k —
        // `collectRhombs` is free to wind a tile either way and the ribbons need the
        // answer, not a convention.
        const along = (a: number[], b: number[]): number => {
            const dx = b[0] - a[0], dy = b[1] - a[1];
            for (const g of [t.j, t.k]) {
                const u = dirs[g];
                if (Math.abs(Math.abs(dx * u[0] + dy * u[1]) - Math.hypot(dx, dy)) < 1e-9) return g;
            }
            return t.j;
        };
        const d0 = along(t.vertices[0], t.vertices[1]);
        const d1 = d0 === t.j ? t.k : t.j;
        return {
            id,
            vids,
            thick: t.thick,
            // "" only where the group itself is incomplete: at a hole, or at the rim of
            // a line-number window, which has no margin to count in.
            // Off Penrose there are no groups at all.
            group: penrose === null ? "" : GROUP_OF[round.get(extreme(t))!.join()] ?? "",
            pair: [Math.min(t.j, t.k), Math.max(t.j, t.k)] as [number, number],
            dirs: [d0, d1] as [number, number],
        };
    });

    // ── the gems ──────────────────────────────────────────────────
    // Close to a singular point the lines through it cut the grid into 2k wedges, and each
    // wedge is a vertex of the 2k-gon. Walking round it crosses the lines one at a time.
    const gems: Gem[] = [], gemFrom: [number, number][] = [];
    if (o.openSingular) {
        const here = new Map<number, { x: number; y: number; on: Set<number> }>();
        for (const [t, id] of pointOf) {
            const g = here.get(id) ?? { x: t.x0, y: t.y0, on: new Set<number>() };
            g.on.add(t.j).add(t.k);
            here.set(id, g);
        }
        const spot = (K: readonly number[]): [number, number] => [0, 1].map((c) => K.reduce((s, k, j) => s + k * dirs[j][c], 0)) as [number, number];
        for (const { x, y, on } of here.values()) {
            const S = [...on].sort((a, b) => a - b), k = S.length;
            const low = dirs.map((v, j) => {
                const at = x * v[0] + y * v[1] + gamma[j];
                return on.has(j) ? Math.round(at) : Math.ceil(at);
            });
            const E = S.map((j): V3 => [dirs[j][0] * unit, dirs[j][1] * unit, (climbs ? climbs[j] : rise) * unit * (flip ? -1 : 1)]);
            const [bx, by] = spot(low);
            const mid = S.reduce((p, j) => [p[0] + dirs[j][0] / 2, p[1] + dirs[j][1] / 2], [bx, by]);
            if (R !== undefined && !TRIM.every(([a, b]) => Math.abs(mid[0] * a + mid[1] * b) <= R)) continue;
            // the wedges, by the angles at which a line is crossed
            const cross = S.flatMap((j) => [1, 3].map((q) => ({ j, a: (Math.atan2(dirs[j][1], dirs[j][0]) + (q * Math.PI) / 2 + 4 * Math.PI) % (2 * Math.PI) })))
                .sort((p, q) => p.a - q.a);
            const rim = cross.map(({ a }, i) => {
                const b = i + 1 < cross.length ? cross[i + 1].a : cross[0].a + 2 * Math.PI, d = (a + b) / 2;
                const K = low.map((v, j) => (on.has(j) && dirs[j][0] * Math.cos(d) + dirs[j][1] * Math.sin(d) > 0 ? v + 1 : v));
                const [px, py] = spot(K);
                return vid(px, py, K);
            });
            const z0 = climbs ? low.reduce((s, v, j) => s + v * climbs[j], 0) : height(low) * rise;
            const base: V3 = [bx * unit, by * unit, z0 * unit * (flip ? -1 : 1)];
            gems.push({
                families: S, kind: gapsOf(S, N), base, edges: E, rim,
                along: cross.map((_, i) => cross[(i + 1) % (2 * k)].j),
                center: [0, 1, 2].map((c) => base[c] + E.reduce((s, e) => s + e[c] / 2, 0)) as V3,
            });
            gemFrom.push([x, y]);
        }
    }

    // ── the index range ──────────────────────────────────────────
    let lo = Infinity, hi = -Infinity;
    for (const n of idx) {
        if (n < lo) lo = n;
        if (n > hi) hi = n;
    }
    const indexAt = (v: number): number => (flip ? lo + hi - idx[v] : idx[v]);

    // ── centering, as `buildRoof` does ────────────────────────────
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (const p of P) {
        if (!p) continue;
        if (p[0] < x0) x0 = p[0];
        if (p[1] < y0) y0 = p[1];
        if (p[2] * vscale < z0) z0 = p[2] * vscale;
        if (p[0] > x1) x1 = p[0];
        if (p[1] > y1) y1 = p[1];
        if (p[2] * vscale > z1) z1 = p[2] * vscale;
    }
    const offset: V3 = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];

    const slide = [0, 1].map((k) => dirs.reduce((s, v, j) => s + (gamma[j] + (N % 2 ? 0 : 0.5)) * v[k], 0));
    // the rhombs' crossings, then the gems'
    const from = [...kept.map((t) => [t.x0, t.y0]), ...gemFrom].map(([x, y]): [number, number] => [
        ((N / 2) * x + slide[0]) * unit - offset[0],
        ((N / 2) * y + slide[1]) * unit - offset[1],
    ]);
    const placed = (p: V3): V3 => [p[0] - offset[0], p[1] - offset[1], p[2] * vscale - offset[2]];
    for (const g of gems) {
        g.base = placed(g.base);
        g.center = placed(g.center);
        g.edges = g.edges.map(([a, b, c]): V3 => [a, b, c * vscale]);
    }

    return {
        P,
        n,
        singular,
        gems,
        from,
        families: N,
        step: rise * unit * Math.abs(vscale),
        shape: kept.map((t) => Math.min(t.k - t.j, N - (t.k - t.j))).map(Math.abs),
        k: Math.abs(vscale),
        faces,
        offset,
        idxLo: lo,
        idxHi: hi,
        span: hi - lo,
        flip,
        indexAt,
        point(v: number): V3 {
            const p = P[v]!;
            return [p[0] - offset[0], p[1] - offset[1], p[2] * vscale - offset[2]];
        },
    };
}
