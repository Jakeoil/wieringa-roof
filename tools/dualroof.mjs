// Verification for src/dualroof.ts — the roof made by joining rhomb centers.
//
//   node tools/dualroof.mjs
//
// Asserts the tables in DUAL-ROOF.md: which faces there are, that the flat ones are flat,
// that the bent ones crease into the panels named there, and that the whole thing is one
// surface. Run on reticulum patches and on the deflation's own, both ways up.

import { pentaPatch } from "../dist/pentapatch.js";
import { buildRoof } from "../dist/roofgeom.js";
import { dualRoof } from "../dist/dualroof.js";
import { solveFilm } from "../dist/film.js";
import { contours, dashes, MOUNTAIN, VALLEY } from "../dist/contour.js";
import * as G from "../dist/geometry.js";

let bad = 0;
const fail = (m) => { bad++; if (bad < 30) console.log(`  x ${m}`); };
const sub = (a, b) => a.map((x, i) => x - b[i]);
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(...a);
const deg = (r) => (r * 180) / Math.PI;

const S = Math.sqrt((1 - 1 / Math.sqrt(5)) / 2);
const L = Math.sqrt((1 + 1 / Math.sqrt(5)) / 2);
const PHI = (1 + Math.sqrt(5)) / 2;

/** angles in order round each panel, least reading, and the tilt off level */
const WANT = {
    star: [["108/108/108/108/108", 0]],
    boat: [["72/108/72/108", 0]],
    diamond: [["36/72/72", 0]],
    triangle: [["60/60/60", 37.377]],
    pentagon: [["108/108/108/108/108", 0]],
    five: [["72/72/108/108", 0], ["36/36/108", 63.435]],
    six: [["72/72/108/108", 0], ["60/60/120/120", 37.377]],
    seven: [["36/72/72", 0], ["60/60/120/120", 37.377], ["60/60/120/120", 37.377]],
};
const SHARE = { star: 4, boat: 9, diamond: 15, triangle: 38, pentagon: 2, five: 24, six: 3, seven: 6 };

const least = (a) => {
    let best = null;
    for (const c of [a, [...a].reverse()]) for (let i = 0; i < c.length; i++) {
        const r = [...c.slice(i), ...c.slice(0, i)];
        if (!best || r.some((x, k) => x !== best[k] && r.slice(0, k).every((y, m) => y === best[m]) && x < best[k])) best = r;
    }
    return best.join("/");
};
const areaXY = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0) / 2;

