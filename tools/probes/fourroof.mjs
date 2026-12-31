// What a roof on four families can be. DUAL-ROOF.md
//
//   node tools/probes/fourroof.mjs
//
// The four directions do not add to zero, so a roof whose every step climbs the same leans.
// A level one needs unequal climbs. Both are built here on P_4(1/2), and their duals measured.
import { makeDirections, collectRhombs } from "../../vendor/pentagrid/lib/grow.js";
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(...a);
const n = 4, dirs = makeDirections(false, n), T = collectRhombs({ n, directions: dirs, gamma: Array(n).fill(0.5) }, { xMin: -14, xMax: 14, yMin: -14, yMax: 14 }, {});
const seen = new Map(); for (const t of T) { const k = `${t.x0.toFixed(6)},${t.y0.toFixed(6)}`; seen.set(k, (seen.get(k) ?? 0) + 1); }
console.log(`P_4(1/2): ${T.length} tiles, ${[...seen.values()].filter((v) => v > 1).length} concurrences, shapes ${new Set(T.map((t) => Math.min(t.k - t.j, n - t.k + t.j))).size}`);
const P = (a) => a * Math.PI;
const ROOFS = {
    "equal climb, + + + +": [1, 1, 1, 1].map((x) => x / 2), "equal climb, + − + −": [1, -1, 1, -1].map((x) => x / 2), "equal climb, + + − +": [1, 1, -1, 1].map((x) => x / 2), "equal climb, + − + +": [1, -1, 1, 1].map((x) => x / 2),
    "level, turn 0": [0, 1, 2, 3].map((j) => Math.cos(P(3 * j / 4)) / 2), "level, turn 1/8": [0, 1, 2, 3].map((j) => Math.cos(P(3 * j / 4 + 1 / 8)) / 2),
};
for (const [name, h] of Object.entries(ROOFS)) {
    const lean = Math.hypot(h.reduce((s, x, j) => s + x * dirs[j][0], 0), h.reduce((s, x, j) => s + x * dirs[j][1], 0)) / (n / 2);
    const V = new Map(), heights = new Set(), edges = new Set(h.map((x) => Math.hypot(1, x).toFixed(4)));
    const s = [h.reduce((q, x, j) => q + x * dirs[j][0], 0) / 2, h.reduce((q, x, j) => q + x * dirs[j][1], 0) / 2];
    let lo = Infinity, hi = -Infinity;
    for (const t of T) {
        const p = t.vertices.map((v, i) => [...v, dot(t.kTuples[i], h)]), c = [0, 1, 2].map((k) => p.reduce((a, v) => a + v[k], 0) / 4);
        heights.add(c[2].toFixed(5));
        p.forEach((v, i) => {
            const r = v[2] - s[0] * v[0] - s[1] * v[1]; lo = Math.min(lo, r); hi = Math.max(hi, r);
            const a = sub(t.vertices[(i + 1) % 4], t.vertices[i]), b = sub(t.vertices[(i + 3) % 4], t.vertices[i]), ang = Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) / Math.PI;
            const k = t.kTuples[i].join(); if (!V.has(k)) V.set(k, []); V.get(k).push({ c, ang, th: Math.atan2(c[1] - v[1], c[0] - v[0]) });
        });
    }
    let faces = 0, flat = 0; const kinds = new Map();
    for (const f of V.values()) {
        if (Math.abs(f.reduce((q, x) => q + x.ang, 0) - 2) > 1e-6) continue;
        f.sort((a, b) => a.th - b.th); faces++;
        const c = f.map((x) => x.c), N = cross(sub(c[1], c[0]), sub(c[2], c[0])), ok = c.every((p) => Math.abs(dot(sub(p, c[0]), N)) < 1e-8);
        if (ok) flat++;
        const k = c.length; const g = kinds.get(k) ?? [0, 0]; g[0]++; if (ok) g[1]++; kinds.set(k, g);
    }
    const deg = (x) => (Math.acos(Math.abs(x)) * 180) / Math.PI, E = dirs.map((d, j) => [...d, h[j]]), an = new Set();
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) an.add(deg(dot(E[i], E[j]) / len(E[i]) / len(E[j])).toFixed(2));
    console.log(`${name.padEnd(24)} lean ${(Math.atan(lean) * 180 / Math.PI).toFixed(2)}°  thickness ${(hi - lo).toFixed(3)}  edge lengths ${edges.size}  center heights ${heights.size}  face angles ${[...an].sort().join(" ")}  flat ${(100 * flat / faces).toFixed(0)}%  by sides ${[...kinds].sort((a, b) => a[0] - b[0]).map(([k, [m, q]]) => `${k}: ${q}/${m}`).join(", ")}`);
}
