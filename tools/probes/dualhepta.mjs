// The dual roof on seven families instead of five: how much of it is flat? DUAL-ROOF.md.
//
//   node tools/probes/dualhepta.mjs
//
// Every generator rises by the same h. Flatness does not depend on h, which only
// stretches the picture vertically, so h = 1 here.
import { makeDirections, collectRhombs } from "../../vendor/pentagrid/lib/grow.js";
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
for (const [n, name, g] of [[5, "1/5 each", 1 / 5], [7, "1/7 each", 1 / 7], [7, "2/7 each", 2 / 7], [7, "3/7 each", 3 / 7], [7, "1/14 each", 1 / 14], [7, "1/2 each", 1 / 2]]) {
    const dirs = makeDirections(false, n), T = collectRhombs({ n, directions: dirs, gamma: Array(n).fill(g) }, { xMin: -22, xMax: 22, yMin: -22, yMax: 22 }, {});
    const at = new Map();
    for (const t of T) { const k = `${Math.round(t.x0 * 1e6)},${Math.round(t.y0 * 1e6)}`; at.set(k, (at.get(k) ?? 0) + 1); }
    const conc = [...at.values()].filter((v) => v > 1).length;
    const V = new Map(), levels = new Set(), index = new Set(), shapes = new Set();
    for (const t of T) {
        const z = t.kTuples.map((K) => K.reduce((a, b) => a + b, 0));
        const c = [0, 1].map((i) => t.vertices.reduce((a, v) => a + v[i], 0) / 4).concat(z.reduce((a, b) => a + b, 0) / 4);
        levels.add(Math.round(c[2]));
        t.vertices.forEach((p, i) => {
            const u = sub(t.vertices[(i + 1) % 4], p), v = sub(t.vertices[(i + 3) % 4], p), ang = Math.acos(dot(u, v)) / Math.PI;
            shapes.add(Math.min(ang, 1 - ang).toFixed(4)); index.add(z[i]);
            const k = t.kTuples[i].join(); if (!V.has(k)) V.set(k, []);
            V.get(k).push({ c, ang, th: Math.atan2(c[1] - p[1], c[0] - p[0]) });
        });
    }
    let faces = 0, flat = 0, most = 0; const stars = new Set();
    for (const f of V.values()) {
        if (Math.abs(f.reduce((s, x) => s + x.ang, 0) - 2) > 1e-6) continue;
        f.sort((a, b) => a.th - b.th);
        const c = f.map((x) => x.c), m = [0, 1, 2].map((i) => c.reduce((a, p) => a + p[i], 0) / c.length);
        let N = [0, 0, 0]; c.forEach((p, i) => { const x = cross(sub(p, m), sub(c[(i + 1) % c.length], m)); N = N.map((v, k) => v + x[k]); });
        N = N.map((v, _, a) => v / Math.hypot(...a));
        faces++; most = Math.max(most, c.length); if (c.every((p) => Math.abs(dot(sub(p, m), N)) < 1e-8)) flat++;
        const code = f.map((x) => Math.round(x.ang * n)); let b = null;
        for (const z of [code, [...code].reverse()]) for (let i = 0; i < z.length; i++) { const q = [...z.slice(i), ...z.slice(0, i)].join(""); if (!b || q < b) b = q; }
        stars.add(b);
    }
    console.log(`n=${n} ${name.padEnd(10)} concurrences ${String(conc).padStart(3)}  rhomb shapes ${shapes.size}  index levels ${index.size}  terraces ${levels.size}  vertex stars ${String(stars.size).padStart(3)}  most sides ${most}  flat ${(100 * flat / faces).toFixed(0)}% of ${faces}`);
}
