// Verification for the heptagrid's roof and its dual — DUAL-ROOF.md, "Heptagrid".
//
//   node tools/heptaroof.mjs

import { pentaPatch, RISES } from "../dist/pentapatch.js";
import { nthsRise } from "../dist/zonohedra.js";
import { dualRoof } from "../dist/dualroof.js";
import { growth } from "../dist/growth.js";
import { solveFilm } from "../dist/film.js";

let bad = 0;
const fail = (m) => { bad++; if (bad < 25) console.log(`  x ${m}`); };
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), len = (a) => Math.hypot(...a);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const deg = (r) => (r * 180) / Math.PI;

// ── the three rhombs, and the heights that unite two of them ──
const acute = (c, h) => { const k = (Math.cos((2 * Math.PI * c) / 7) + h * h) / (1 + h * h); return deg(Math.acos(Math.abs(k))); };
console.log("rise            shape 1   shape 2   shape 3   (smaller angle)");
for (const [n, h] of [["flat", 0], ["low", RISES.low], ["square 2", Math.sqrt(-Math.cos((4 * Math.PI) / 7))], ["pentagrid's 1/2", 0.5], ["sevenths", nthsRise(7)], ["high", RISES.high]]) {
    console.log(`${n.padEnd(16)}${[1, 2, 3].map((c) => acute(c, h).toFixed(2).padStart(6)).join("    ")}   h = ${h.toFixed(4)}`);
}
if (Math.abs(acute(1, RISES.low) - acute(3, RISES.low)) > 1e-9) fail("low does not unite 1 and 3");
if (Math.abs(acute(2, RISES.high) - acute(3, RISES.high)) > 1e-9) fail("high does not unite 2 and 3");

