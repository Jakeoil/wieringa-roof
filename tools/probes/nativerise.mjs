// What makes 1/2 the pentagrid's rise, and what the same tests say for seven. DUAL-ROOF.md
//
//   node tools/probes/nativerise.mjs
const D = 180 / Math.PI, cs = (n, k) => Math.cos(2 * Math.PI * k / n), RHO = 2 * Math.cos(Math.PI / 7), SIGMA = RHO ** 2 - 1;
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), len = (a) => Math.hypot(...a);
const gen = (n, h) => [...Array(n).keys()].map((j) => [cs(n, j), Math.sin(2 * Math.PI * j / n), h]);
const TYPES = { 5: { 113: [0, 1, 2], 122: [0, 1, 3] }, 7: { 115: [0, 1, 2], 124: [0, 1, 3], 133: [0, 1, 4], 223: [0, 2, 4] } };
// dihedral of a hexahedron along each of its three edges
const dihedrals = (E) => [0, 1, 2].map((i) => { const a = E[i], u = [E[(i + 1) % 3], E[(i + 2) % 3]].map((b) => b.map((x, k) => x - a[k] * dot(a, b) / dot(a, a))); return Math.acos(dot(u[0], u[1]) / len(u[0]) / len(u[1])) * D; });
const show = (n, h) => {
    const v = gen(n, h), L = Math.hypot(1, h), S = Math.sqrt(1 + 1 / h / h), m = (n - 1) / 2;
    const th = [...Array(m).keys()].map((i) => Math.atan(S / Math.tan(Math.PI * (i + 1) / n)) * D);
    // checked against the vectors: the other generators seen end-on along generator 0
    th.forEach((t, i) => { const a = v[0], b = v[i + 1], u = b.map((x, k) => x - a[k] * dot(a, b) / L / L), up = [-h / L, 0, 1 / L]; const got = Math.atan2(Math.abs(u[1]), dot(u, up)) * D; if (Math.abs(got - t) > 1e-9) console.log("  x formula", got, t); });
    console.log(`  end-on angles ${th.map((x) => x.toFixed(3)).join(" ")}   face angles ${[...Array(m).keys()].map((i) => (Math.acos((cs(n, i + 1) + h * h) / L / L) * D).toFixed(2)).join(" ")}`);
    for (const [k, s] of Object.entries(TYPES[n])) { const E = s.map((j) => v[j]), sum = E.reduce((p, q) => p.map((x, i) => x + q[i])); console.log(`    ${k}: dihedrals ${dihedrals(E).map((x) => x.toFixed(3)).join(" ")}   up-diagonal² ${(dot(sum, sum) / L / L).toFixed(4)} edges²`); }
};
const mean = (n) => 1 / Math.sqrt(n - 1), even = (n) => Math.sqrt((n - 2) / (2 * (n + 1)));
console.log("n = 5\n rise 1/2; mean rule", mean(5), "even-star rule", even(5), "pair rule", Math.sqrt(-(cs(5, 1) + cs(5, 2)) / 2)); show(5, 0.5);
console.log("n = 7");
for (const [name, h] of [["1/(2√ρ)  rhombs 1 = 3", 1 / 2 / Math.sqrt(RHO)], ["1/√6  mean rule", mean(7)], ["√5/4  even star with axis", even(7)], ["1/√2  shadow of the 7-cube", Math.SQRT1_2], ["½√σ  rhombs 2 = 3", Math.sqrt(SIGMA) / 2]]) {
    const v = gen(7, h), L2 = 1 + h * h, o = v.slice(1).reduce((p, q) => p.map((x, i) => x + q[i]));
    console.log(` rise ${name} = ${h.toFixed(4)}   edge · sum of the others ${dot(v[0], o).toFixed(4)}   spread: sideways ${3.5} up ${(7 * h * h + L2).toFixed(4)} with an axis edge, ${(7 * h * h).toFixed(4)} without`); show(7, h);
}
// Is any rise as good as 1/2 is for five: every fold a rational part of a turn?
const near = (x, M) => { for (let m = 1; m <= M; m++) if (Math.abs(x * m / 180 - Math.round(x * m / 180)) < 1e-8 * m) return `${Math.round(x * m / 180)}/${m}`; return null; };
for (const n of [5, 7]) {
    const found = new Map(), M = 180;
    for (let m = 3; m <= M; m++) for (let a = 1; 2 * a < m; a++) {
        const S = Math.tan(Math.PI * a / m) * Math.tan(Math.PI / n); if (S <= 1 + 1e-9) continue;
        const r = [...Array((n - 1) / 2).keys()].map((i) => near(Math.atan(S / Math.tan(Math.PI * (i + 1) / n)) * D, M)), hits = r.filter(Boolean).length;
        if (hits > 1) found.set((1 / Math.sqrt(S * S - 1)).toFixed(6), r.map((x) => x ?? "–").join(" "));
    }
    console.log(`n = ${n}: rises with two or more end-on angles rational (parts of 180°, denominators to ${M}): ${[...found].map(([h, r]) => `${h}: ${r}`).join("; ") || "none"}`);
}
// the same for one hexahedron at a time, since its dihedrals are sums and differences
for (const n of [5, 7]) for (const [k, s] of Object.entries(TYPES[n])) {
    const f = (h) => dihedrals(s.map((j) => gen(n, h)[j])), out = new Set(), H = [...Array(121).keys()].map((i) => 0.05 * 60 ** (i / 120)), F = H.map(f);
    for (let e = 0; e < 3; e++) for (let m = 2; m <= 60; m++) for (let a = 1; a < m; a++) for (let i = 0; i < 120; i++) {
        const t = 180 * a / m; if ((F[i][e] - t) * (F[i + 1][e] - t) > 0) continue;
        let lo = H[i], hi = H[i + 1], sg = Math.sign(F[i][e] - t); for (let q = 0; q < 50; q++) { const c = (lo + hi) / 2; if (Math.sign(f(c)[e] - t) === sg) lo = c; else hi = c; }
        const r = f(lo).map((x) => near(x, 60)); if (r.every(Boolean)) out.add(`${lo.toFixed(5)} (${r.join(" ")})`);
    }
    console.log(`  ${k}: all three dihedrals rational at ${[...out].slice(0, 12).join(", ") || "no rise from 0.05 to 3"}${out.size > 12 ? ` … ${out.size} in all` : ""}`);
}
// The rise that has the hexahedron in n-ths: S = 1 + 2/x, h = x / 2√(1 + x), x the first diagonal
console.log("\nthe n-ths rise, h = x / 2√(1 + x)");
for (const [n, name, x, cap] of [[5, "φ", 2 * Math.cos(Math.PI / 5), "122"], [7, "ρ", RHO, "133"]]) {
    const h = x / 2 / Math.sqrt(1 + x), S = Math.sqrt(1 + 1 / h / h), m = (n - 1) / 2, T = (k) => Math.tan(Math.PI * k / n);
    console.log(` n = ${n}, x = ${name}: h = ${h.toFixed(6)}; S = ${S.toFixed(9)}, 1 + 2/x = ${(1 + 2 / x).toFixed(9)}, tan(π/n)·tan(${m}π/n) = ${(T(1) * T(m)).toFixed(9)}`); show(n, h);
    // copies of the cap cell turned about its sharp edge: does one face land on the next cell's?
    const E = TYPES[n][cap].map((j) => gen(n, h)[j]), d = dihedrals(E), i = d.indexOf(Math.min(...d)), a = E[i].map((q) => q / len(E[i])), [p, q] = [E[(i + 1) % 3], E[(i + 2) % 3]];
    const turn = (w, t) => { const c = Math.cos(t), s = Math.sin(t), k = dot(a, w) * (1 - c), z = [a[1] * w[2] - a[2] * w[1], a[2] * w[0] - a[0] * w[2], a[0] * w[1] - a[1] * w[0]]; return w.map((e, r) => e * c + z[r] * s + a[r] * k); };
    const off = Math.min(...[1, -1].map((s) => len(turn(p, s * 2 * Math.PI / n).map((e, r) => e - q[r]))));
    console.log(`    ${n} of the ${cap} about one edge: faces miss by ${off.toExponential(1)}`);
}
