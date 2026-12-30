// Polar zonohedra: the solids whose faces are a grid's rhombs. zonohedra.html
//
// n generators stand on a cone round the axis, `(vⱼ, h)` with vⱼ the n grid directions.
// Their zonohedron has two poles and n − 1 rings of n rhombs between them, and seen from a
// pole its first (n − 1)/2 rings are the star at the middle of the grid's own tiling.
//
// Every step along an edge climbs h, so the heights of the layers are evenly spaced. That is
// forced: a rhomb whose corners are at layers k−1, k, k, k+1 is flat only if the middle
// height is the average of the other two.
//
// No three.js, so it can be checked in node.

import type { V3 } from "./solids.js";

/** The heptagon's two diagonals, for a side of 1. */
export const RHO = 2 * Math.cos(Math.PI / 7);
export const SIGMA = RHO * RHO - 1;
export const PHI = 2 * Math.cos(Math.PI / 5);

export interface ZonoFace {
    /** 1 is the ring at the top pole, n − 1 at the bottom, and 0 the upright belt */
    ring: number;
    /** which rhomb: how many families apart its two generators are. 0 for the belt. */
    shape: number;
    corners: V3[];
    /** how many edges below the top pole each corner is */
    layers: number[];
}

const cosine = (n: number, c: number): number => Math.cos((2 * Math.PI * c) / n);

/** How far from the axis the k-th layer of corners is. For seven: 1, ρ, σ, σ, ρ, 1. */
export const layerRadius = (n: number, k: number): number => Math.sin((Math.PI * k) / n) / Math.sin(Math.PI / n);

/**
 * The solid, centered on the origin with its axis along z.
 *
 * `t` is the length of one more generator, along the axis. It parts the halves and puts a
 * belt of 2n upright faces between them. The pentagrid's solid is the rhombic icosahedron
 * and becomes the triacontahedron at t = one edge.
 */
export function polarZonohedron(n: number, h: number, t = 0): ZonoFace[] {
    const m = (n - 1) / 2;
    // the corner k edges down from the pole, by generators j, j+1, … j+k−1
    const corner = (j: number, k: number): V3 => {
        let x = 0, y = 0;
        for (let i = j; i < j + k; i++) {
            x += Math.cos((2 * Math.PI * i) / n);
            y += Math.sin((2 * Math.PI * i) / n);
        }
        return [x, y, (n / 2 - k) * h];
    };
    const lift = (p: V3, by: number): V3 => [p[0], p[1], p[2] + by];
    const faces: ZonoFace[] = [];
    for (let k = 1; k < n; k++) for (let j = 0; j < n; j++) {
        const by = k <= m ? t / 2 : -t / 2;
        const layers = [k - 1, k, k + 1, k];
        const corners = [corner(j + 1, k - 1), corner(j, k), corner(j, k + 1), corner(j + 1, k)].map((p) => lift(p, by));
        faces.push({ ring: k, shape: Math.min(k, n - k), corners, layers });
        if (k !== m || t <= 0) continue;
        for (const [a, b] of [[1, 2], [2, 3]]) {
            const p = lift(corners[a], -t), q = lift(corners[b], -t);
            faces.push({ ring: 0, shape: 0, corners: [corners[a], p, q, corners[b]], layers: [layers[a], layers[a], layers[b], layers[b]] });
        }
    }
    return faces;
}

/**
 * Where the normals of ring k cross the axis, as a height from the center.
 *
 * All n of a ring's normals meet there, by symmetry. Two rings k and k+1 share the point
 * when `h² = −(cₖ + cₖ₊₁)/2`, which is also when their rhombs are the same rhomb.
 */
export function axisPoint(n: number, h: number, k: number, t = 0): number {
    if (k === 0) return 0;
    if (k > n / 2) return -axisPoint(n, h, n - k, t);
    return (n / 2 - k) * h + t / 2 - Math.sin((2 * Math.PI * k) / n) / Math.tan(Math.PI / n) / (2 * h);
}

/** The rhomb of generators c apart: its diagonal up the solid over the one across it. */
export const diagonalRatio = (n: number, h: number, c: number): number =>
    Math.sqrt((2 + 2 * cosine(n, c) + 4 * h * h) / (2 - 2 * cosine(n, c)));

/** The height that makes the rhombs a and b apart one shape, or NaN when there is none. */
export const uniteAt = (n: number, a: number, b: number): number => Math.sqrt(-(cosine(n, a) + cosine(n, b)) / 2);
/** The height that makes the rhomb c apart a square, or NaN when there is none. */
export const squareAt = (n: number, c: number): number => Math.sqrt(-cosine(n, c));

/** The axis generator that brings ring k's meeting point to the center of the solid. */
export const centerBy = (n: number, h: number, k: number): number => -2 * axisPoint(n, h, k);

/** A length's name, if it has one here. */
export function nameOf(x: number): string {
    const names: Array<[string, number]> = [
        ["1", 1], ["ρ", RHO], ["σ", SIGMA], ["σ/ρ", SIGMA / RHO], ["φ", PHI],
        ["1/ρ", 1 / RHO], ["1/σ", 1 / SIGMA], ["ρ/σ", RHO / SIGMA], ["1/φ", 1 / PHI],
    ];
    return names.find(([, v]) => Math.abs(v - x) < 1e-9)?.[0] ?? "";
}

