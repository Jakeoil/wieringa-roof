// Level lines and dash patterns: the two ways the dual roof draws a line that is not an
// edge. No three.js, so both can be checked in node.

import type { V3 } from "./solids.js";

/**
 * Isoglosses: where a mesh crosses the heights `base + k·step`, as loose segments.
 *
 * Only heights strictly inside the mesh's own range are cut, so a level face has none and
 * a slope does not get one along its own top or bottom edge, on top of the edge itself.
 * On a flat panel they come out straight and on a film they curve, from the one rule.
 */
export function contours(at: readonly V3[], tris: readonly (readonly number[])[], base: number, step: number): number[] {
    let lo = Infinity, hi = -Infinity;
    for (const t of tris) for (const i of t) {
        lo = Math.min(lo, at[i][2]);
        hi = Math.max(hi, at[i][2]);
    }
    const out: number[] = [];
    for (let k = Math.ceil((lo - base) / step - 1e-4); base + k * step < hi - step * 1e-4; k++) {
        if (base + k * step < lo + step * 1e-4) continue;
        // a hair above the true height, so that it never runs exactly through mesh points
        const h = base + k * step + step * 1e-6;
        for (const t of tris) {
            for (let e = 0; e < 3; e++) {
                const a = at[t[e]], b = at[t[(e + 1) % 3]];
                if ((a[2] >= h) === (b[2] >= h)) continue;
                const s = (h - a[2]) / (b[2] - a[2]);
                out.push(a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, h);
            }
        }
    }
    return out;
}

/**
 * The Yoshizawa–Randlett fold lines, as SVG `stroke-dasharray` writes them: drawn,
 * skipped, drawn, skipped. A mountain is dash-dot-dot and a valley is dashed.
 */
export const MOUNTAIN: readonly number[] = [12, 3, 1, 3, 1, 3];
export const VALLEY: readonly number[] = [4, 3];

/**
 * Cut a path into the drawn parts of a dash pattern, as loose segments.
 *
 * The middle of the path falls in the middle of the first dash, so a fold looks the same
 * from both ends and equal folds look equal.
 */
export function dashes(path: readonly V3[], pattern: readonly number[], unit: number): number[] {
    const len = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1], p[2] - path[i][2]));
    const total = len.reduce((a, b) => a + b, 0);
    const period = pattern.reduce((a, b) => a + b, 0) * unit;
    const spot = (s: number): V3 => {
        let i = 0;
        while (i < len.length - 1 && s > len[i]) s -= len[i++];
        const f = len[i] ? Math.min(1, s / len[i]) : 0;
        return [0, 1, 2].map((k) => path[i][k] + (path[i + 1][k] - path[i][k]) * f) as V3;
    };
    const joints: number[] = [0];
    for (const l of len) joints.push(joints[joints.length - 1] + l);
    const out: number[] = [];
    let s = total / 2 - (pattern[0] * unit) / 2;
    s -= Math.ceil(s / period) * period;
    for (let k = 0; s < total; k = (k + 1) % pattern.length) {
        const e = s + pattern[k] * unit;
        if (k % 2 === 0) {
            const a = Math.max(0, s), b = Math.min(total, e);
            // follow the path round its corners rather than cutting them
            const stops = [a, ...joints.filter((j) => j > a + 1e-9 && j < b - 1e-9), b];
            if (b > a) for (let i = 0; i + 1 < stops.length; i++) out.push(...spot(stops[i]), ...spot(stops[i + 1]));
        }
        s = e;
    }
    return out;
}
