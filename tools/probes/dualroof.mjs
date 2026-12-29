// The dual roof: join the centers of the rhombs round every vertex. DUAL-ROOF.md.
//
//   node tools/probes/dualroof.mjs
//
// For each interior vertex star: is the dual face flat, and if not, which creases
// make flat panels of it? Edge S = 0.5257, L = 0.8507 (half the rhomb's diagonals).
import { makeDirections, collectRhombs } from "../../vendor/pentagrid/lib/grow.js";

const s5 = Math.sqrt(5), J = [0, 1, 2, 3, 4];
const E = J.map((j) => [2 / s5 * Math.cos(2 * Math.PI * j / 5), 2 / s5 * Math.sin(2 * Math.PI * j / 5), 1 / s5]);
const dirs = makeDirections(false, 5);
const pos = (K) => [0, 1, 2].map((i) => K.reduce((a, k, j) => a + k * E[j][i], 0));
const sub = (a, b) => a.map((x, i) => x - b[i]);
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(...a);
const side = (l) => (Math.abs(l - 0.525731) < 1e-5 ? "S" : Math.abs(l - 0.850651) < 1e-5 ? "L" : l.toFixed(4));

/** worst distance from the polygon's mean plane, its tilt, sides and angles */
function measure(c) {
    const n = c.length, m = [0, 1, 2].map((i) => c.reduce((a, p) => a + p[i], 0) / n);
    let N = [0, 0, 0];
    for (let i = 0; i < n; i++) N = N.map((v, k) => v + cross(sub(c[i], m), sub(c[(i + 1) % n], m))[k]);
    N = N.map((v, _, a) => v / len(a));
    return {
        off: Math.max(...c.map((p) => Math.abs(dot(sub(p, m), N)))),
        tilt: Math.acos(Math.min(1, Math.abs(N[2]))) * 180 / Math.PI,
        up: N[2],
        sides: c.map((p, i) => side(len(sub(p, c[(i + 1) % n])))).join(" "),
        angles: c.map((p, i) => {
            const a = sub(c[(i + n - 1) % n], p), b = sub(c[(i + 1) % n], p);
            return Math.round(Math.acos(dot(a, b) / len(a) / len(b)) * 180 / Math.PI);
        }).join("/"),
    };
}

/** every way to cut a polygon into flat panels with non-crossing diagonals, fewest first */
function panelings(c) {
    const n = c.length, flat = (ix) => measure(ix.map((i) => c[i])).off < 1e-9;
    const out = [], seen = new Set();
    const rec = (todo, done) => {
        if (!todo.length) {
            const k = done.map((d) => [...d].sort().join("")).sort().join("|");
            if (!seen.has(k)) { seen.add(k); out.push(done); }
            return;
        }
        const [h, ...rest] = todo;
        if (flat(h)) return rec(rest, [...done, h]);
        for (let i = 0; i < h.length; i++) for (let j = i + 2; j < h.length; j++) {
            if (i === 0 && j === h.length - 1) continue;
            rec([h.slice(i, j + 1), [...h.slice(j), ...h.slice(0, i + 1)], ...rest], done);
        }
    };
    rec([J.concat(5, 6, 7, 8, 9).slice(0, n)], []);
    const least = Math.min(...out.map((d) => d.length));
    return { least, best: out.filter((d) => d.length === least) };
}

function run(name, gamma, r = 40) {
    const shift = Math.round(gamma.reduce((a, b) => a + b));
    const T = collectRhombs({ n: 5, directions: dirs, gamma }, { xMin: -r, xMax: r, yMin: -r, yMax: r }, {});
    const V = new Map();
    for (const t of T) {
        const ps = t.kTuples.map(pos), c = [0, 1, 2].map((i) => ps.reduce((a, p) => a + p[i], 0) / 4);
        t.kTuples.forEach((K, i) => {
            const k = K.join();
            if (!V.has(k)) V.set(k, { K, p: ps[i], f: [] });
            const o = V.get(k), u = sub(ps[(i + 1) % 4], o.p), v = sub(ps[(i + 3) % 4], o.p);
            const flatAng = Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(u[0], u[1]) / Math.hypot(v[0], v[1])) * 180 / Math.PI;
            o.f.push({ c, a: Math.round(flatAng / 36), th: Math.atan2(c[1] - o.p[1], c[0] - o.p[0]) });
        });
    }
    const S = {}, sides = {}; let total = 0, inverted = 0;
    for (const o of V.values()) {
        if (o.f.reduce((s, f) => s + f.a, 0) !== 10) continue; // cut by the edge
        total++;
        o.f.sort((a, b) => a.th - b.th);
        const code = o.f.map((f) => f.a), n = code.length;
        let best = "9";
        for (let i = 0; i < n; i++) for (const q of [[...code.slice(i), ...code.slice(0, i)]]) for (const z of [q, [...q].reverse()]) if (z.join("") < best) best = z.join("");
        const idx = o.K.reduce((a, b) => a + b) - shift, c = o.f.map((f) => f.c), m = measure(c);
        if (m.up <= 0) inverted++;
        for (const s of m.sides.split(" ")) sides[s] = (sides[s] ?? 0) + 1;
        const key = `${idx === 1 || idx === 4 ? "extreme" : "middle "} ${best}`;
        (S[key] ??= { n: 0, worst: 0, c, m, lv: c.map((p) => Math.round(p[2] * s5) - shift) }).n++;
        S[key].worst = Math.max(S[key].worst, m.off);
    }
    console.log(`\n${name}: ${total} dual faces, sides ${JSON.stringify(sides)}, facing down ${inverted}`);
    for (const [k, q] of Object.entries(S).sort((a, b) => b[1].n - a[1].n)) {
        const flat = q.worst < 1e-9;
        console.log(`${k.padEnd(16)} ${(100 * q.n / total).toFixed(1).padStart(5)}%  ${flat ? "flat" : "BENT " + q.worst.toFixed(3)}  sides ${q.m.sides}  angles ${q.m.angles}  levels ${q.lv.join("")}  tilt ${q.m.tilt.toFixed(1)}`);
        if (!flat) {
            const p = panelings(q.c);
            console.log(`     fewest flat panels ${p.least}, ${p.best.length} way(s)`);
            for (const w of p.best) console.log("       " + w.map((ix) => { const m = measure(ix.map((i) => q.c[i])); return `[${m.sides} · ${m.angles} · lv ${ix.map((i) => q.lv[i]).join("")} · tilt ${m.tilt.toFixed(1)}]`; }).join(" + "));
        }
    }
}

run("sun", Array(5).fill(0.2));
run("star", Array(5).fill(0.4));
run("deca", [0, 0.001, -0.001, -0.001, 0.001]);