// ── cutting it up ─────────────────────────────────────────────────

/** One hexahedron of a dissection: the parallelepiped on three of the generators. */
export interface ZonoCell {
    /** which kind it is: the gaps between its generators round the axis, or `axis` and one gap */
    kind: string;
    /** the corner the three generators leave from */
    at: V3;
    edges: [V3, V3, V3];
    center: V3;
    /** in units of the smallest cell that does not use the axis */
    volume: number;
    /** six faces, each with its rhomb: how many families apart, or 0 for one that uses the axis */
    faces: Array<{ corners: V3[]; shape: number }>;
}

/**
 * Where each generator's plane stands when the solid is cut up, and the axis's after them.
 *
 * One plane across each generator, in general position, has one crossing for every three of
 * them, and the dual of that arrangement is a dissection: one cell per crossing. It cannot
 * have the solid's turn: a cell the axis runs through would have to be its own image.
 *
 * Nor are these a mirror's. Equal offsets for j and n − j put planes 1, n − 1, 2 and n − 2
 * through one point, and four planes at a point leave a rhombic dodecahedron uncut. So the
 * pairs are near each other and not equal.
 */
const CUT: Record<number, readonly number[]> = {
    5: [0.31, -0.24, 0.19, 0.15, -0.2, 0.09],
    7: [0.31, -0.25, 0.2, -0.13, -0.06, 0.14, -0.19, 0.09],
};

const dot3 = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** `polarZonohedron(n, h, t)` cut into hexahedra, one for every three generators. */
export function dissect(n: 5 | 7, h: number, t = 0): ZonoCell[] {
    // The heights only stretch the solid, so the crossings are worked out with every
    // height 1 and one cut serves every rise.
    const flat = Array.from({ length: n }, (_, j): V3 => [Math.cos((2 * Math.PI * j) / n), Math.sin((2 * Math.PI * j) / n), -1]);
    const real = flat.map(([x, y]): V3 => [x, y, -h]);
    if (t > 0) { flat.push([0, 0, -1]); real.push([0, 0, -t]); }
    const off = CUT[n], N = flat.length, cells: ZonoCell[] = [];
    const small = Math.abs(dot3(real[0], cross3(real[1], real[2])));
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) for (let k = j + 1; k < N; k++) {
        const [a, b, c] = [flat[i], flat[j], flat[k]];
        const D = dot3(a, cross3(b, c));
        const w = [cross3(b, c), cross3(c, a), cross3(a, b)];
        const x = [0, 1, 2].map((q) => (w[0][q] * off[i] + w[1][q] * off[j] + w[2][q] * off[k]) / D) as V3;
        const at: V3 = [0, 0, 0];
        for (let q = 0; q < N; q++) {
            const s = q === i || q === j || q === k ? -0.5 : dot3(flat[q], x) > off[q] ? 0.5 : -0.5;
            for (let r = 0; r < 3; r++) at[r] += s * real[q][r];
        }
        const G: [V3, V3, V3] = [real[i], real[j], real[k]];
        const sum = (...v: V3[]): V3 => [0, 1, 2].map((r) => v.reduce((s, p) => s + p[r], at[r])) as V3;
        const apart = (p: number, q: number): number => (q >= n ? 0 : Math.min(q - p, n - q + p));
        const faces: ZonoCell["faces"] = [];
        for (const [p, q, r, shape] of [[0, 1, 2, apart(i, j)], [0, 2, 1, apart(i, k)], [1, 2, 0, apart(j, k)]]) {
            faces.push({ corners: [sum(), sum(G[p]), sum(G[p], G[q]), sum(G[q])], shape });
            faces.push({ corners: [sum(G[r]), sum(G[r], G[p]), sum(G[r], G[p], G[q]), sum(G[r], G[q])], shape });
        }
        cells.push({
            kind: k < n ? [j - i, k - j, n - k + i].sort((p, q) => p - q).join("") : `axis ${apart(i, j)}`,
            at, edges: G, faces,
            center: sum(...G.map((g) => g.map((v) => v / 2) as V3)),
            volume: Math.abs(dot3(G[0], cross3(G[1], G[2]))) / small,
        });
    }
    return cells;
}

/** A number as a small whole-number sum of 1 and the grid's own lengths, or "". */
export function sumName(n: 5 | 7, v: number): string {
    const [p, q, P, Q] = n === 7 ? ["ρ", "σ", RHO, SIGMA] as const : ["φ", "", PHI, 0] as const;
    for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) for (let c = 0; c < (q ? 8 : 1); c++) {
        if (a + b + c === 0 || Math.abs(a + b * P + c * Q - v) > 1e-9) continue;
        const term = (m: number, s: string) => (m ? `${m > 1 ? m : ""}${s}` : "");
        return [a || "", term(b, p), term(c, q)].filter(Boolean).join(" + ");
    }
    return "";
}
