// Verification for the roof on four families and its dual — DUAL-ROOF.md, "One page, three grids".
//
//   node tools/tetraroof.mjs

import { pentaPatch, LEVEL4 } from "../dist/pentapatch.js";
import { dualRoof } from "../dist/dualroof.js";
import { growth } from "../dist/growth.js";
import { solveFilm } from "../dist/film.js";

let bad = 0;
const fail = (m) => { bad++; if (bad < 25) console.log(`  x ${m}`); };
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), len = (a) => Math.hypot(...a);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const v = [0, 1, 2, 3].map((j) => [Math.cos((j * Math.PI) / 4), Math.sin((j * Math.PI) / 4)]);
for (const k of [0, 1]) if (Math.abs(LEVEL4.reduce((s, h, j) => s + h * v[j][k], 0)) > 1e-12) fail("LEVEL4 leans");

const PATCHES = { "1/2": [0.5, 0.5, 0.5, 0.5], "1/3": Array(4).fill(1 / 3), "1/4": Array(4).fill(0.25), generic: [0.13, 0.27, -0.31, 0.44] };
for (const [name, gamma] of Object.entries(PATCHES)) for (const [kind, o] of [["level", { climbs: LEVEL4 }], ["lean", {}]]) {
    const at = `P4(${name}) ${kind}`, d = pentaPatch({ gamma, radius: 14, ...o }), D = dualRoof(d, 4);
    if (d.singular) fail(`${at}: ${d.singular} concurrences`);
    const edges = new Set();
    for (const f of d.faces) { const p = f.vids.map((x) => d.point(x)); edges.add(len(sub(p[1], p[0])).toFixed(6)); edges.add(len(sub(p[3], p[0])).toFixed(6)); if (len(sub(sub(p[0], p[1]), sub(p[3], p[2]))) > 1e-9) fail(`${at}: a tile does not close`); }
    if (edges.size !== (kind === "level" ? 2 : 1)) fail(`${at}: ${edges.size} edge lengths`);
    // the least squares plane through the centers: its slope is the lean
    let S = [0, 0, 0, 0, 0]; for (const [x, y, z] of D.centers) S = [S[0] + x * x, S[1] + x * y, S[2] + y * y, S[3] + x * z, S[4] + y * z];
    const det = S[0] * S[2] - S[1] * S[1], lean = (Math.atan(Math.hypot((S[3] * S[2] - S[4] * S[1]) / det, (S[4] * S[0] - S[3] * S[1]) / det)) * 180) / Math.PI;
    if (Math.abs(lean - (kind === "level" ? 0 : 33.16)) > 1) fail(`${at}: leans ${lean.toFixed(2)}°`);
    const sides = new Map(), used = new Set(), same = new Map(), bent = new Map(); let flat = 0;
    for (const f of D.faces) {
        const n = f.corners.length, c = f.corners.map((i) => D.centers[i]);
        if (f.flat) flat++; else bent.set(f.key, f);
        if (n < 5 && !f.flat) fail(`${at}: a bent ${n}-gon`);
        f.corners.forEach((a, i) => { used.add(a); const b = f.corners[(i + 1) % n], k = a < b ? `${a}|${b}` : `${b}|${a}`; sides.set(k, (sides.get(k) ?? 0) + 1); });
        for (const p of f.panels) { const q = p.map((i) => c[i]), N = cross(sub(q[1], q[0]), sub(q[2], q[0])); if (N[2] <= 0) fail(`${at}: a panel faces down`); for (const x of q.slice(3)) if (Math.abs(dot(sub(x, q[0]), N)) > 1e-7) fail(`${at}: a panel is not flat`); }
        // one key, one shape: the distances between corners, in the shared order
        const o2 = f.order.map((i) => c[i]), sig = o2.flatMap((p, i) => o2.slice(i + 1).map((q) => len(sub(p, q)))), had = same.get(f.key);
        if (!had) same.set(f.key, sig); else if (sig.some((x, i) => Math.abs(x - had[i]) > 1e-3)) fail(`${at}: faces with key ${f.key} differ`);
    }
    if ([...sides.values()].some((x) => x > 2)) fail(`${at}: a side in three faces`);
    const euler = used.size - sides.size + D.faces.length; if (euler !== 1) fail(`${at}: V − E + F = ${euler}`);
    let far = 0; D.centers.forEach((c, i) => { far = Math.max(far, Math.hypot(c[0] - d.from[i][0], c[1] - d.from[i][1])); });
    if (far > 1.5) fail(`${at}: a crossing travels ${far.toFixed(2)}`);
    for (const g of [0, 0.25, 0.5, 0.75, 1]) { const G = growth(d, D, g, 1); for (const f of D.faces) { const q = f.corners.map((c) => G.centers[c]); if (q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0) < -1e-9) fail(`${at}: a face turns over at grow ${g}`); } }
    for (const f of bent.values()) { const back = f.order.map((_, i) => f.order.indexOf(i)), F = solveFilm(f.order.map((i) => D.centers[f.corners[i]]), f.panels.map((p) => p.map((i) => back[i])), 5); if (F.filmArea > F.creasedArea + 1e-9) fail(`${at}: a film larger than its face`); }
    console.log(`${at.padEnd(20)} ${d.faces.length} tiles, ${D.faces.length} faces, ${(100 * flat / D.faces.length).toFixed(0)}% flat, ${same.size} kinds (${bent.size} bent), lean ${lean.toFixed(1)}°, farthest trip ${far.toFixed(2)}`);
}
console.log(bad ? `\n${bad} problem${bad > 1 ? "s" : ""}` : "\nall checks passed");
process.exit(bad ? 1 : 0);
