// Verification for the solids at singular points — src/gems.ts, and the roof and dual round them.
//
//   node tools/gems.mjs

import { pentaPatch, LEVEL4 } from "../dist/pentapatch.js";
import { dualRoof } from "../dist/dualroof.js";
import { growth, strands } from "../dist/growth.js";
import { facets, isCap, readings } from "../dist/gems.js";

let bad = 0;
const fail = (m) => { bad++; if (bad < 25) console.log(`  x ${m}`); };
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), len = (a) => Math.hypot(...a);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const flatArea = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + (a[0] * b[1] - a[1] * b[0]) / 2; }, 0);
const CASES = {
    "P5(0)": [0, 0, 0, 0, 0], "couple": [0, 0, 0.5, 0.5, 0], "octagon": [0, 0, 0, 0, 0.5],
    "P7(0)": Array(7).fill(0), "all four": [0, 0, 0.5, 0, 0.5, 0.5, 0.5], "six lines": [0.5, 0, 0, 0, 0, 0, 0], "regular P7": Array(7).fill(1 / 7), "P4(0)": [0, 0, 0, 0],
};
for (const [name, gamma] of Object.entries(CASES)) for (const flip of [false, true]) {
    const n = gamma.length, d = pentaPatch({ gamma, radius: 10, openSingular: true, flip, climbs: n === 4 ? LEVEL4 : undefined }), D = dualRoof(d, n), at = `${name}${flip ? " flipped" : ""}`;
    // Every point whose middle is well inside has its gem. `singular` also counts one at the
    // rim when only some of its rhombs are inside, so it can be the larger.
    if (d.gems.length > d.singular || (d.singular > 0) !== (d.gems.length > 0)) fail(`${at}: ${d.gems.length} gems for ${d.singular} points`);
    // no holes and no overlaps: every side in one tile or two, and one disc
    const sides = new Map(), used = new Set(), tiles = [...d.faces.map((f) => f.vids), ...d.gems.map((g) => g.rim)];
    for (const t of tiles) { t.forEach((a, i) => { used.add(a); const b = t[(i + 1) % t.length], k = a < b ? `${a}|${b}` : `${b}|${a}`; sides.set(k, (sides.get(k) ?? 0) + 1); }); }
    if ([...sides.values()].some((x) => x > 2)) fail(`${at}: a side in three tiles`);
    if (used.size - sides.size + tiles.length !== 1) fail(`${at}: roof V − E + F = ${used.size - sides.size + tiles.length}`);
    const kinds = new Map();
    for (const g of d.gems) {
        const k = g.families.length; kinds.set(g.kind, (kinds.get(g.kind) ?? 0) + 1);
        const F = facets(g), rim = g.rim.map((v) => d.point(v));
        if (F.length !== k * (k - 1)) fail(`${at}: ${g.kind} has ${F.length} facets`);
        if (rim.length !== 2 * k || flatArea(rim) <= 0) fail(`${at}: ${g.kind} rim is wrong`);
        // the rim is on the solid, side by side along the families it says
        const corners = F.flat();
        for (const p of rim) if (!corners.some((c) => len(sub(c, p)) < 1e-9)) fail(`${at}: a rim vertex is off its ${g.kind}`);
        rim.forEach((p, i) => { const e = sub(rim[(i + 1) % rim.length], p), want = g.edges[g.families.indexOf(g.along[i])]; if (len(cross(e, want)) > 1e-9 || Math.abs(len(e) - len(want)) > 1e-9) fail(`${at}: ${g.kind} side ${i} is not along family ${g.along[i]}`); });
        // convex, and every facet faces out; its two sides both cover the outline once
        let above = 0, below = 0;
        for (const f of F) { const N = cross(sub(f[1], f[0]), sub(f[3], f[0])); if (dot(N, sub(f[0], g.center)) <= 0) fail(`${at}: a ${g.kind} facet faces in`); for (const c of corners) if (dot(N, sub(c, f[0])) > 1e-9) fail(`${at}: ${g.kind} is not convex`); const a = flatArea(f); if (a > 0) above += a; else below -= a; }
        if (Math.abs(above - flatArea(rim)) > 1e-9 || Math.abs(below - above) > 1e-9) fail(`${at}: ${g.kind} does not cover its outline twice`);
        // the readings: from the underside to the top, each a tiling, each step one hexahedron
        const R = readings(g), want = (k * (k - 1) * (k - 2)) / 6 + 1, sig = (c) => c.map((p) => p.map((x) => (Math.round(x * 1e6) + 0) / 1e6).join()).sort().join("|");
        const sheets = [-1, 1].map((s) => F.filter((f) => s * flatArea(f) > 0).map(sig).sort().join());
        if (R.length !== want) fail(`${at}: ${g.kind} has ${R.length} readings, not ${want}`);
        if (R[0].map((t) => sig(t.corners)).sort().join() !== sheets[0] || R[R.length - 1].map((t) => sig(t.corners)).sort().join() !== sheets[1]) fail(`${at}: ${g.kind} readings do not run from underside to top`);
        R.forEach((r, i) => {
            if (Math.abs(r.reduce((s, t) => s + Math.abs(flatArea(t.corners)), 0) - flatArea(rim)) > 1e-9) fail(`${at}: ${g.kind} reading ${i} does not fill the hole`);
            if (!i) return;
            const was = new Set(R[i - 1].map((t) => sig(t.corners))), fresh = r.filter((t) => !was.has(sig(t.corners)));
            if (fresh.length !== 3 || new Set(fresh.flatMap((t) => t.pair)).size !== 3) fail(`${at}: ${g.kind} step ${i} changes ${fresh.length} rhombs`);
        });
        // inner corners: three index steps apart for a peak or pit, one for a saddle
        if (k === 3 && n % 2) { const inner = corners.filter((c) => !rim.some((p) => len(sub(c, p)) < 1e-9)).map((c) => c[2]); const steps = Math.round((Math.max(...inner) - Math.min(...inner)) / d.step); if (steps !== (isCap(g.kind, n) ? 3 : 1)) fail(`${at}: ${g.kind} inner corners ${steps} apart`); }
    }
    // the dual: a disc, its sides in two faces at most, and 2k sides round each whole gem
    const ds = new Map(), dv = new Set(); let bent = 0;
    for (const f of D.faces) { if (!f.flat) bent++; f.corners.forEach((a, i) => { dv.add(a); const b = f.corners[(i + 1) % f.corners.length], k = a < b ? `${a}|${b}` : `${b}|${a}`; ds.set(k, (ds.get(k) ?? 0) + 1); }); if (flatArea(f.corners.map((c) => D.centers[c])) <= 0) fail(`${at}: a dual face is inside out`); }
    if ([...ds.values()].some((x) => x > 2)) fail(`${at}: a dual side in three faces`);
    if (dv.size - ds.size + D.faces.length !== 1) fail(`${at}: dual V − E + F = ${dv.size - ds.size + D.faces.length}`);
    // a gridline goes through a gem straight, and the two routes start as one line
    for (const s of strands(d, growth(d, D, 0, 0))) { const v = [Math.cos(2 * Math.PI * s.family / n), Math.sin(2 * Math.PI * s.family / n)]; if (n % 2 && Math.abs((s.b[0] - s.a[0]) * v[0] + (s.b[1] - s.a[1]) * v[1]) > 1e-7) { fail(`${at}: a strand of family ${s.family} leaves its line`); break; } }
    if (!flip) console.log(`${at.padEnd(11)} ${d.faces.length} rhombs, gems ${[...kinds].sort().map(([k, m]) => `${m} × ${k}`).join(", ") || "none"}; ${D.faces.length} dual faces, ${bent} bent`);
}
console.log(bad ? `\n${bad} problem${bad > 1 ? "s" : ""}` : "\nall checks passed");
process.exit(bad ? 1 : 0);
