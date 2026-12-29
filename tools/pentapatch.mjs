// Verification for src/pentapatch.ts — the patch from the pentagrid.
//
//   node tools/pentapatch.mjs
//
// The Exceptional page is about to stop growing its patch by deflation and start
// taking it from de Bruijn's construction (EXCEPTIONAL.md §7.1). That swap is only
// safe if the new source produces the same kind of object the old one did, so the
// roof's own invariants are asserted against it here — above all **Jake's rule, that a
// Penrose vertex index runs 1 to 4 inclusive and the pole is not part of the tiling**.
//
// At γ = 0 the raw dual breaks that rule: the five lines meet at a point, the dual
// grows a fan of ten rhombi sharing a corner at ΣK = 0, and that corner is the
// singularity's own pole. `pentaPatch` drops those ten, so what it returns is a legal
// tiling with a **hole** where the superposition belongs — which is right, because the
// superposition is not a surface at all (EXCEPTIONAL.md §7.4a: at γ = 0 the dual has
// ninety edges carrying three faces or more, and Euler −43). The page stands F₂₀ in
// that hole; it does not draw rhombi there.

import { pentaPatch, penroseSum, GAMMA_SINGULAR, GAMMA_JIGGLE } from "../dist/pentapatch.js";
import * as G from "../dist/geometry.js";

