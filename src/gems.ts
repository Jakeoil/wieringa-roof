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

/** One rhomb of a reading, and the two families it lies between. */
export interface Leaf { corners: V3[]; pair: [number, number] }

/** Where each plane stands when a gem is taken apart: any numbers in general position will do. */
const STAND = [0.31, -0.25, 0.2, -0.13, -0.06, 0.14, -0.19];

/**
 * Ways for a roof to cross a gem, from its underside to its top, one hexahedron at a time.
 *
 * Put a plane across each generator. Every level slice of those planes is a set of k lines,
 * and its dual tiles the 2k-gon. Raise the slice and the tiling changes only where three
 * lines pass through one point, when it steps over one hexahedron. So there are C(k, 3)
 * steps, and a k-line gem comes apart into that many pieces. Three lines have just the two
 * readings; a bigger gem has more than these, and this is one path through them.
 */
export function readings(gem: Gem): Leaf[][] {
    const { edges: E, families, base } = gem, k = E.length, c = STAND;
    const x = (a: V3, b: V3): number => a[0] * b[1] - a[1] * b[0];
    const events: number[] = [];
    for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) for (let l = j + 1; l < k; l++) {
        const w = [x(E[j], E[l]), x(E[l], E[i]), x(E[i], E[j])];
        events.push(-(w[0] * c[i] + w[1] * c[j] + w[2] * c[l]) / (w[0] * E[i][2] + w[1] * E[j][2] + w[2] * E[l][2]));
    }
    events.sort((a, b) => a - b);
    const levels = [events[0] - 1, ...events.slice(1).map((e, i) => (e + events[i]) / 2), events[events.length - 1] + 1];
    const all = levels.map((z) => {
        const out: Leaf[] = [], at = E.map((e, i) => c[i] + z * e[2]);
        for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) {
            const D = x(E[i], E[j]), p = (-at[i] * E[j][1] + at[j] * E[i][1]) / D, q = (at[i] * E[j][0] - at[j] * E[i][0]) / D;
            const o: V3 = [...base];
            E.forEach((e, l) => { if (l !== i && l !== j && p * e[0] + q * e[1] + at[l] > 0) for (let r = 0; r < 3; r++) o[r] += e[r]; });
            const go = (...v: V3[]): V3 => [0, 1, 2].map((r) => v.reduce((s, e) => s + e[r], o[r])) as V3;
            out.push({ corners: [o, go(E[i]), go(E[i], E[j]), go(E[j])], pair: [families[i], families[j]] });
        }
        return out;
    });
    const height = (r: Leaf[]): number => r.reduce((s, t) => s + (t.corners[0][2] + t.corners[2][2]) * Math.abs(x(E[families.indexOf(t.pair[0])], E[families.indexOf(t.pair[1])])), 0);
    return height(all[0]) <= height(all[all.length - 1]) ? all : all.reverse();
}
