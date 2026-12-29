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

function check(name, d, { disc = true, shares = false } = {}) {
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
        const want = WANT[f.kind];
        if (got.length !== want.length || got.some(([a, t], i) => a !== want[i][0] || Math.abs(t - want[i][1]) > 1e-2))
            fail(`${name}: ${f.kind} creases to ${JSON.stringify(got)}`);
        const parts = f.panels.reduce((s, p) => s + areaXY(p.map((i) => c[i])), 0);
        if (Math.abs(parts - areaXY(c)) > 1e-9) fail(`${name}: ${f.kind} panels do not tile it`);
    }
    if (worst > 1e-9) fail(`${name}: a panel is out of plane by ${worst.toExponential(1)}`);

    // star, boat and diamond are the rhomb groups, and only they are
    for (const f of D.faces) {
        const g = new Set(f.corners.map((i) => d.faces[i].group));
        const want = { star: "Pe5", boat: "Pe3", diamond: "Pe1" }[f.kind];
        if (want && (g.size !== 1 || !g.has(want))) fail(`${name}: a ${f.kind} is round group ${[...g]}`);
    }

    // two terraces, 1/√5 apart
    const z = [...new Set(D.centers.map((c) => c[2].toFixed(7)))].map(Number).sort((a, b) => a - b);
    if (z.length !== 2 || Math.abs(z[1] - z[0] - 1 / Math.sqrt(5)) > 1e-6) fail(`${name}: centers at heights ${z}`);

    // creases are φL long
    for (const [a, b] of D.creases) if (Math.abs(len(sub(D.centers[a], D.centers[b])) - PHI * L) > 1e-9) fail(`${name}: a crease is ${len(sub(D.centers[a], D.centers[b]))}`);
    const folds = D.faces.reduce((s, f) => s + f.panels.length - 1, 0);
    if (folds !== D.creases.length) fail(`${name}: ${D.creases.length} creases for ${folds} folds`);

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
check("decagon, open", pentaPatch({ gamma: [0, 0, 0, 0, 0], radius: 12, openSingular: true }), { disc: false });
check("couple, open", pentaPatch({ gamma: [0, 0, 0.5, 0.5, 0], radius: 12, openSingular: true }), { disc: false });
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

console.log(bad ? `\n${bad} problem${bad === 1 ? "" : "s"}` : "\nall checks passed");
process.exit(bad ? 1 : 0);
