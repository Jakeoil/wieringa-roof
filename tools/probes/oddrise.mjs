// Does the pentagrid's and heptagrid's rise carry on to every odd n? DUAL-ROOF.md
//
//   node tools/probes/oddrise.mjs
const D = 180 / Math.PI, dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), len = (a) => Math.hypot(...a);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const { polarZonohedron } = await import("../../dist/zonohedra.js");
for (const n of [3, 5, 7, 9, 11, 13, 15, 101]) {
    const m = (n - 1) / 2, x = 2 * Math.cos(Math.PI / n), h = x / 2 / Math.sqrt(1 + x), L = Math.hypot(1, h);
    const g = (j) => [Math.cos(2 * Math.PI * j / n), Math.sin(2 * Math.PI * j / n), h], cos = (a, b) => dot(a, b) / len(a) / len(b);
    const fold = (a, b, c) => { const p = (v) => v.map((q, i) => q - a[i] * dot(a, v) / dot(a, a)); return Math.acos(cos(p(b), p(c))) * D; };
    const up = [0, 0, L], wall = Math.abs(Math.abs(cos(g(0), up)) - Math.abs(cos(g(0), g(m)))), sharp = Math.abs(fold(g(0), g(m), g(m + 1)) - 360 / n);
    // Is the slab's piece under rhomb 1 the cap gem 1mm? Same three cosines up to turning edges round.
    const sig = (A) => { const c = [cos(A[0], A[1]), cos(A[1], A[2]), cos(A[0], A[2])]; return c.map((q) => Math.abs(q).toFixed(9)).sort().join() + Math.sign(c[0] * c[1] * c[2]); };
    const same = n > 3 ? sig([g(0), g(1), up]) === sig([g(0), g(1), g(m + 1)]) : "–";
    let centered = 0, all = 0; const radii = new Set();
    for (const f of polarZonohedron(n, h, L)) { all++; const [a, b, , d] = f.corners, N = cross(b.map((q, i) => q - a[i]), d.map((q, i) => q - a[i])), c = [0, 1, 2].map((i) => f.corners.reduce((s, p) => s + p[i], 0) / 4); if (len(cross(c, N)) / len(N) < 1e-8) { centered++; radii.add((Math.abs(dot(c, N)) / len(N)).toFixed(6)); } }
    const exact = [...Array(m).keys()].map((i) => i + 1).filter((k) => { const t = Math.atan(Math.sqrt(1 + 1 / h / h) / Math.tan(Math.PI * k / n)) * n / Math.PI; return Math.abs(t - Math.round(t)) < 1e-8; });
    console.log(`n ${String(n).padStart(3)}  rise ${h.toFixed(6)}  edge ${L.toFixed(4)}  walls = rhomb ${m}: ${wall < 1e-12 ? "yes" : "NO"}  ${n} close up: ${sharp < 1e-9 ? "yes" : "NO"}  slab piece 1 = gem 1${m}${m}: ${same}  centered ${centered} of ${all}, ${radii.size} sphere${radii.size > 1 ? "s" : ""}  families in n-ths: ${exact.join(",")} of ${m}`);
}
console.log("limit", 1 / Math.sqrt(3), " rhombic dodecahedron's cosine", 1 / 3, " n = 3 rhomb cosine", (-0.5 + 0.125) / 1.125);
