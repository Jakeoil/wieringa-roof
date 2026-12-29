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

/**
 * What a dual face is, named by the rhomb angles round its vertex.
 *
 * `star`, `boat` and `diamond` are the index extremes, 1 and 4, where the rhomb groups
 * are centered. The rest are the middle, 2 and 3.
 */
export type DualKind =
    | "star" | "boat" | "diamond"
    | "triangle" | "pentagon" | "five" | "six" | "seven";

export interface DualFace {
    /** the roof vertex this face stands for */
    vid: number;
    kind: DualKind;
    /** corners in order, counter-clockwise from above, as positions in `RoofData.faces` */
    corners: number[];
    /** true for the five kinds that lie in a plane as they stand */
    flat: boolean;
    /** flat panels, as indices into `corners`. One panel, all of it, when `flat`. */
    panels: number[][];
}

export interface DualRoof {
    /** the center of every rhomb, where `RoofData.point` puts it, parallel to `faces` */
    centers: V3[];
    faces: DualFace[];
    /** sides of the dual faces, each once, as pairs of `centers` */
    edges: [number, number][];
    /** the folds inside bent faces, as pairs of `centers` */
    creases: [number, number][];
}

/** The eight Penrose vertex stars, in units of 36°, read round from the least. */
const MIDDLE: Record<string, DualKind> = {
    "334": "triangle", "22222": "pentagon",
    "12133": "five", "112222": "six", "1121122": "seven",
};
const EXTREME: Record<string, DualKind> = {
    "22222": "star", "2224": "boat", "244": "diamond",
};
const BENT: ReadonlySet<DualKind> = new Set<DualKind>(["five", "six", "seven"]);

/** The least reading of a cycle, over every start and both directions. */
function canonical(code: number[]): string {
    let best = "";
    for (const c of [code, [...code].reverse()]) {
        for (let i = 0; i < c.length; i++) {
            const s = [...c.slice(i), ...c.slice(0, i)].join("");
            if (!best || s < best) best = s;
        }
    }
    return best;
}

/**
 * Crease a bent face into flat panels.
 *
 * Every rhomb center is at index 2 or 3, so a face's corners lie on two level terraces.
 * One terrace gives a level panel. Each run of corners on the other is joined to its two
 * neighbors, giving the slopes. For five and six sides the level panel is the terrace
 * holding four corners, a trapezoid. For seven it is the terrace holding three, a
 * golden triangle, with two equal trapezoids beside it — the choice DUAL-ROOF.md calls A.
 */
function crease(upper: boolean[]): number[][] {
    const n = upper.length;
    const ups = upper.filter(Boolean).length;
    const level = n === 7 ? ups < n - ups : ups > n - ups;
    const on = (i: number) => upper[i % n] === level;
    const panels = [upper.map((_, i) => i).filter(on)];
    for (let i = 0; i < n; i++) {
        if (!on(i) || on(i + 1)) continue;
        const run = [i];
        let j = i + 1;
        while (!on(j)) run.push(j++ % n);
        run.push(j % n);
        panels.push(run);
    }
    return panels;
}

/**
 * The dual of a roof. A vertex gets a face only when its rhombi close up round it, so
 * the rim of the patch and the edge of a hole get none.
 */
export function dualRoof(d: RoofData): DualRoof {
    const centers: V3[] = d.faces.map((f) => {
        const c: V3 = [0, 0, 0];
        for (const v of f.vids) {
            const p = d.point(v);
            for (let i = 0; i < 3; i++) c[i] += p[i] / 4;
        }
        return c;
    });

    // the terrace each center lies on: its rhomb's middle index, 2 or 3
    const terrace = d.faces.map((f) => Math.round(f.vids.reduce((a, v) => a + d.indexAt(v), 0) / 4));
    let lower = Infinity, upper = -Infinity;
    for (const t of terrace) {
        if (t < lower) lower = t;
        if (t > upper) upper = t;
    }

    // The rhombi at each vertex, with the edge it is entered by and the one it is left
    // by, both going counter-clockwise from above.
    interface Wedge { face: number; from: number; to: number; tenths: number }
    const wedges = new Map<number, Wedge[]>();
    d.faces.forEach((f, face) => {
        for (let i = 0; i < 4; i++) {
            const o = d.point(f.vids[i]);
            const a = f.vids[(i + 1) % 4], b = f.vids[(i + 3) % 4];
            const u = d.point(a), w = d.point(b);
            const x1 = u[0] - o[0], y1 = u[1] - o[1], x2 = w[0] - o[0], y2 = w[1] - o[1];
            const turn = Math.atan2(x1 * y2 - y1 * x2, x1 * x2 + y1 * y2);
            const wedge = {
                face,
                from: turn > 0 ? a : b,
                to: turn > 0 ? b : a,
                tenths: Math.round((Math.abs(turn) * 5) / Math.PI),
            };
            const at = wedges.get(f.vids[i]);
            if (at) at.push(wedge);
            else wedges.set(f.vids[i], [wedge]);
        }
    });

    const faces: DualFace[] = [];
    const edges = new Map<string, [number, number]>();
    const creases: [number, number][] = [];

    for (const [vid, ws] of wedges) {
        // walk edge to edge; a full circle is what "interior" means
        const next = new Map(ws.map((w) => [w.from, w]));
        const ring = [ws[0]];
        for (let w = next.get(ws[0].to); w && w !== ws[0] && ring.length < ws.length; w = next.get(w.to)) {
            ring.push(w);
        }
        if (ring.length !== ws.length || ring[ring.length - 1].to !== ws[0].from) continue;
        if (ring.reduce((a, w) => a + w.tenths, 0) !== 10) continue;

        // An extreme stands outside both terraces, a middle vertex between them. Having
        // every neighbor on one side is not enough: the `pentagon` at index 2 or 3 has
        // that too, and it is not the center of a rhomb group.
        const index = d.indexAt(vid);
        const code = canonical(ring.map((w) => w.tenths));
        const kind = (index < lower || index > upper ? EXTREME : MIDDLE)[code];
        // Not one of Penrose's eight: refuse rather than draw something unnamed.
        if (!kind) throw new Error(`vertex ${vid}: star ${code} at index ${index} is not a Penrose vertex`);

        const corners = ring.map((w) => w.face);
        const flat = !BENT.has(kind);
        const panels = flat
            ? [corners.map((_, i) => i)]
            : crease(corners.map((c) => terrace[c] === upper));
        faces.push({ vid, kind, corners, flat, panels });

        const n = corners.length;
        for (let i = 0; i < n; i++) {
            const a = corners[i], b = corners[(i + 1) % n];
            edges.set(a < b ? `${a}|${b}` : `${b}|${a}`, a < b ? [a, b] : [b, a]);
        }
        // Every slope is hinged on the level panel along the one side its run does not
        // cover, so its creases are its two ends.
        for (const p of panels.slice(1)) creases.push([corners[p[0]], corners[p[p.length - 1]]]);
    }
    return { centers, faces, edges: [...edges.values()], creases };
}
