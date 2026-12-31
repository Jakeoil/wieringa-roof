// The dual roof: join the centers of the rhombi round every vertex. DUAL-ROOF.md.
//
// Each vertex of the roof becomes a face and each rhomb becomes a corner. The roof is
// made of a rhombic triacontahedron's faces, so this one is made of its dual's — the
// icosidodecahedron — wherever a cap is complete.
//
// No three.js, as `roofgeom.ts` has none: this is the half that can be checked in node,
// and `tools/dualroof.mjs` does. It reads a `RoofData` through `point()` and `indexAt()`,
// so it neither knows nor cares whether the roof came from a deflation or a pentagrid.

import type { RoofData } from "./roofgeom.js";
import type { V3 } from "./solids.js";
import type { Gem } from "./gems.js";

/**
 * What a dual face is.
 *
 * `star`, `boat` and `diamond` are Penrose's index extremes, 1 and 4, where the rhomb
 * groups are centered; off Penrose there are no groups and those shapes go by their
 * shape: `pentagon`, `rhombus`, `golden`. The names that are numbers are bent.
 */
export type DualKind =
    | "star" | "boat" | "diamond"
    | "triangle" | "golden" | "rhombus" | "square" | "pentagon" | "decagon"
    | "five" | "six" | "seven" | "eight" | "nine"
    // by number of sides, on a heptagrid
    | "three" | "four" | "ten" | "eleven" | "twelve" | "thirteen" | "fourteen";

export interface DualFace {
    /** the roof vertex this face stands for */
    vid: number;
    kind: DualKind;
    /** the rhomb angles round the vertex in units of π/n, read from the least */
    star: string;
    /** corners in order, counter-clockwise from above, as positions in `RoofData.faces` */
    corners: number[];
    /** true for the kinds that lie in a plane as they stand */
    flat: boolean;
    /** flat panels, as indices into `corners`. One panel, all of it, when `flat`. */
    panels: number[][];
    /**
     * What this face is a copy of. Two faces with one key are congruent, and `order`
     * lines their corners up: corner `order[i]` of each is the same corner. A reversed
     * order is a mirror image. This is what lets a film be solved once and reused.
     */
    key: string;
    order: number[];
    /** true when one of its corners is the middle of a singular point's solid */
    gem: boolean;
}

export interface DualRoof {
    /** the center of every rhomb, where `RoofData.point` puts it, parallel to `faces`, then of every gem */
    centers: V3[];
    faces: DualFace[];
    /** sides of the dual faces, each once, as pairs of `centers` */
    edges: [number, number][];
    /**
     * The gridline family each edge belongs to, parallel to `edges`.
     *
     * Two rhombi sharing a roof edge are neighboring crossings on one gridline, and the
     * edge joining their centers is the piece of that line between them. So this is not a
     * coloring laid on the dual roof: its edges *are* the grid's lines, and a chain of one
     * family is one line.
     */
    families: number[];
    /** the folds inside bent faces, as pairs of `centers` */
    creases: [number, number][];
    /** how many levels the centers lie on: n − 3 when Σγ is whole, n − 2 when not */
    terraces: number;
}

/**
 * The flat faces that have a name, by the rhomb angles round the vertex in units of 36°,
 * read from the least. Sixteen stars can occur over all Σγ and seven are Penrose's; any
 * other than these is called by its number of sides.
 */
const SHAPES: Record<string, DualKind> = {
    "334": "triangle", "244": "golden", "2224": "rhombus", "1333": "rhombus",
    "1243": "square", "22222": "pentagon", "1111111111": "decagon",
};
const SIDES: Record<number, DualKind> = {
    5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine",
    // from here only a heptagrid's, which has no named shapes at all
    3: "three", 4: "four", 10: "ten", 11: "eleven", 12: "twelve", 13: "thirteen", 14: "fourteen",
};
const EXTREME: Record<string, DualKind> = {
    "22222": "star", "2224": "boat", "244": "diamond",
};

/** The least reading of a cycle, over every start and both directions, and its order. */
function canonical(word: string[]): { key: string; order: number[] } {
    const n = word.length;
    let key = "", order: number[] = [];
    for (const step of [1, n - 1]) {
        for (let s = 0; s < n; s++) {
            const o = word.map((_, i) => (s + i * step) % n);
            const k = o.map((i) => word[i]).join(" ");
            if (!key || k < key) { key = k; order = o; }
        }
    }
    return { key, order };
}

