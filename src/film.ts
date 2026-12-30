// One bent face as a surface with a sharpness: creased at 1, a soap film at 0.
//
// Both are graphs over the same flat polygon — the face seen from above — and both
// keep to its outline, so they share one mesh and differ only in height. Then
// sharpness is a blend of two numbers per point and needs no geometry of its own.
//
// The mesh is the creased panels, subdivided, so its lines run along the creases and the
// sharp end is exactly sharp. The film is the heights that make the total area least with
// the outline held. As a function of the heights that area is convex, so there is one
// answer and relaxation cannot stop at a false one.
//
// No three.js, and it knows nothing of rhombi: `dualroof.ts` says what the faces are.

import type { V3 } from "./solids.js";

export interface Film {
    /** the polygon it was solved for, in the order given */
    corners: V3[];
    /** the shared position from above, one per mesh point */
    xy: [number, number][];
    /** heights of the two ends */
    creased: number[];
    film: number[];
    tris: [number, number, number][];
    /** each mesh point as a mix of three corners, so the mesh can follow them elsewhere */
    hold: Array<{ of: [number, number, number]; by: V3 }>;
    /** the creases, as runs of mesh points, and which way each folds seen from above */
    creases: Array<{ run: number[]; mountain: boolean }>;
    /** areas of the two ends */
    creasedArea: number;
    filmArea: number;
}

function area(xy: readonly [number, number][], z: readonly number[], tris: readonly [number, number, number][]): number {
    let s = 0;
    for (const [a, b, c] of tris) {
        const ux = xy[b][0] - xy[a][0], uy = xy[b][1] - xy[a][1], uz = z[b] - z[a];
        const vx = xy[c][0] - xy[a][0], vy = xy[c][1] - xy[a][1], vz = z[c] - z[a];
        s += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    }
    return s;
}

/**
 * Solve one face. `panels` are flat, index into `corners`, and tile it.
 *
 * `n` is how many pieces each side is cut into.
 */
export function solveFilm(corners: V3[], panels: readonly number[][], n: number): Film {
    // ── the mesh: every panel fanned, every triangle cut into n² ──
    const at = new Map<string, number>();
    const xy: [number, number][] = [];
    const creased: number[] = [];
    const hold: Film["hold"] = [];
    const point = (p: V3, held?: Film["hold"][number]): number => {
        const k = `${Math.round(p[0] * 1e6)},${Math.round(p[1] * 1e6)}`;
        let i = at.get(k);
        if (i === undefined) {
            at.set(k, (i = xy.length));
            xy.push([p[0], p[1]]);
            creased.push(p[2]);
            hold.push(held!);
        }
        return i;
    };
    const tris: [number, number, number][] = [];
    const between = (a: V3, b: V3, c: V3, i: number, j: number): V3 =>
        [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * i + (c[k] - a[k]) * j) / n) as V3;
    for (const p of panels) for (let q = 1; q + 1 < p.length; q++) {
        const [a, b, c] = [corners[p[0]], corners[p[q]], corners[p[q + 1]]];
        const id = (i: number, j: number) => point(between(a, b, c, i, j), {
            of: [p[0], p[q], p[q + 1]], by: [(n - i - j) / n, i / n, j / n],
        });
        for (let i = 0; i < n; i++) for (let j = 0; i + j < n; j++) {
            tris.push([id(i, j), id(i + 1, j), id(i, j + 1)]);
            if (i + j < n - 1) tris.push([id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)]);
        }
    }

    // ── creases: a side two panels share ──
    const m = corners.length;
    const sides = new Map<string, readonly number[]>();
    const creases: Film["creases"] = [];
    for (const p of panels) for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length];
        if ((a + 1) % m === b || (b + 1) % m === a) continue;
        const k = a < b ? `${a}|${b}` : `${b}|${a}`;
        const other = sides.get(k);
        if (!other) { sides.set(k, p); continue; }
        // A mountain when the second panel falls away below the first one's plane
        const [q0, q1, q2] = other.map((v) => corners[v]);
        const u = [0, 1, 2].map((x) => q1[x] - q0[x]), v = [0, 1, 2].map((x) => q2[x] - q0[x]);
        const N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const far = corners[p.find((x) => x !== a && x !== b)!];
        const side = N[0] * (far[0] - q0[0]) + N[1] * (far[1] - q0[1]) + N[2] * (far[2] - q0[2]);
        creases.push({
            run: Array.from({ length: n + 1 }, (_, t) => point(between(corners[a], corners[b], corners[b], t, 0))),
            mountain: side * Math.sign(N[2]) < 0,
        });
    }

    // ── what is held: the outline, which is the sides only one triangle has ──
    const uses = new Map<string, number>();
    for (const t of tris) for (let i = 0; i < 3; i++) {
        const [a, b] = [t[i], t[(i + 1) % 3]];
        const k = a < b ? `${a}|${b}` : `${b}|${a}`;
        uses.set(k, (uses.get(k) ?? 0) + 1);
    }
    const fixed = new Uint8Array(xy.length);
    for (const [k, c] of uses) if (c === 1) for (const v of k.split("|")) fixed[Number(v)] = 1;

    // ── the film ──
    // Area over a triangle is |T|·√(1 + |∇z|²). Holding the root fixed leaves a linear
    // problem with the ordinary cotangent weights over it; solve that, recompute the
    // root, repeat. Each round cannot raise the area.
    const z = [...creased];
    interface Tri { v: [number, number, number]; e: number[][]; A2: number }
    const T: Tri[] = tris.map((v) => {
        const [a, b, c] = v.map((i) => xy[i]);
        // e[i] is the side opposite corner i; ∇z = Σ zᵢ·rot(eᵢ)/2|T|
        const e = [[c[0] - b[0], c[1] - b[1]], [a[0] - c[0], a[1] - c[1]], [b[0] - a[0], b[1] - a[1]]];
        return { v, e, A2: Math.abs(e[2][0] * -e[1][1] + e[2][1] * e[1][0]) };
    });
    for (let round = 0; round < 60; round++) {
        const rows: Array<Map<number, number>> = xy.map(() => new Map());
        for (const { v, e, A2 } of T) {
            let gx = 0, gy = 0;
            for (let i = 0; i < 3; i++) { gx += z[v[i]] * e[i][0]; gy += z[v[i]] * e[i][1]; }
            const w = 1 / (A2 * Math.sqrt(1 + (gx * gx + gy * gy) / (A2 * A2)));
            for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
                const r = rows[v[i]];
                r.set(v[j], (r.get(v[j]) ?? 0) + w * (e[i][0] * e[j][0] + e[i][1] * e[j][1]));
            }
        }
        const flatRows = rows.map((r, i) => ({ d: r.get(i)!, off: [...r].filter(([j]) => j !== i) }));
        let moved = 0;
        for (let sweep = 0; sweep < 400; sweep++) {
            let step = 0;
            for (let i = 0; i < z.length; i++) {
                if (fixed[i]) continue;
                let s = 0;
                for (const [j, w] of flatRows[i].off) s -= w * z[j];
                // over-relaxed, which is what makes a few hundred sweeps plenty
                const dz = 1.6 * (s / flatRows[i].d - z[i]);
                z[i] += dz;
                step = Math.max(step, Math.abs(dz));
            }
            moved = Math.max(moved, step);
            if (step < 1e-10) break;
        }
        if (moved < 1e-8) break;
    }
    return { corners, xy, creased, film: z, tris, hold, creases, creasedArea: area(xy, creased, tris), filmArea: area(xy, z, tris) };
}