const all = (x) => Array(7).fill(x);
const PATCHES = { "1/7": all(1 / 7), "2/7": all(2 / 7), "3/7": all(3 / 7), "1/14": all(1 / 14), "1/2": all(0.5), generic: [0.13, 0.27, -0.31, 0.44, 0.47, -0.12, 0.23] };
console.log("\npatch      Σγ  rhombs 1/2/3       faces  index  terraces  flat  kinds of face  bent kinds  most sides  most panels   ms");
for (const [name, gamma] of Object.entries(PATCHES)) {
    const t0 = performance.now();
    const d = pentaPatch({ gamma, radius: 16 }), D = dualRoof(d, 7);
    const ms = performance.now() - t0;
    const sum = gamma.reduce((a, b) => a + b, 0), whole = Math.abs(sum - Math.round(sum)) < 1e-9;
    if (d.singular) fail(`${name}: ${d.singular} concurrences`);
    if (d.idxLo < 1 || d.idxHi > (whole ? 6 : 7)) fail(`${name}: index ${d.idxLo} to ${d.idxHi}`);
    // the outer levels are rare: at 1/2 the nearest is 24 edges out, and is counted below
    if (whole ? D.terraces !== 4 : D.terraces > 5) fail(`${name}: ${D.terraces} terraces`);
    // every rhomb has unit edges and its own shape's angle
    d.faces.forEach((f, i) => {
        const p = f.vids.map((v) => d.point(v)), u = sub(p[1], p[0]), v = sub(p[3], p[0]);
        if (Math.abs(len(u) - 1) > 1e-9 || Math.abs(len(v) - 1) > 1e-9) fail(`${name}: rhomb ${i} edge ${len(u)}`);
        if (Math.abs(deg(Math.acos(Math.abs(dot(u, v)))) - acute(d.shape[i], nthsRise(7))) > 1e-6) fail(`${name}: rhomb ${i} is not shape ${d.shape[i]}`);
    });
    // one surface: V − E + F over the faces kept, and each side in at most two faces
    const sides = new Map(), used = new Set();
    let flat = 0, panels = 0, most = 0;
    const kinds = new Set(), bent = new Map(), dists = new Set();
    for (const f of D.faces) {
        const n = f.corners.length;
        most = Math.max(most, n);
        kinds.add(f.key);
        if (f.flat) flat++; else { panels = Math.max(panels, f.panels.length); if (!bent.has(f.key)) bent.set(f.key, f); }
        f.corners.forEach((c, i) => { used.add(c); const e = f.corners[(i + 1) % n], k = c < e ? `${c}|${e}` : `${e}|${c}`; sides.set(k, (sides.get(k) ?? 0) + 1); dists.add(len(sub(D.centers[c], D.centers[e])).toFixed(6)); });
        for (const p of f.panels) {
            const q = p.map((i) => D.centers[f.corners[i]]);
            const N = cross(sub(q[1], q[0]), sub(q[2], q[0]));
            if (N[2] <= 0) fail(`${name}: a panel of a ${f.kind} faces down`);
            for (const x of q.slice(3)) if (Math.abs(dot(sub(x, q[0]), N)) > 1e-7) fail(`${name}: a panel of a ${f.kind} is not flat`);
        }
    }
    if ([...sides.values()].some((v) => v > 2)) fail(`${name}: a side in three faces`);
    if (sides.size !== D.edges.length) fail(`${name}: ${D.edges.length} edges, ${sides.size} sides`);
    const euler = used.size - sides.size + D.faces.length;
    if (euler !== 1) fail(`${name}: V − E + F = ${euler}, not one disc`);
    const n = [1, 2, 3].map((s) => d.shape.filter((x) => x === s).length);
    console.log(`${name.padEnd(9)} ${sum.toFixed(2)}  ${n.join("/").padEnd(16)} ${String(D.faces.length).padStart(6)}  ${d.idxLo}–${d.idxHi}  ${String(D.terraces).padStart(6)}  ${(100 * flat / D.faces.length).toFixed(0).padStart(6)}%  ${String(kinds.size).padStart(8)}  ${String(bent.size).padStart(12)}  ${String(most).padStart(9)}  ${String(panels).padStart(10)}  ${ms.toFixed(0).padStart(6)}`);
    if (name === "1/7") console.log(`          stick lengths ${[...dists].sort().join(" ")}`);

    // growing: starts as the grid, ends as the roof, and nothing turns over
    const slant = Math.max(...growth(d, D, 0, 0).centers.length ? D.edges.map(([a, b], e) => { const t = (D.families[e] * 2 * Math.PI) / 7; return Math.abs((d.from[b][0] - d.from[a][0]) * Math.cos(t) + (d.from[b][1] - d.from[a][1]) * Math.sin(t)); }) : [0]);
    if (slant > 1e-9) fail(`${name}: a stick starts ${slant} off its gridline`);
    let far = 0;
    D.centers.forEach((c, i) => { far = Math.max(far, Math.hypot(c[0] - d.from[i][0], c[1] - d.from[i][1])); });
    for (const g of [0, 0.25, 0.5, 0.75, 1]) {
        const G = growth(d, D, g, 1);
        for (const f of D.faces) {
            const q = f.corners.map((c) => G.centers[c]);
            const area = q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0);
            if (area < -1e-9) fail(`${name}: a ${f.kind} turns over at grow ${g}`);
        }
    }
    // films: less area than creased, for every bent kind
    const t1 = performance.now();
    let least = Infinity;
    for (const f of bent.values()) {
        const back = f.order.map((_, i) => f.order.indexOf(i));
        const F = solveFilm(f.order.map((i) => D.centers[f.corners[i]]), f.panels.map((p) => p.map((i) => back[i])), 6);
        if (F.filmArea > F.creasedArea + 1e-9) fail(`${name}: a film larger than its creased face`);
        least = Math.min(least, 1 - F.filmArea / F.creasedArea);
    }
    console.log(`          farthest trip from the grid ${far.toFixed(2)}   ${bent.size} films in ${(performance.now() - t1).toFixed(0)} ms, saving at least ${(100 * least).toFixed(1)}%`);
}
const wide = dualRoof(pentaPatch({ gamma: all(0.5), radius: 30 }), 7);
if (wide.terraces !== 5) fail(`1/2 at radius 30: ${wide.terraces} terraces`);
// ── a roof at the rise in sevenths: its folds, measured on the roof ──
{
    const d = pentaPatch({ gamma: Array(7).fill(1 / 7), radius: 12, rise: nthsRise(7) }), at = new Map(), folds = new Map();
    for (const f of d.faces) f.vids.forEach((v, i) => { const w = f.vids[(i + 1) % 4], k = v < w ? `${v}|${w}` : `${w}|${v}`; at.set(k, [...(at.get(k) ?? []), f]); });
    for (const [k, two] of at) {
        if (two.length !== 2) continue;
        const [p, q] = k.split("|").map((v) => d.point(Number(v))), e = q.map((x, i) => x - p[i]), L2 = e.reduce((s, x) => s + x * x, 0);
        const away = two.map((f) => { const c = f.vids.map((v) => d.point(v)).reduce((s, r) => s.map((x, i) => x + r[i] / 4), [0, 0, 0]).map((x, i) => x - p[i]); const t = c.reduce((s, x, i) => s + x * e[i], 0) / L2; return c.map((x, i) => x - t * e[i]); });
        const g = (Math.acos(away[0].reduce((s, x, i) => s + x * away[1][i], 0) / Math.hypot(...away[0]) / Math.hypot(...away[1])) * 180) / Math.PI;
        const kind = two.every((f) => d.shape[f.id] !== 2) ? "without rhomb 2" : "with rhomb 2", s = (g * 7) / 180;
        if (kind === "without rhomb 2" && Math.abs(s - Math.round(s)) > 1e-6) fail(`a fold between rhombs 1 and 3 is ${g.toFixed(3)}°`);
        const key = `${kind}: ${g.toFixed(2)}°`; folds.set(key, (folds.get(key) ?? 0) + 1);
    }
    console.log(`folds at the rise in sevenths — ${[...folds].sort().map(([k, n]) => `${k} ×${n}`).join(", ")}`);
}

console.log(bad ? `\n${bad} problem${bad > 1 ? "s" : ""}` : "\nall checks passed");
process.exit(bad ? 1 : 0);
