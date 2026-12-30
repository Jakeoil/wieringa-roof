// Verification for src/growth.ts — both roofs on their way from the grid.
//
//   node tools/growth.mjs

import { pentaPatch } from "../dist/pentapatch.js";
import { dualRoof } from "../dist/dualroof.js";
import { growth, strands } from "../dist/growth.js";
import { solveFilm } from "../dist/film.js";

let bad = 0;
const fail = (m) => { bad++; if (bad < 20) console.log(`  x ${m}`); };
const len = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
const PATCHES = {
    sun: Array(5).fill(0.2), star: Array(5).fill(0.4), "sun*": Array(5).fill(0.1),
    flower: Array(5).fill(0.5), generic: [0.13, 0.27, -0.31, 0.44, 0.47], random: [0.11, 0.52, -0.23, 0.38, 0.09],
};

for (const [name, gamma] of Object.entries(PATCHES)) {
    const d = pentaPatch({ gamma, radius: 9 }), D = dualRoof(d);
    // full: exactly the two roofs that were there before
    const full = growth(d, D, 1, 1);
    d.faces.forEach((f, i) => {
        if (len(full.centers[i], D.centers[i]) > 1e-12) fail(`${name}: center ${i} moved`);
        full.tile(i).forEach((p, k) => { if (len(p, d.point(f.vids[k])) > 1e-12) fail(`${name}: tile ${i} moved`); });
        f.vids.forEach((v) => { if (len(full.vertex(v), d.point(v)) > 1e-9) fail(`${name}: vertex ${v} moved`); });
    });
    // none: rhombs are dots, and every stick lies along its own family's gridline
    const zero = growth(d, D, 0, 1);
    let slant = 0;
    D.edges.forEach(([a, b], e) => {
        const p = zero.centers[a], q = zero.centers[b], t = (D.families[e] * 2 * Math.PI) / 5, l = len(p, q);
        slant = Math.max(slant, Math.abs((q[0] - p[0]) * Math.cos(t) + (q[1] - p[1]) * Math.sin(t)));
    });
    if (slant > 1e-9) fail(`${name}: a K-region's side is ${slant} off its gridline`);
    if (zero.centers.some((c) => c[2] !== 0)) fail(`${name}: the grid is not flat`);
    d.faces.forEach((_, i) => { if (zero.tile(i).some((p) => len(p, zero.centers[i]) > 1e-12)) fail(`${name}: rhomb ${i} is not a dot`); });
    // the grid lies over the tiling: no systematic slide between them
    let sx = 0, sy = 0, far = 0;
    D.centers.forEach((c, i) => { const x = c[0] - d.from[i][0], y = c[1] - d.from[i][1]; sx += x; sy += y; far = Math.max(far, Math.hypot(x, y)); });
    const drift = Math.hypot(sx, sy) / D.centers.length;
    if (drift > 0.05) fail(`${name}: tiling drifts ${drift.toFixed(3)} from the grid`);

    // on the way: no dual face, nor any panel of it, turns over
    let least = Infinity;
    for (const g of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
        const G = growth(d, D, g, 1);
        for (const f of D.faces) for (const p of f.panels) for (let q = 1; q + 1 < p.length; q++) {
            const [a, b, c] = [p[0], p[q], p[q + 1]].map((i) => G.centers[f.corners[i]]);
            const area = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
            least = Math.min(least, area);
            if (area < -1e-9) fail(`${name}: a ${f.kind} turns over at grow ${g}, area ${area.toFixed(4)}`);
        }
        // the rhombs' route: a tile's strand passes through its center, and the three
        // pieces between two crossings add up to the dual's stick
        const S = strands(d, G), on = new Map();
        let k = 0;
        d.faces.forEach((f, i) => { for (const s of f.dirs) on.set(`${i}|${s}`, 0); });
        for (const s of S) {
            const m = s.a.map((x, i) => (x + s.b[i]) / 2);
            if (D.centers.length > k && s.family === d.faces[k].dirs[on.get("n") ?? 0]) {
                if (len(m, G.centers[k]) < 1e-9) { const n = on.get("n") ?? 0; on.set("n", 1 - n); if (n) k++; }
            }
        }
        if (k !== d.faces.length) fail(`${name}: only ${k} of ${d.faces.length} rhombs have both strands at grow ${g}`);
        const mids = (i) => { const t = G.tile(i); return t.map((p, j) => p.map((x, q) => (x + t[(j + 1) % 4][q]) / 2)); };
        D.edges.forEach(([a, b], e) => {
            const A = d.faces[a].vids, B = d.faces[b].vids;
            const side = (v, w) => v.findIndex((x, i) => w.includes(x) && w.includes(v[(i + 1) % 4]));
            const i = side(A, B), j = side(B, A);
            if (d.faces[a].dirs[i % 2] !== D.families[e]) fail(`${name}: strand and stick disagree on a family`);
            const gap = len(mids(a)[i], mids(b)[j]);
            const want = (1 - g) * len(zero.centers[a], zero.centers[b]);
            if (Math.abs(gap - want) > 1e-9) fail(`${name}: gap ${gap}, expected ${want} at grow ${g}`);
        });
    }
    console.log(`${name.padEnd(8)} ${String(d.faces.length).padStart(4)} rhombs  ${String(D.faces.length).padStart(4)} faces  farthest trip ${far.toFixed(3)}  drift ${drift.toFixed(3)}  least panel ${least.toExponential(1)}`);

    // the film's mesh can be rebuilt from its corners alone
    const f = D.faces.find((x) => !x.flat);
    if (f) {
        const back = f.order.map((_, i) => f.order.indexOf(i)), C = f.order.map((i) => D.centers[f.corners[i]]);
        const F = solveFilm(C, f.panels.map((p) => p.map((i) => back[i])), 6);
        F.hold.forEach(({ of, by }, i) => {
            const p = [0, 1, 2].map((k) => of.reduce((s, c, q) => s + C[c][k] * by[q], 0));
            if (len(p, [...F.xy[i], F.creased[i]]) > 1e-9) fail(`${name}: mesh point ${i} is not held`);
        });
    }
}
console.log(bad ? `\n${bad} problem${bad > 1 ? "s" : ""}` : "\nall checks passed");
process.exit(bad ? 1 : 0);
