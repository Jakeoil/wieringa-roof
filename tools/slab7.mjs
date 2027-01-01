// Verification for the heptagrid's slab — `gridLayer` in src/hexlayer.ts.
//
//   node tools/slab7.mjs
import { pentaPatch } from "../dist/pentapatch.js";
import { gridLayer } from "../dist/hexlayer.js";
import { RHO, SIGMA, rosette, nthsRise } from "../dist/zonohedra.js";
let bad = 0;
const fail = (m) => { bad++; if (bad < 25) console.log(`  x ${m}`); };
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), sub = (a, b) => a.map((x, i) => x - b[i]), len = (a) => Math.hypot(...a);
const cosOf = (f) => Math.abs(dot(sub(f[1], f[0]), sub(f[3], f[0]))) / len(sub(f[1], f[0])) / len(sub(f[3], f[0]));
const grams = (e) => { const c = [[0, 1], [0, 2], [1, 2]].map(([a, b]) => dot(e[a], e[b]) / len(e[a]) / len(e[b])); return c.map((x) => Math.abs(x).toFixed(9)).sort().join() + (c[0] * c[1] * c[2] > 0 ? "+" : "-"); };
const gem = grams(rosette(7, nthsRise(7)).cells[0].edges);
for (const [k, radius] of [[1, 6], [2, 6], [3, 6], [1, 40]]) {
    const d = pentaPatch({ gamma: Array(7).fill(k / 7), radius }), L = gridLayer(d), at = `P7(${k}/7) r${radius}`, by = [0, 1, 2, 3].map((s) => L.cells.filter((c) => c.shape === s));
    if (L.cells.length !== d.faces.length) fail(`${at}: ${L.cells.length} cells`);
    const orange = cosOf(by[3][0].faces[0]), one = by[3][0].volume, walls = new Map();
    for (const c of L.cells) {
        for (const f of c.faces) for (let i = 0; i < 4; i++) if (Math.abs(len(sub(f[(i + 1) % 4], f[i])) - 1) > 1e-9) fail(`${at}: an edge is not 1`);
        c.faces.slice(2).forEach((f, i) => {
            if (Math.abs(cosOf(f) - orange) > 1e-9) fail(`${at}: a wall is not rhomb 3`);
            const key = [f[0], f[1]].map((p) => p.map((x) => Math.round(x * 1e5)).join()).sort().join("|"); walls.set(key, [...(walls.get(key) ?? []), c.colors[2 + i]]);
        });
        if (Math.abs(c.volume / one - [0, RHO, SIGMA, 1][c.shape]) > 1e-9) fail(`${at}: a piece under rhomb ${c.shape} has volume ${c.volume / one}`);
        if ((grams(c.e) === gem) !== (c.shape === 1)) fail(`${at}: piece ${c.shape} and the 133 gem`);
        if (new Set(c.faces.map((f) => cosOf(f).toFixed(9))).size !== (c.shape === 3 ? 1 : 2)) fail(`${at}: piece ${c.shape} has the wrong faces`);
    }
    for (const w of walls.values()) if (w.length > 2 || new Set(w).size > 1) fail(`${at}: a shared wall disagrees`);
    const n = by.map((c) => c.length);
    if (radius > 30 && (Math.abs(n[1] / n[3] - RHO) > 0.05 || Math.abs(n[2] / n[3] - SIGMA) > 0.05)) fail(`${at}: counts ${n}`);
    console.log(`${at}: ${n[1]} yellow, ${n[2]} blue, ${n[3]} orange — ${(n[1] / n[3]).toFixed(3)}, ${(n[2] / n[3]).toFixed(3)} to 1 (ρ ${RHO.toFixed(3)}, σ ${SIGMA.toFixed(3)})`);
}
console.log(bad ? `\n${bad} problems` : "\nall checks passed"); process.exit(bad ? 1 : 0);