function check(name, d, { disc = true, shares = false, off = false } = {}) {
    const D = dualRoof(d);
    const count = {};
    let worst = 0;
    for (const f of D.faces) {
        count[f.kind] = (count[f.kind] ?? 0) + 1;
        const c = f.corners.map((i) => D.centers[i]), n = c.length;
        for (let i = 0; i < n; i++) {
            const l = len(sub(c[(i + 1) % n], c[i]));
            if (Math.min(Math.abs(l - S), Math.abs(l - L)) > 1e-9) fail(`${name}: a ${f.kind} has a side ${l}`);
        }
        const got = f.panels.map((p) => {
            const q = p.map((i) => c[i]), m = q.length;
            const N = q.reduce((s, a, i) => { const x = cross(sub(a, q[0]), sub(q[(i + 1) % m], q[0])); return s.map((v, k) => v + x[k]); }, [0, 0, 0]);
            const u = N.map((v) => v / len(N));
            if (u[2] <= 0) fail(`${name}: a ${f.kind} panel faces down`);
            for (const a of q) worst = Math.max(worst, Math.abs(dot(sub(a, q[0]), u)));
            const angles = q.map((a, i) => { const x = sub(q[(i + m - 1) % m], a), y = sub(q[(i + 1) % m], a); return Math.round(deg(Math.acos(dot(x, y) / len(x) / len(y)))); });
            return [least(angles), deg(Math.acos(Math.min(1, u[2])))];
        });
        got.sort((a, b) => a[1] - b[1]);
        const want = WANT[f.kind];
        if (off) { if (f.flat === ["five", "six", "seven", "eight", "nine"].includes(f.kind)) fail(`${name}: a ${f.kind} with ${f.corners.length} sides is ${f.flat ? "flat" : "bent"}`); }
        else if (got.length !== want.length || got.some(([a, t], i) => a !== want[i][0] || Math.abs(t - want[i][1]) > 1e-2))
            fail(`${name}: ${f.kind} creases to ${JSON.stringify(got)}`);
        const parts = f.panels.reduce((s, p) => s + areaXY(p.map((i) => c[i])), 0);
        if (Math.abs(parts - areaXY(c)) > 1e-9) fail(`${name}: ${f.kind} panels do not tile it`);
    }
    if (worst > 1e-9) fail(`${name}: a panel is out of plane by ${worst.toExponential(1)}`);

    // star, boat and diamond are the rhomb groups, and only they are
    if (!off) for (const f of D.faces) {
        const g = new Set(f.corners.map((i) => d.faces[i].group));
        const want = { star: "Pe5", boat: "Pe3", diamond: "Pe1" }[f.kind];
        if (want && (g.size !== 1 || !g.has(want))) fail(`${name}: a ${f.kind} is round group ${[...g]}`);
    }

    // two terraces, 1/√5 apart
    const z = [...new Set(D.centers.map((c) => c[2].toFixed(7)))].map(Number).sort((a, b) => a - b);
    // a sum a hair off a whole number may show only two in a small patch
    if (!(off ? z.length === 3 || z.length === 2 : z.length === 2) || D.terraces !== z.length || z.some((v, i) => i && Math.abs(v - z[i - 1] - 1 / Math.sqrt(5)) > 1e-6)) fail(`${name}: centers at heights ${z}`);

    // creases are φL long
    if (!off) for (const [a, b] of D.creases) if (Math.abs(len(sub(D.centers[a], D.centers[b])) - PHI * L) > 1e-9) fail(`${name}: a crease is ${len(sub(D.centers[a], D.centers[b]))}`);
    const folds = D.faces.reduce((s, f) => s + f.panels.length - 1, 0);
    if (folds !== D.creases.length) fail(`${name}: ${D.creases.length} creases for ${folds} folds`);

    // every edge is a piece of one gridline: both rhombi are crossings on the same line of
    // that family, and along it no rhomb has more than two neighbors
    if (d.n) {
        const line = (i, j) => Math.max(...d.faces[i].vids.map((v) => d.n[v][j]));
        const on = new Map();
        D.edges.forEach(([a, b], e) => {
            const j = D.families[e];
            if (!d.faces[a].pair.includes(j) || !d.faces[b].pair.includes(j) || line(a, j) !== line(b, j)) fail(`${name}: edge ${a}-${b} is not on one line of family ${j}`);
            for (const x of [a, b]) on.set(`${x}|${j}`, (on.get(`${x}|${j}`) ?? 0) + 1);
        });
        if ([...on.values()].some((v) => v > 2)) fail(`${name}: a gridline branches`);
    }

    // one surface: no side in more than two faces, each walked once each way
    const seen = new Set(), used = new Set();
    for (const f of D.faces) f.corners.forEach((a, i) => {
        const b = f.corners[(i + 1) % f.corners.length], k = `${a}>${b}`;
        if (seen.has(k)) fail(`${name}: side ${k} walked twice the same way`);
        seen.add(k); used.add(a);
    });
    const chi = used.size - D.edges.length + D.faces.length;
    if (disc && chi !== 1) fail(`${name}: Euler number ${chi}, expected 1 for a disc`);

    const T = D.faces.length;
    const pct = Object.keys(WANT).map((k) => `${((100 * (count[k] ?? 0)) / T).toFixed(1)}`.padStart(5));
    if (shares) for (const [i, k] of Object.keys(WANT).entries()) if (Math.abs(Number(pct[i]) - SHARE[k]) > 1.5) fail(`${name}: ${k} is ${pct[i]}%, DUAL-ROOF.md says ${SHARE[k]}%`);
    console.log(`${name.padEnd(18)} ${String(d.faces.length).padStart(6)} ${String(T).padStart(6)}  ${pct.join(" ")}   ${String(chi).padStart(3)}  ${worst.toExponential(0)}`);
    return D;
}