/**
 * Crease a bent face into flat panels: **the fewest there can be, and among those the
 * shortest creases**.
 *
 * Every way of cutting it with diagonals is tried, which for ten corners is nothing, and
 * is done once per kind of face. The rule gives a level trapezoid with one slope at five
 * and six Penrose sides. At seven it picks the level golden triangle between two equal
 * trapezoids, which is what DUAL-ROOF.md calls A.
 */
function crease(c: readonly V3[]): number[][] {
    const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const isFlat = (p: number[]): boolean => {
        if (p.length === 3) return true;
        const N = cross(sub(c[p[1]], c[p[0]]), sub(c[p[2]], c[p[0]]));
        return p.slice(3).every((i) => {
            const v = sub(c[i], c[p[0]]);
            return Math.abs(v[0] * N[0] + v[1] * N[1] + v[2] * N[2]) < 1e-7;
        });
    };
    // best[p]: the least [panels, total crease length] for the polygon p, and how
    const memo = new Map<string, { count: number; length: number; panels: number[][] }>();
    const best = (p: number[]): { count: number; length: number; panels: number[][] } => {
        const k = p.join();
        const had = memo.get(k);
        if (had) return had;
        let out = { count: Infinity, length: Infinity, panels: [] as number[][] };
        if (isFlat(p)) out = { count: 1, length: 0, panels: [p] };
        else for (let i = 0; i < p.length; i++) for (let j = i + 2; j < p.length; j++) {
            if (i === 0 && j === p.length - 1) continue;
            const a = best(p.slice(i, j + 1)), b = best([...p.slice(j), ...p.slice(0, i + 1)].sort((x, y) => x - y));
            const count = a.count + b.count;
            const length = a.length + b.length + Math.hypot(...sub(c[p[i]], c[p[j]]));
            if (count < out.count || (count === out.count && length < out.length - 1e-9)) {
                out = { count, length, panels: [...a.panels, ...b.panels] };
            }
        }
        memo.set(k, out);
        return out;
    };
    return best(c.map((_, i) => i)).panels;
}

/**
 * The dual of a roof. A vertex gets a face only when its rhombi close up round it, so
 * the rim of the patch and the edge of a hole get none.
 *
 * A singular point is one crossing of k lines, so its 2k-gon is one tile here and the middle
 * of its solid is one corner of the dual, with 2k sides leaving it instead of four.
 *
 * `families` is how many the grid has. Every rhomb angle is a multiple of π over it.
 */
