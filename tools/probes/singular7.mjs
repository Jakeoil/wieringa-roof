// The solids inside a multigrid's singular points, five beside seven. DUAL-ROOF.md
//
//   node tools/probes/singular7.mjs
//
// Three gridlines through one point leave a hexagon. The roof can cross it over or under,
// and the two ways are the top and bottom of a hexahedron on the three lifted generators.
import { makeDirections, collectRhombs } from "../../vendor/pentagrid/lib/grow.js";
import { RISES } from "../../dist/pentapatch.js";
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), deg = (x) => (Math.acos(x) * 180) / Math.PI;
const gaps = (n, s) => s.map((x, i) => (s[(i + 1) % s.length] - x + n) % n);
// least rotation; with `mirror`, least over reflections too
const neck = (g, mirror) => { const all = []; for (const h of mirror ? [g, [...g].reverse()] : [g]) for (let i = 0; i < h.length; i++) all.push([...h.slice(i), ...h.slice(0, i)].join("")); return all.sort()[0]; };
const subsets = (n, k, from = 0) => k === 0 ? [[]] : Array.from({ length: n - from }, (_, i) => from + i).flatMap((a) => subsets(n, k - 1, a + 1).map((r) => [a, ...r]));

for (const [n, h, label] of [[5, 0.5, "½"], [7, RISES.low, "1/(2√ρ)"], [7, RISES.high, "½√σ"]]) {
    console.log(`\nn = ${n}, rise ${label} = ${h.toFixed(4)}`);
    const v = [...Array(n).keys()].map((j) => [Math.cos(2 * Math.PI * j / n), Math.sin(2 * Math.PI * j / n), h]), L = Math.hypot(1, h);
    const kinds = new Map();
    for (const s of subsets(n, 3)) { const k = neck(gaps(n, s), true); if (!kinds.has(k)) kinds.set(k, []); kinds.get(k).push(s); }
    for (const [k, list] of kinds) {
        const s = list[0], [a, b, c] = s.map((j) => v[j]), g = gaps(n, s);
        const D = [dot(a, b), dot(b, c), dot(a, c)].map((x) => x / L / L);
        const vol = Math.abs(a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]));
        // the two corners whose shadow is inside the hexagon: all others are on its outline
        const pts = [...Array(8).keys()].map((m) => [0, 1, 2].filter((i) => m >> i & 1).map((i) => v[s[i]]).reduce((p, q) => p.map((x, i) => x + q[i]), [0, 0, 0]));
        const inside = pts.map((p, i) => i).filter((i) => {
            const ang = pts.filter((_, j) => j !== i).map((q) => Math.atan2(q[1] - pts[i][1], q[0] - pts[i][0])).sort((x, y) => x - y);
            return ang.every((t, j) => ((ang[(j + 1) % ang.length] - t + 2 * Math.PI) % (2 * Math.PI)) < Math.PI - 1e-9);
        });
        const [p, q] = inside.map((i) => pts[i]), steps = Math.round(Math.abs(p[2] - q[2]) / h);
        // half the hexagon's angles: turns between the three edge directions, as lines
        const line = s.map((j) => (2 * j) % n).sort((x, y) => x - y), hex = line.map((x, i) => 180 - 180 * (i < 2 ? line[i + 1] - x : n + line[0] - x) / n);
        const diag = [[1, 1, 1], [-1, 1, 1], [1, -1, 1], [1, 1, -1]].map((e) => Math.hypot(...[0, 1, 2].map((i) => e[0] * a[i] + e[1] * b[i] + e[2] * c[i])) / L).sort((x, y) => x - y);
        console.log(`  ${k} ×${list.length}${neck(g) !== neck([...g].reverse()) ? " (two hands)" : ""}  rhombs ${g.map((x) => Math.min(x, n - x)).sort().join(",")}  hexagon ${hex.map((x) => x.toFixed(1)).join(" ")}  acute face angles ${D.map((x) => deg(Math.abs(x)).toFixed(2)).join(" ")}  ${D[0] * D[1] * D[2] > 0 ? "acute" : "obtuse"}  vol/h ${(vol / h / (2 * Math.sin(2 * Math.PI / n) * 1)).toFixed(4)}  vol/edge³ ${(vol / L ** 3).toFixed(4)}  inner corners ${steps} step${steps > 1 ? "s" : ""} apart, ${Math.hypot(p[0] - q[0], p[1] - q[1]).toFixed(3)} sideways  body diagonals ${diag.map((x) => x.toFixed(3)).join(" ")}`);
    }
}
console.log("\nkinds of k-fold point, mirror pairs as one (hands apart in brackets)");
for (const n of [5, 7]) console.log(`  n = ${n}: ` + [...Array(n - 2).keys()].map((i) => i + 3).map((k) => { const S = subsets(n, k).map((s) => gaps(n, s)); return `${k} lines: ${new Set(S.map((g) => neck(g, true))).size} [${new Set(S.map((g) => neck(g))).size}] ${[...new Set(S.map((g) => neck(g, true)))].join(" ")}`; }).join("; "));

console.log("\nconcurrences that happen, window ±40");
const cases = [[5, "all 0", Array(5).fill(0)], [7, "all 0", Array(7).fill(0)], [7, "0 but one", [0.3, 0, 0, 0, 0, 0, 0]], [7, "mirror: 0 a b c −c −b −a", [0, 0.13, 0.29, 0.41, -0.41, -0.29, -0.13]]];
for (const [n, name, gamma] of cases) {
    const W = 40, T = collectRhombs({ n, directions: makeDirections(false, n), gamma }, { xMin: -W, xMax: W, yMin: -W, yMax: W }, {});
    const at = new Map(); // rounded to 1e-6, both neighbors joined by half-cell retry below
    for (const t of T) { if (Math.max(Math.abs(t.x0), Math.abs(t.y0)) > W) continue; const k = `${Math.round((t.x0 + 1e-3 / 7) * 1e6)},${Math.round((t.y0 + 1e-3 / 7) * 1e6)}`; if (!at.has(k)) at.set(k, new Set()); at.get(k).add(t.j).add(t.k); }
    const c = new Map(); for (const s of at.values()) if (s.size > 2) { const k = `${s.size}: ${neck(gaps(n, [...s].sort((a, b) => a - b)), true)}`; c.set(k, (c.get(k) ?? 0) + 1); }
    console.log(`  n = ${n} ${name}: ${at.size} crossings; ` + ([...c].sort().map(([k, m]) => `${k} ×${m}`).join(", ") || "none"));
}