console.log("patch              rhombi  faces   star  boat diam.  tri. pent.  five   six seven  Euler  out of plane");
const GAMMAS = { sun: Array(5).fill(0.2), star: Array(5).fill(0.4), deca: [0, 0.001, -0.001, -0.001, 0.001], generic: [0.13, 0.27, -0.31, 0.08, -0.17] };
for (const [n, gamma] of Object.entries(GAMMAS)) {
    for (const radius of [6, 12]) check(`${n} r${radius}`, pentaPatch({ gamma, radius }));
    check(`${n} r40`, pentaPatch({ gamma, radius: 40 }), { shares: true });
    check(`${n} r12 flipped`, pentaPatch({ gamma, radius: 12, flip: true }));
}
console.log("\noff Penrose: three terraces, and every star has a name");
for (const [n, gamma] of Object.entries({ "sun*": Array(5).fill(0.1), "star*": Array(5).fill(0.3), flower: Array(5).fill(0.5) })) {
    const D = check(`${n} r24`, pentaPatch({ gamma, radius: 24 }), { off: true });
    if (D.terraces !== 3) fail(`${n}: ${D.terraces} terraces`);
    const c = {};
    for (const f of D.faces) c[f.kind] = (c[f.kind] ?? 0) + 1;
    console.log("   " + Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join("  "));
}
// a spread of sums, from a seeded walk so a failure can be found again
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 12; i++) check(`random ${i}`, pentaPatch({ gamma: Array.from({ length: 5 }, () => Math.round((rand() * 2 - 1) * 1e4) / 1e4), radius: 14 }), { off: true });