export function dualRoof(d: RoofData & { gems?: readonly Gem[] }, families = 5): DualRoof {
    const centers: V3[] = d.faces.map((f) => {
        const c: V3 = [0, 0, 0];
        for (const v of f.vids) {
            const p = d.point(v);
            for (let i = 0; i < 3; i++) c[i] += p[i] / 4;
        }
        return c;
    });
    const gems = d.gems ?? [], rhombs = d.faces.length;
    for (const g of gems) centers.push(g.center);
    // every tile alike: its corners, and which family each side runs along
    const tiles = [
        ...d.faces.map((f) => ({ vids: f.vids as readonly number[], along: [f.dirs[0], f.dirs[1], f.dirs[0], f.dirs[1]] as readonly number[] })),
        ...gems.map((g) => ({ vids: g.rim as readonly number[], along: g.along as readonly number[] })),
    ];

    // the terrace each center lies on: its rhomb's middle index
    const terrace = d.faces.map((f) => Math.round(f.vids.reduce((a, v) => a + d.indexAt(v), 0) / 4));
    let lower = Infinity, upper = -Infinity;
    // Four families on level climbs have no terraces, so there a corner is known by its height
    const uneven = families % 2 === 0;
    for (const t of terrace) {
        if (t < lower) lower = t;
        if (t > upper) upper = t;
    }

    // The rhombi at each vertex, with the edge it is entered by and the one it is left
    // by, both going counter-clockwise from above.
    interface Wedge { face: number; from: number; to: number; units: number }
    const wedges = new Map<number, Wedge[]>();
    tiles.forEach((f, face) => {
        const m = f.vids.length;
        for (let i = 0; i < m; i++) {
            const o = d.point(f.vids[i]);
            const a = f.vids[(i + 1) % m], b = f.vids[(i + m - 1) % m];
            const u = d.point(a), w = d.point(b);
            const x1 = u[0] - o[0], y1 = u[1] - o[1], x2 = w[0] - o[0], y2 = w[1] - o[1];
            const turn = Math.atan2(x1 * y2 - y1 * x2, x1 * x2 + y1 * y2);
            const wedge = {
                face,
                from: turn > 0 ? a : b,
                to: turn > 0 ? b : a,
                units: Math.round((Math.abs(turn) * families) / Math.PI),
            };
            const at = wedges.get(f.vids[i]);
            if (at) at.push(wedge);
            else wedges.set(f.vids[i], [wedge]);
        }
    });

    const faces: DualFace[] = [];
    const edges = new Map<string, [number, number, number]>();
    const creases: [number, number][] = [];
    const penrose = families === 5 && upper - lower < 2;
    const creased = new Map<string, number[][]>();

    for (const [vid, ws] of wedges) {
        // walk edge to edge; a full circle is what "interior" means
        const next = new Map(ws.map((w) => [w.from, w]));
        const ring = [ws[0]];
        for (let w = next.get(ws[0].to); w && w !== ws[0] && ring.length < ws.length; w = next.get(w.to)) {
            ring.push(w);
        }
        if (ring.length !== ws.length || ring[ring.length - 1].to !== ws[0].from) continue;
        if (ring.reduce((a, w) => a + w.units, 0) !== 2 * families) continue;

        const corners = ring.map((w) => w.face);
        const n = corners.length;
        // the middle of a gem is on no terrace either
        const gem = corners.some((c) => c >= rhombs);
        const low = Math.min(...corners.map((c) => terrace[c] ?? Infinity));
        const floor = Math.min(...corners.map((c) => centers[c][2]));
        const { key, order } = canonical(ring.map((w) => `${w.units}${uneven || gem
            ? `@${Math.abs(centers[w.face][2] - floor).toFixed(4)}`
            : "abcdefg"[terrace[w.face] - low] ?? "?"}`));
        const code = canonical(ring.map((w) => String(w.units))).key.replaceAll(" ", "");
        // A Penrose extreme stands outside both terraces, a middle vertex between them.
        // Having every neighbor on one side is not enough: the `pentagon` at index 2 or
        // 3 has that too, and it is not the center of a rhomb group.
        const index = d.indexAt(vid);
        const extreme = penrose && !gem && (index < lower || index > upper);
        const kind = (extreme ? EXTREME[code] : families === 5 && !gem ? SHAPES[code] : undefined) ?? SIDES[n];
        if (!kind) throw new Error(`vertex ${vid}: no name for star ${code} at index ${index}`);

        let p = creased.get(key);
        if (!p) creased.set(key, (p = crease(order.map((i) => centers[corners[i]]))));
        // back from the shared order to this face's own, still counter-clockwise
        const mirrored = (order[0] + 1) % n !== order[1];
        const panels = p.map((q) => (mirrored ? [...q].reverse() : q).map((i) => order[i]));
        const flat = panels.length === 1;
        faces.push({ vid, kind, star: code, corners, flat, panels, key, order, gem });

        for (let i = 0; i < n; i++) {
            const a = corners[i], b = corners[(i + 1) % n];
            // The side between corner i and the next crosses the roof edge the walk took,
            // from this vertex to `ring[i].to`.
            const { vids, along } = tiles[a];
            const u = vids.indexOf(vid), v = vids.indexOf(ring[i].to);
            const family = along[(u + 1) % vids.length === v ? u : v];
            edges.set(a < b ? `${a}|${b}` : `${b}|${a}`, a < b ? [a, b, family] : [b, a, family]);
        }
        const folds = new Set<string>();
        for (const p of panels) for (let i = 0; i < p.length; i++) {
            const a = p[i], b = p[(i + 1) % p.length];
            if ((a + 1) % n === b || (b + 1) % n === a) continue;
            const k = a < b ? `${a}|${b}` : `${b}|${a}`;
            if (folds.has(k)) continue;
            folds.add(k);
            creases.push([corners[a], corners[b]]);
        }
    }
    const all = [...edges.values()];
    return {
        centers, faces, creases,
        edges: all.map(([a, b]) => [a, b]),
        families: all.map((e) => e[2]),
        terraces: upper - lower + 1,
    };
}
