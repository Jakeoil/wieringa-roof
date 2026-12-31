// Verification for src/zonohedra.ts — the grids' solids, and what ρ and σ have to do with them.
//
//   node tools/zonohedra.mjs

import { polarZonohedron, axisPoint, diagonalRatio, uniteAt, squareAt, centerBy, layerRadius, dissect, sumName, nameOf, RHO, SIGMA, PHI } from "../dist/zonohedra.js";
import { pentaPatch, RISES } from "../dist/pentapatch.js";

let bad = 0;
const near = (a, b, m) => { if (!(Math.abs(a - b) < 1e-9)) { bad++; console.log(`  x ${m}: ${a}, expected ${b}`); } };
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), len = (a) => Math.hypot(...a);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mid = (f) => [0, 1, 2].map((k) => f.corners.reduce((s, p) => s + p[k], 0) / 4);
const normal = (f) => { const N = cross(sub(f.corners[1], f.corners[0]), sub(f.corners[3], f.corners[0])); return N.map((x) => x / len(N)); };

/** closed, flat, convex, unit steps; and the normals meet where axisPoint says */
function solid(n, h, t) {
    const F = polarZonohedron(n, h, t), name = `n ${n}, h ${h.toFixed(4)}, t ${t.toFixed(4)}`;
    near(F.length, n * (n - 1) + (t > 0 ? 2 * n : 0), `${name}: faces`);
    const sides = new Map(), pts = new Set(), key = (p) => p.map((x) => Math.round(x * 1e6) + 0).join();
    const all = F.flatMap((f) => f.corners);
    for (const f of F) {
        const N = normal(f), c = mid(f), out = Math.sign(dot(N, c));
        near(dot(N, sub(f.corners[2], f.corners[0])), 0, `${name}: ring ${f.ring} flat`);
        for (const p of all) if (out * dot(N, sub(p, c)) > 1e-9) { bad++; console.log(`  x ${name}: not convex at ring ${f.ring}`); break; }
        f.corners.forEach((p, i) => { const a = key(p), b = key(f.corners[(i + 1) % 4]), k = a < b ? `${a}|${b}` : `${b}|${a}`; pts.add(a); sides.set(k, (sides.get(k) ?? 0) + 1); });
        const s = -(c[0] * N[0] + c[1] * N[1]) / (N[0] ** 2 + N[1] ** 2), hit = c.map((x, i) => x + s * N[i]);
        near(Math.hypot(hit[0], hit[1]), 0, `${name}: ring ${f.ring} normal reaches the axis`);
        near(hit[2], axisPoint(n, h, f.ring, t), `${name}: ring ${f.ring} axis point`);
    }
    if ([...sides.values()].some((v) => v !== 2)) { bad++; console.log(`  x ${name}: not closed`); }
    near(pts.size - sides.size + F.length, 2, `${name}: Euler`);
    return F;
}

const low = uniteAt(7, 1, 3), high = uniteAt(7, 2, 3);
near(low, 1 / (2 * Math.sqrt(RHO)), "low is 1/(2√ρ)");
near(high, Math.sqrt(SIGMA) / 2, "high is √σ/2");
near(squareAt(7, 2), 1 / Math.sqrt(2 * SIGMA), "shape 2 is a square at 1/√(2σ)");
near(squareAt(7, 3), Math.sqrt(RHO / 2), "shape 3 is a square at √(ρ/2)");
near(uniteAt(5, 1, 2), 0.5, "the pentagrid's is 1/2");
near(low, RISES.low, "the roof's low rise"); near(high, RISES.high, "the roof's high rise");
if (!Number.isNaN(uniteAt(7, 1, 2))) { bad++; console.log("  x shapes 1 and 2 can be united"); }
near(diagonalRatio(7, low, 1), SIGMA, "low, shape 1"); near(diagonalRatio(7, low, 3), 1 / SIGMA, "low, shape 3");
near(diagonalRatio(7, high, 2), SIGMA / RHO, "high, shape 2"); near(diagonalRatio(7, high, 3), RHO / SIGMA, "high, shape 3");
near(diagonalRatio(5, 0.5, 1), PHI, "golden");
[1, RHO, SIGMA, SIGMA, RHO, 1].forEach((r, i) => near(layerRadius(7, i + 1), r, `layer ${i + 1}`));

for (const h of [0.2, low, 0.5, high, 1.1]) for (const t of [0, 0.4]) solid(7, h, t);
solid(5, 0.5, 0);

// five: the triacontahedron, every normal through its center and every face as far out
const RT = solid(5, 0.5, Math.sqrt(5) / 2);
near(centerBy(5, 0.5, 1), Math.sqrt(5) / 2, "the triacontahedron's axis generator is one edge");
for (const f of RT) { near(axisPoint(5, 0.5, f.ring, Math.sqrt(5) / 2), 0, "RT normals"); near(len(mid(f)), len(mid(RT[0])), "RT insphere"); }