// The soap film: one solve per key, less area than the creases, and every face with that
// key really is the same shape in that order.
{
    console.log("\nfilm                     corners  creased    film   saved");
    const films = new Map(), key = new Map();
    for (const gamma of [GAMMAS.sun, GAMMAS.star, Array(5).fill(0.1), Array(5).fill(0.5), [0.13, 0.27, -0.31, 0.08, 0.07]]) for (const flip of [false, true]) {
        const D = dualRoof(pentaPatch({ gamma, radius: 16, flip }));
        for (const f of D.faces) {
            if (f.flat) continue;
            const c = f.order.map((i) => D.centers[f.corners[i]]);
            const dist = c.flatMap((a, i) => c.slice(i + 1).map((b) => len(sub(a, b))));
            const had = key.get(f.key);
            if (!had) {
                key.set(f.key, dist);
                const back = f.order.map((_, i) => f.order.indexOf(i));
                films.set(f.key, [f.kind, solveFilm(c, f.panels.map((p) => p.map((i) => back[i])), 6)]);
            } else if (had.some((v, i) => Math.abs(v - dist[i]) > 1e-9)) fail(`two ${f.kind} faces share the key ${f.key} and differ`);
        }
    }
    for (const [k, [kind, F]] of films) {
        if (!(F.filmArea < F.creasedArea - 1e-6)) fail(`${k}: the film saves nothing`);
        // each fold is where two panels meet, and its direction is the sign of the bend:
        // lift the middle of a mountain's ends and it is above the panels either side
        const panels = F.creases.length + 1;
        if (panels < 2) fail(`${k}: bent with no crease`);
        for (const { run, mountain } of F.creases) {
            const m = run[run.length >> 1], [ax, ay] = F.xy[run[0]], [bx, by] = F.xy[run[run.length - 1]];
            const near = F.xy.map((p, i) => [Math.hypot(p[0] - F.xy[m][0], p[1] - F.xy[m][1]), i, (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax)]).filter((q) => q[0] > 1e-9 && q[0] < 0.35);
            const slope = (s) => { const q = near.filter((x) => x[2] * s > 1e-6).sort((x, y) => x[0] - y[0])[0]; const t = ((F.xy[q[1]][0] - ax) * (bx - ax) + (F.xy[q[1]][1] - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2); const on = F.creased[run[0]] + t * (F.creased[run[run.length - 1]] - F.creased[run[0]]); return (F.creased[q[1]] - on) / (Math.abs(q[2]) / Math.hypot(bx - ax, by - ay)); };
            const bend = slope(1) + slope(-1);
            if ((bend < 0) !== mountain) fail(`${k}: a crease called ${mountain ? "mountain" : "valley"} bends ${bend.toFixed(3)}`);
        }
        // isoglosses: at the right heights, and on the film they really curve
        const q = 1 / Math.sqrt(5) / 4, low = Math.min(...F.creased);
        for (const z of [F.creased, F.film]) {
            const c = contours(F.xy.map((p, i) => [...p, z[i]]), F.tris, low, q);
            if (!c.length || c.length % 6) fail(`${k}: ${c.length} contour numbers`);
            for (let i = 2; i < c.length; i += 3) { const h = (c[i] - low) / q; if (Math.abs(h - Math.round(h)) > 1e-4) fail(`${k}: a contour at ${h}`); }
        }
        const twoD = areaXY(F.corners);
        if (F.filmArea < Math.abs(twoD)) fail(`${k}: less area than its own shadow`);
        console.log(`${k.padEnd(30)} ${kind.padEnd(6)} ${F.creasedArea.toFixed(4)}  ${F.filmArea.toFixed(4)}  ${(100 * (1 - F.filmArea / F.creasedArea)).toFixed(1)}%`);
    }
    console.log(`${films.size} films to solve in all`);
}

// with the holes left as holes. tools/gems.mjs has them filled
const holes = (gamma) => ({ ...pentaPatch({ gamma, radius: 12, openSingular: true }), gems: [] });
check("decagon, open", holes([0, 0, 0, 0, 0]), { disc: false });
check("couple, open", holes([0, 0, 0.5, 0.5, 0]), { disc: false });
for (const [label, gen] of [["Pe5", 3], ["Deca", 3], ["Sun", 3], ["Star", 3]]) {
    const log = console.log;
    console.log = () => {};
    G.generatePatch(G.seedTypes.findIndex((s) => s.label === label), true, gen);
    console.log = log;
    check(`${label} gen ${gen}`, buildRoof(1, false), { disc: false });
}

const t0 = performance.now();
const d = pentaPatch({ gamma: GAMMAS.sun, radius: 30 }), t1 = performance.now();
dualRoof(d);
console.log(`\nradius 30: patch ${(t1 - t0).toFixed(0)} ms, dual ${(performance.now() - t1).toFixed(0)} ms`);

// dashes: what is drawn is the pattern's own share of the line, and it reads the same from
// either end
for (const [name, p] of [["mountain", MOUNTAIN], ["valley", VALLEY]]) {
    const total = p.reduce((a, b) => a + b), ink = p.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b);
    const long = total * 0.02 * 10, seg = dashes([[0, 0, 0], [long / 3, 0, 0], [long, 0, 0]], p, 0.02);
    let on = 0;
    for (let i = 0; i < seg.length; i += 6) on += seg[i + 3] - seg[i];
    if (Math.abs(on / long - ink / total) > 1e-6) fail(`${name}: ${on / long} drawn, expected ${ink / total}`);
}

console.log(bad ? `\n${bad} problem${bad === 1 ? "" : "s"}` : "\nall checks passed");
process.exit(bad ? 1 : 0);