const GOLDEN = (Math.acos(1 / Math.sqrt(5)) * 180) / Math.PI; // 63.4349
let bad = 0;
const fail = (m) => { bad++; console.log(`  x ${m}`); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(...a);

console.log("preset    window  rhombi  index   hole       worst edge   worst corner");
console.log("-".repeat(74));

for (const [name, gamma, holeWanted] of [
    ["decagon", GAMMA_SINGULAR, 10],
    ["jiggle", GAMMA_JIGGLE, 0],
]) {
    for (const win of [4, 6, 8]) {
        const d = pentaPatch({ gamma, window: win });
        if (!d) { fail(`${name} w${win}: no patch`); continue; }

        // 1 · every face the golden rhombus, at unit edge — the roof's own convention
        let worstE = 0, worstA = 0;
        for (const f of d.faces) {
            const c = f.vids.map((v) => d.point(v));
            for (let i = 0; i < 4; i++) {
                const ab = sub(c[(i + 1) % 4], c[i]);
                const ap = sub(c[(i + 3) % 4], c[i]);
                worstE = Math.max(worstE, Math.abs(len(ab) - 1));
                const ang = (Math.acos(dot(ab, ap) / (len(ab) * len(ap))) * 180) / Math.PI;
                worstA = Math.max(worstA, Math.min(Math.abs(ang - GOLDEN), Math.abs(ang - (180 - GOLDEN))));
            }
        }
        if (worstE > 1e-9) fail(`${name} w${win}: an edge is off by ${worstE.toExponential(2)}`);
        if (worstA > 1e-7) fail(`${name} w${win}: a corner is off by ${worstA.toExponential(2)}°`);

        // 2 · `dirs` really is the pair in edge order, which is what the ribbons read
        for (const f of d.faces) {
            const c = f.vids.map((v) => d.point(v));
            const e0 = sub(c[1], c[0]), e1 = sub(c[3], c[0]);
            if (f.dirs[0] === f.dirs[1]) { fail(`${name} w${win}: face ${f.id} has dirs ${f.dirs}`); break; }
            if (Math.abs(len(sub(sub(c[2], c[1]), e1))) > 1e-9) { fail(`${name} w${win}: face ${f.id} is not a parallelogram`); break; }
            void e0;
        }

        // 3 · **the index law, both presets**: 1 to 4 inclusive, no exceptions, no pole
        const idx = [];
        for (let v = 0; v < d.P.length; v++) if (d.P[v]) idx.push(d.indexAt(v));
        const lo = Math.min(...idx), hi = Math.max(...idx);
        if (lo !== 1 || hi !== 4) fail(`${name} w${win}: index runs ${lo}..${hi}, expected 1..4`);

        // 4 · the hole: the singular case leaves a decagonal one at the origin where
        // its ten pole rhombi were, and a jiggle leaves none because it has no pole
        const ec = new Map();
        for (const f of d.faces)
            for (let i = 0; i < 4; i++) {
                const a = f.vids[i], b = f.vids[(i + 1) % 4];
                const k = a < b ? `${a}|${b}` : `${b}|${a}`;
                ec.set(k, (ec.get(k) ?? 0) + 1);
            }
        const rim = [...ec].filter(([, n]) => n === 1).map(([k]) => k.split("|").map(Number))
            .filter(([a, b]) => Math.hypot(d.P[a][0], d.P[a][1]) < 2 && Math.hypot(d.P[b][0], d.P[b][1]) < 2);
        const rimV = new Set(rim.flat()).size;
        if (rim.length !== holeWanted || rimV !== holeWanted)
            fail(`${name} w${win}: the hole at the origin is ${rim.length} edges on ${rimV} vertices, expected ${holeWanted}`);
        const atO = rim.length;

        console.log(
            `${name.padEnd(9)} ${String(win).padStart(5)} ${String(d.faces.length).padStart(7)} ` +
            `${`${lo}..${hi}`.padStart(6)} ${String(atO).padStart(10)}   ` +
            `${worstE.toExponential(1)}     ${worstA.toExponential(1)}°`,
        );
    }
}

// 5 · the window really is a line-number window: widening it only adds
const a = pentaPatch({ gamma: GAMMA_SINGULAR, window: 4 });
const b = pentaPatch({ gamma: GAMMA_SINGULAR, window: 6 });
const key = (f, d) => f.vids.map((v) => d.P[v].slice(0, 2).map((x) => Math.round(x * 1e6)).join(",")).sort().join("|");
const inB = new Set(b.faces.map((f) => key(f, b)));
const lost = a.faces.filter((f) => !inB.has(key(f, a))).length;
if (lost) fail(`${lost} rhombi of window 4 are missing from window 6 — the window is not nested`);
console.log(`\nwindow 4 (${a.faces.length}) nests inside window 6 (${b.faces.length}): ${lost === 0}`);

// 6 · any integer Σγ, trimmed by radius: the index still runs 1 to 4 and the patch has no
// holes, and every rhomb knows its group — including at the rim, where it is cut
const SUN = Array(5).fill(0.2), STAR = Array(5).fill(0.4), GENERIC = [0.13, 0.27, -0.31, 0.08, -0.17];
/** closed loops of rim edges: 1 is a disc, and each hole adds one */
const loops = (d) => {
    const ec = new Map();
    for (const f of d.faces) for (let i = 0; i < 4; i++) {
        const [a, b] = [f.vids[i], f.vids[(i + 1) % 4]].sort((x, y) => x - y);
        ec.set(`${a}|${b}`, (ec.get(`${a}|${b}`) ?? 0) + 1);
    }
    const next = new Map();
    for (const [k, n] of ec) {
        if (n > 2) return Infinity;
        if (n !== 1) continue;
        const [a, b] = k.split("|").map(Number);
        for (const [x, y] of [[a, b], [b, a]]) next.set(x, [...(next.get(x) ?? []), y]);
    }
    const seen = new Set();
    let n = 0;
    for (const v of next.keys()) {
        if (seen.has(v)) continue;
        n++;
        for (const q = [v]; q.length;) { const x = q.pop(); if (seen.has(x)) continue; seen.add(x); q.push(...next.get(x)); }
    }
    return n;
};
console.log("\ngamma      sum  radius  rhombi  index  groups star/boat/diamond  rim loops");
for (const [name, gamma] of [["sun", SUN], ["star", STAR], ["jiggle", GAMMA_JIGGLE], ["generic", GENERIC], ["-sun", SUN.map((g) => -g)]]) {
    for (const radius of [6, 12, 20]) {
        const d = pentaPatch({ gamma, radius });
        if (!d) { fail(`${name} r${radius}: no patch`); continue; }
        if (d.idxLo !== 1 || d.idxHi !== 4) fail(`${name} r${radius}: index ${d.idxLo}..${d.idxHi}`);
        if (d.singular) fail(`${name} r${radius}: ${d.singular} concurrences in a regular grid`);
        const n = { Pe5: 0, Pe3: 0, Pe1: 0, "": 0 };
        for (const f of d.faces) n[f.group]++;
        if (n[""]) fail(`${name} r${radius}: ${n[""]} rhombi with no group`);
        const l = loops(d);
        if (l !== 1) fail(`${name} r${radius}: ${l} rim loops, so it is not one piece without holes`);
        console.log(`${name.padEnd(9)} ${String(penroseSum(gamma)).padStart(4)} ${String(radius).padStart(7)} ${String(d.faces.length).padStart(7)}   ${d.idxLo}..${d.idxHi}  ${`${n.Pe5}/${n.Pe3}/${n.Pe1}`.padEnd(26)} ${l}`);
    }
}

// 6b · off Penrose the index has a fifth level and there are no groups
for (const [name, gamma] of [["sun*", Array(5).fill(0.1)], ["star*", Array(5).fill(0.3)], ["flower", Array(5).fill(0.5)], ["generic", [0.13, 0.27, -0.31, 0.08, 0.07]], ["negative", Array(5).fill(-0.1)]]) {
    const d = pentaPatch({ gamma, radius: 20 });
    if (!d) { fail(`${name}: no patch`); continue; }
    const l = loops(d);
    if (d.idxLo !== 1 || d.idxHi !== 5) fail(`${name}: index ${d.idxLo}..${d.idxHi}, expected 1..5`);
    if (l !== 1 || d.singular) fail(`${name}: ${l} rim loops, ${d.singular} concurrences`);
    if (d.faces.some((f) => f.group)) fail(`${name}: a rhomb claims a group`);
    console.log(`${name.padEnd(9)} sum ${gamma.reduce((a, b) => a + b, 0).toFixed(2)}  ${d.faces.length} rhombi  index ${d.idxLo}..${d.idxHi}`);
}

// 7 · the seeds are in there, rhomb for rhomb and group for group. This is what NOTES
// said a pentagrid could not do.
for (const [label, gamma] of [["Sun", SUN], ["Star", STAR]]) {
    const log = console.log;
    console.log = () => {};
    G.generatePatch(G.seedTypes.findIndex((s) => s.label === label), true, 3);
    console.log = log;
    const L = Math.hypot(G.allRhombs[0].verts[1].x - G.allRhombs[0].verts[0].x, G.allRhombs[0].verts[1].y - G.allRhombs[0].verts[0].y);
    const seed = G.allRhombs.map((r) => ({ x: r.verts.reduce((a, v) => a + v.x, 0) / 4 / L, y: r.verts.reduce((a, v) => a + v.y, 0) / 4 / L, g: r.group }));
    const reach = Math.max(...seed.map((q) => Math.hypot(q.x, q.y)));
    const d = pentaPatch({ gamma, radius: Math.ceil(reach) + 1 });
    // the flat edge is 1 in the seed as scaled here and 2/√5 in the patch
    const k = Math.sqrt(5) / 2;
    const cell = new Map();
    for (const f of d.faces) {
        const x = f.vids.reduce((a, v) => a + d.P[v][0], 0) / 4 * k, y = f.vids.reduce((a, v) => a + d.P[v][1], 0) / 4 * k;
        cell.set(`${Math.floor(x)},${Math.floor(y)}`, [...(cell.get(`${Math.floor(x)},${Math.floor(y)}`) ?? []), { x, y, g: f.group }]);
    }
    let best = 0;
    for (let q = 0; q < 20; q++) {
        const c = Math.cos(q * Math.PI / 10), s = Math.sin(q * Math.PI / 10);
        let n = 0;
        for (const p of seed) {
            const x = c * p.x - s * p.y, y = s * p.x + c * p.y;
            for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1])
                for (const h of cell.get(`${Math.floor(x) + i},${Math.floor(y) + j}`) ?? [])
                    if (h.g === p.g && Math.hypot(h.x - x, h.y - y) < 1e-3) n++;
        }
        best = Math.max(best, n);
    }
    console.log(`${label} generation 3: ${best} of ${seed.length} rhombi found, same place and same group`);
    if (best !== seed.length) fail(`${label}: ${seed.length - best} rhombi of the seed are not in the pentagrid patch`);
}

// 8 · a singular grid opens holes, one apiece where they do not touch
for (const [name, gamma] of [["decagon", GAMMA_SINGULAR], ["couple", [0, 0, 0.5, 0.5, 0]]]) {
    const d = pentaPatch({ gamma, radius: 12, openSingular: true });
    const l = d ? loops(d) : 0;
    console.log(`${name}: ${d?.faces.length} rhombi, ${d?.singular} concurrences, ${l - 1} separate holes`);
    if (!d?.singular) fail(`${name}: no concurrence found in a singular grid`);
    if (l === Infinity) fail(`${name}: rhombi overlap once the holes are open`);
}

console.log(bad ? `\n${bad} problem${bad === 1 ? "" : "s"}` : "\nall checks passed");
process.exit(bad ? 1 : 0);