// seven at high: rings 2 and 3 share a point, and the axis generator can center it
near(axisPoint(7, high, 2), axisPoint(7, high, 3), "rings 2 and 3 meet");
const t = centerBy(7, high, 2), B = solid(7, high, t), dist = (r) => len(mid(B.find((f) => f.ring === r)));
near(dist(2), dist(3), "rings 2 and 3 touch one sphere");
console.log(`seven at √σ/2 with axis ${t.toFixed(4)}: ${B.filter((f) => Math.abs(axisPoint(7, high, f.ring, t)) < 1e-9).length} of ${B.length} normals through the center; distance ring 1 ${dist(1).toFixed(4)}, rings 2 and 3 ${dist(2).toFixed(4)}, belt ${dist(0).toFixed(4)}; ring 1 misses by ${axisPoint(7, high, 1, t).toFixed(4)}`);
// rings 1 and 2 never do: their gap h + 0.2005/h has a least value
let gap = Infinity;
for (let h = 0.01; h < 5; h += 0.001) gap = Math.min(gap, Math.abs(axisPoint(7, h, 1) - axisPoint(7, h, 2)));
near(Math.round(gap * 1e4), 8955, "least gap between rings 1 and 2, in ten-thousandths");

// the star at the middle of the tiling is the solid's own cap: same corners, same layers
const d = pentaPatch({ gamma: Array(7).fill(1 / 7), radius: 5, rise: high }), u = Math.hypot(1, high);
const pole = [...new Set(d.faces.flatMap((f) => f.vids))].find((v) => Math.hypot(d.P[v][0], d.P[v][1]) < 1e-9), O = d.P[pole];
const roofKeys = new Set(d.faces.map((f) => f.vids.map((v) => sub(d.P[v], O).map((x) => Math.round(x * u * 1e5) + 0).join()).sort().join("|")));
for (const turn of [1, -1]) {
    const top = polarZonohedron(7, high), P = top[0].corners[0];
    const n = top.filter((f) => f.ring <= 3 && roofKeys.has(f.corners.map((p) => [turn * (p[0] - P[0]), turn * (p[1] - P[1]), p[2] - P[2]].map((x) => Math.round(x * 1e5) + 0).join()).sort().join("|"))).length;
    const more = top.filter((f) => f.ring === 4 && roofKeys.has(f.corners.map((p) => [turn * (p[0] - P[0]), turn * (p[1] - P[1]), p[2] - P[2]].map((x) => Math.round(x * 1e5) + 0).join()).sort().join("|"))).length;
    if (n) console.log(`the tiling's star at index ${d.indexAt(pole)} holds ${n} of the cap's 21 rhombs, and ${more} of the next ring`);
    if (n && n !== 21) { bad++; console.log("  x not the whole cap"); }
    if (turn === -1 && !roofKeys.size) bad++;
}
// cutting them up: one cell per three generators, filling the solid exactly once
let seed = 7;
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const det = (a, b, c) => dot(a, cross(b, c));
for (const [n, h, t] of [[5, 0.5, 0], [5, 0.5, Math.sqrt(5) / 2], [7, low, 0], [7, high, 0], [7, 1.1, 0], [7, high, centerBy(7, high, 2)]]) {
    const C = dissect(n, h, t), N = n + (t > 0 ? 1 : 0), name = `cut n ${n}, h ${h.toFixed(3)}, t ${t.toFixed(3)}`;
    near(C.length, (N * (N - 1) * (N - 2)) / 6, `${name}: cells`);
    const planes = polarZonohedron(n, h, t).map((f) => { const m = normal(f), s = Math.sign(dot(m, f.corners[0])); return [m.map((x) => x * s), dot(m, f.corners[0]) * s]; });
    for (const c of C) for (const f of c.faces) for (const p of f.corners) if (planes.some(([m, d]) => dot(m, p) > d + 1e-9)) { bad++; console.log(`  x ${name}: a cell sticks out`); }
    let tested = 0, wrong = 0;
    while (tested < 1500) {
        const p = [5 * (rnd() - 0.5), 5 * (rnd() - 0.5), (n * h + t) * (rnd() - 0.5)];
        if (planes.some(([m, d]) => dot(m, p) > d - 1e-6)) continue;
        tested++;
        const hits = C.filter(({ at, edges: [a, b, c] }) => { const q = sub(p, at), D = det(a, b, c); return [det(q, b, c), det(a, q, c), det(a, b, q)].every((x) => x / D > 0 && x / D < 1); });
        if (hits.length !== 1) wrong++;
    }
    near(wrong, 0, `${name}: points not in exactly one cell`);
    const kinds = new Map();
    for (const c of C) kinds.set(c.kind, [(kinds.get(c.kind)?.[0] ?? 0) + 1, c.volume]);
    console.log(`${name}: ${C.length} cells — ${[...kinds].sort((a, b) => a[1][1] - b[1][1]).map(([k, [m, v]]) => `${m} of ${k} at ${sumName(n, v) || nameOf(v) || v.toFixed(4)}`).join(", ")}`);
}
// ── the rise in n-ths: three facts at once ─────────────────────────
{
    const Z = await import("../dist/zonohedra.js"), { pentaPatch } = await import("../dist/pentapatch.js");
    const say = (m) => fail(m), len3 = (a) => Math.hypot(...a), d3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    if (Math.abs(Z.nthsRise(5) - 0.5) > 1e-12) say("the n-ths rise is not 1/2 for five");
    if (Math.abs(Z.centerBy(7, 0.5, 3) - (Z.RHO - 0.5)) > 1e-12) say("at rise 1/2 ring 3 is not centered by ρ − 1/2");
    for (const n of [5, 7]) {
        const h = Z.nthsRise(n), t = Z.edgeAt(h), m = (n - 1) / 2;
        if (Math.abs(Z.centerBy(n, h, m) - t) > 1e-12) say(`${n}: one edge does not center the middle ring`);
        if (Z.wallShape(n, h, t) !== m) say(`${n}: the walls are not rhomb ${m}`);
        for (const other of [h - 0.01, h + 0.01]) if (Z.wallShape(n, other, Z.edgeAt(other))) say(`${n}: walls match off the rise`);
        // through the center, and how far out: every face's normal and plane, from its corners
        const out = [];
        for (const f of Z.polarZonohedron(n, h, t)) {
            const [a, b, , d] = f.corners, u = b.map((x, i) => x - a[i]), v = d.map((x, i) => x - a[i]);
            const N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], mid = [0, 1, 2].map((i) => f.corners.reduce((s, p) => s + p[i], 0) / 4);
            const off = len3([mid[1] * N[2] - mid[2] * N[1], mid[2] * N[0] - mid[0] * N[2], mid[0] * N[1] - mid[1] * N[0]]) / len3(N);
            const angle = Math.abs(d3(u, v)) / len3(u) / len3(v);
            if (off < 1e-9) out.push(`${(Math.abs(d3(mid, N)) / len3(N)).toFixed(6)} ${angle.toFixed(6)}`);
        }
        const kinds = new Map(); for (const o of out) kinds.set(o, (kinds.get(o) ?? 0) + 1);
        if (out.length !== (n === 5 ? 30 : 28)) say(`${n}: ${out.length} normals through the center`);
        if (new Set(out.map((o) => o.split(" ")[1])).size !== 1) say(`${n}: the centered faces are not one rhomb`);
        console.log(`n = ${n} at the n-ths rise with an axis of one edge: centered faces by distance and cosine: ${[...kinds].map(([k, c]) => `${c} at ${k}`).join(", ")}`);
        const R = Z.rosette(n, h); if (Math.abs(R.angle - 360 / n) > 1e-9) say(`${n}: the rosette does not close`);
        R.cells.forEach((c, i) => { const next = R.cells[(i + 1) % n]; if (len3(c.edges[1].map((x, k) => x - next.edges[0][k])) > 1e-9) say(`${n}: rosette cells ${i} do not meet`); if (c.edges.some((e) => Math.abs(len3(e) - t) > 1e-9)) say(`${n}: a rosette edge is the wrong length`); });
        const d = pentaPatch({ gamma: Array(n).fill(1 / n), radius: 5 }), [p, q] = d.faces[0].vids.map((v) => d.point(v)), unit = Math.hypot(p[0] - q[0], p[1] - q[1]);
        const S = Z.slab(d.faces.map((f) => ({ shape: d.shape[f.id], corners: f.vids.map((v) => { const w = d.point(v); return [w[0] / unit, w[1] / unit, d.indexAt(v) * h]; }) })), t);
        const cos = (a, b) => Math.abs(d3(a, b)) / len3(a) / len3(b), roof = new Set(S.map((c) => cos(c.edges[0], c.edges[1]).toFixed(6)));
        for (const c of S) for (const e of [0, 1]) if (!roof.has(cos(c.edges[e], c.edges[2]).toFixed(6))) say(`${n}: a slab wall is no rhomb of the roof`);
        const same = S.filter((c) => new Set([cos(c.edges[0], c.edges[1]), cos(c.edges[0], c.edges[2]), cos(c.edges[1], c.edges[2])].map((x) => x.toFixed(6))).size === 1);
        if (new Set(same.map((c) => c.kind)).size !== (n === 5 ? 2 : 1)) say(`${n}: the wrong slab pieces have all faces alike`);
        console.log(`  slab: ${S.length} cells, ${same.length} with six faces alike (${[...new Set(same.map((c) => c.kind))].join(", ")})`);
    }
}

console.log(bad ? `\n${bad} problem${bad > 1 ? "s" : ""}` : "\nall checks passed");
process.exit(bad ? 1 : 0);
