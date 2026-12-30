// Cutting the polar zonohedra into hexahedra: how many shapes, and are any special?
//
//   node tools/probes/hexcells.mjs
//
// One plane per generator, in general position, has one crossing per triple; the dual of
// that arrangement is a dissection with one parallelepiped per triple.
import { polarZonohedron, uniteAt, squareAt, centerBy, RHO, SIGMA } from "../../dist/zonohedra.js";
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const det = (a, b, c) => dot(a, cross(b, c)), deg = (x) => (Math.acos(x) * 180) / Math.PI, unit = (a) => a.map((x) => x / Math.hypot(...a));
const solve = (A, B, C, r) => { const D = det(A, B, C); return [cross(B, C), cross(C, A), cross(A, B)].reduce((s, v, i) => s.map((x, k) => x + (v[k] * r[i]) / D), [0, 0, 0]); };
// a volume as a + bρ + cσ in small whole numbers
const word = (v) => { for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) for (let c = 0; c < 8; c++) if (Math.abs(a + b * RHO + c * SIGMA - v) < 1e-7) return `= ${[a || "", b ? (b > 1 ? b : "") + "ρ" : "", c ? (c > 1 ? c : "") + "σ" : ""].filter(Boolean).join(" + ")}`; return ""; };
let seed = 7; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
function run(name, n, h, t) {
    const g = Array.from({ length: n }, (_, j) => [Math.cos((2 * Math.PI * j) / n), Math.sin((2 * Math.PI * j) / n), -h]); // down from the pole, as polarZonohedron goes
    if (t > 0) g.push([0, 0, t]);
    const N = g.length, off = g.map(() => rnd() - 0.5), cells = [], shapes = new Map();
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) for (let k = j + 1; k < N; k++) {
        const G = [g[i], g[j], g[k]], x = solve(...G, [off[i], off[j], off[k]]);
        const at = [0, 0, 0];
        g.forEach((v, q) => { const s = [i, j, k].includes(q) ? -0.5 : dot(v, x) > off[q] ? 0.5 : -0.5; for (let a = 0; a < 3; a++) at[a] += s * v[a]; });
        cells.push({ at, G });
        const u = G.map(unit), c = [dot(u[0], u[1]), dot(u[1], u[2]), dot(u[0], u[2])], small = c.map((x) => deg(Math.abs(x)));
        const signs = Math.sign(Math.round(1e9 * c[0] * c[1] * c[2])), vol = Math.abs(det(...G));
        const key = small.map((x) => x.toFixed(2)).sort().join(" ") + (signs < 0 ? " obtuse" : signs > 0 ? " acute" : " ") + (k === n ? " +axis" : "") + "|" + vol.toFixed(10);
        shapes.set(key, (shapes.get(key) ?? 0) + 1);
    }
    // do they fit? every point of the solid is in exactly one cell
    const F = polarZonohedron(n, h, t), planes = F.map((f) => { const d = (i) => f.corners[i].map((x, q) => x - f.corners[0][q]), m = cross(d(1), d(3)); const s = Math.sign(dot(m, f.corners[0])); return [m.map((x) => x * s), dot(m, f.corners[0]) * s]; });
    let tested = 0, wrong = 0;
    while (tested < 4000) { const p = [5 * (rnd() - 0.5), 5 * (rnd() - 0.5), (n * h + t) * (rnd() - 0.5)]; if (planes.some(([m, d]) => dot(m, p) > d - 1e-6)) continue; tested++;
        if (cells.filter(({ at, G }) => { const q = p.map((x, a) => x - at[a]), D = det(...G); return [det(q, G[1], G[2]), det(G[0], q, G[2]), det(G[0], G[1], q)].every((x) => x / D > 0 && x / D < 1); }).length !== 1) wrong++; }
    console.log(`\n${name}: ${cells.length} cells, ${shapes.size} shapes; ${tested - wrong} of ${tested} points in exactly one`);
    const least = Math.min(...[...shapes.keys()].map((k) => +k.split("|")[1]));
    for (const [k, c] of shapes) { const [a, v] = k.split("|"), same = new Set(a.split(" ").filter((x) => x && !isNaN(x))).size; console.log(`  ${String(c).padStart(2)} × ${a.padEnd(28)} volume ${(v / least).toFixed(7)} ${word(v / least)}${same === 1 ? "   <- six congruent faces" : ""}`); }
}
console.log("rho", RHO, "sigma", SIGMA);
run("five, 1/2 (rhombic icosahedron)", 5, 0.5, 0);
run("five, 1/2 + axis (triacontahedron)", 5, 0.5, Math.sqrt(5) / 2);
run("seven, 1/(2√ρ)", 7, uniteAt(7, 1, 3), 0);
run("seven, 1/√(2σ)", 7, squareAt(7, 2), 0);
run("seven, ½√σ", 7, uniteAt(7, 2, 3), 0);
run("seven, √(ρ/2)", 7, squareAt(7, 3), 0);
const H = uniteAt(7, 2, 3); run("seven, ½√σ + centering axis", 7, H, centerBy(7, H, 2));
run("seven, ½√σ + axis of one edge", 7, H, Math.hypot(1, H));
