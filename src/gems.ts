// What stands at a singular point: the solid whose top and bottom are two ways across it.
//
// Where k gridlines meet, the tiling has a 2k-gon with no settled inside. Every reading of
// it, lifted, lies on one zonohedron, the one on the k lifted generators. Three lines give a
// hexahedron, four a rhombic dodecahedron, five a rhombic icosahedron.
//
// No three.js, so it can be checked in node.

import type { V3 } from "./solids.js";

export interface Gem {
    /** the families that meet here, in order */
    families: number[];
    /** the gaps between them round the circle, least reading either way round: `133` */
    kind: string;
    /** the lowest corner, where `RoofData.point` would put it */
    base: V3;
    /** one lifted generator for each family */
    edges: V3[];
    /** the 2k roof vertices round it, counter-clockwise from above */
    rim: number[];
    /** which family each side of the rim runs along, from `rim[i]` to the next */
    along: number[];
    center: V3;
}

/** The gaps between families round a circle of n, the least way of reading them. */
export function gapsOf(families: readonly number[], n: number): string {
    const k = families.length, g = families.map((x, i) => (families[(i + 1) % k] - x + n) % n);
    const all: string[] = [];
    for (const way of [g, [...g].reverse()]) for (let i = 0; i < k; i++) all.push([...way.slice(i), ...way.slice(0, i)].join(""));
    return all.sort()[0];
}

/**
 * Is a three-line gem a peak or pit, with its inner corners three steps of the index apart,
 * rather than a saddle? It is when no gap reaches half way round.
 */
export const isCap = (kind: string, n: number): boolean => kind.length === 3 && [...kind].every((g) => Number(g) < n / 2);

/** Its rhombs, two for every pair of generators, wound to face outward. */
export function facets(gem: Gem): V3[][] {
    const { edges: E, base } = gem, out: V3[][] = [];
    const add = (...v: V3[]): V3 => [0, 1, 2].map((i) => v.reduce((s, p) => s + p[i], 0)) as V3;
    for (let a = 0; a < E.length; a++) for (let b = a + 1; b < E.length; b++) {
        const [p, q] = [E[a], E[b]];
        const N = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
        const side = (s: number): V3 => add(base, ...E.filter((e, c) => c !== a && c !== b && s * (N[0] * e[0] + N[1] * e[1] + N[2] * e[2]) > 0));
        const up = side(1), down = side(-1);
        out.push([up, add(up, p), add(up, p, q), add(up, q)], [down, add(down, q), add(down, p, q), add(down, p)]);
    }
    return out;
}
