// The dual roof page — DUAL-ROOF.md.
//
// The patch comes from the reticulum: a γ and a radius, no seed and no generation. The
// roof is ghosted and the dual, made by joining its rhomb centers, stands in it. The
// geometry is `pentapatch.ts` and `dualroof.ts`, both checked in node; what is here is
// the drawing, the controls, and the rule for a γ this page cannot draw.

import * as THREE from "three";
import { loadPrefs, savePrefs, resetPrefs } from "./prefs.js";
import { BUILD_ID } from "./build-id.js";
import { FIVE_COLORS, tileFill } from "./geometry.js";
import { paletteOptions } from "./schemes.js";
import { surfacePositions } from "./roofgeom.js";
import { createRoofView } from "./roofview.js";
import { metalSky } from "./goldenview.js";
import { pentaPatch, penroseSum } from "./pentapatch.js";
import type { PentaRoof } from "./pentapatch.js";
import { dualRoof } from "./dualroof.js";
import type { DualFace, DualKind, DualRoof } from "./dualroof.js";
import { solveFilm } from "./film.js";
import type { Film } from "./film.js";
import type { V3 } from "./solids.js";
import { createGammaSet } from "../vendor/pentagrid/lib/gamma.js";
import { mountFloatingReticulum } from "../vendor/pentagrid/lib/reticulum.js";

const el = <T extends HTMLElement>(id: string): T => {
    const found = document.getElementById(id);
    if (!found) throw new Error(`missing element #${id} (stale cached script?)`);
    return found as T;
};

/**
 * The regular patches worth a button. The reticulum's own catalog has the first three,
 * and the singular ones as well. `deca` is the cartwheel: a hair off γ = 0, so
 * the cartwheel is there and every point of the grid still has only two lines through it.
 */
const PATCHES: ReadonlyArray<readonly [string, string, readonly number[]]> = [
    ["sun", "Sun", [0.2, 0.2, 0.2, 0.2, 0.2]],
    ["star", "Star", [0.4, 0.4, 0.4, 0.4, 0.4]],
    ["deca", "Cartwheel", [0, 0.001, -0.001, -0.001, 0.001]],
];
/** Jake's anti-Penrose, Σγ half way between whole numbers: 100, 300 and 500 on the dials. */
const ANTI: typeof PATCHES = [
    ["sun*", "Sun*", [0.1, 0.1, 0.1, 0.1, 0.1]],
    ["star*", "Star*", [0.3, 0.3, 0.3, 0.3, 0.3]],
    ["flower", "Flower", [0.5, 0.5, 0.5, 0.5, 0.5]],
];

const MIN_RADIUS = 6;
const MAX_RADIUS = 40;

const PREFS_KEY = "wr-dualroof";
const DEFAULTS = {
    gamma: [...PATCHES[0][2]] as number[],
    radius: 12,
    palette: "screen",
    roof: 0.2,
    dual: 1,
    sharp: 1,
    edges: true,
    creases: true,
    balls: "black",
    sticks: "gridline",
};
const prefs = loadPrefs(PREFS_KEY, DEFAULTS);
if (prefs.gamma.length !== 5 || !prefs.gamma.every(Number.isFinite)) prefs.gamma = [...DEFAULTS.gamma];

const statusEl = el<HTMLElement>("status");
const legendEl = el<HTMLElement>("legend");
const paletteSel = el<HTMLSelectElement>("palette");
const roofRange = el<HTMLInputElement>("roof");
const dualRange = el<HTMLInputElement>("dual");
const sharpRange = el<HTMLInputElement>("sharp");
const edgesChk = el<HTMLInputElement>("edges");
const creasesChk = el<HTMLInputElement>("creases");
const ballsSel = el<HTMLSelectElement>("balls");
const sticksSel = el<HTMLSelectElement>("sticks");
const radiusBox = el<HTMLInputElement>("radius");

// ── color ─────────────────────────────────────────────────────────
//
// The three extremes wear the rhomb-group palette, so a pentagon, rhombus or golden
// triangle matches the star, boat or diamond it stands on. The rest are quiet, and the
// bent kinds are one family, since what they have in common is the thing to see. Off
// Penrose there are no groups, and the same three shapes keep the same three colors.

const MIDDLE: Partial<Record<DualKind, string>> = {
    triangle: "#f2f0ea", pentagon: "#c9c5bb",
    square: "#b9c4e4", decagon: "#d98fa6",
    five: "#b7d3cb", six: "#8fbcb0", seven: "#649c8f", eight: "#437a6e", nine: "#2b5a50",
};
const GROUP: Partial<Record<DualKind, string>> = {
    star: "Pe5", boat: "Pe3", diamond: "Pe1", pentagon: "Pe5", rhombus: "Pe3", golden: "Pe1",
};
const colorOf = (k: DualKind): string =>
    (k === "pentagon" && dual!.terraces > 2 ? undefined : MIDDLE[k]) ??
    tileFill("groups", paletteSel.value, false, GROUP[k]!, true);

const NAMES: ReadonlyArray<readonly [DualKind, string]> = [
    ["star", "pentagon, on a star"],
    ["boat", "rhombus, on a boat"],
    ["diamond", "golden triangle, on a diamond"],
    ["triangle", "equilateral triangle"],
    ["golden", "golden triangle"],
    ["rhombus", "rhombus"],
    ["square", "square"],
    ["pentagon", "pentagon"],
    ["decagon", "decagon"],
    ["five", "five sides, bent"],
    ["six", "six sides, bent"],
    ["seven", "seven sides, bent"],
    ["eight", "eight sides, bent"],
    ["nine", "nine sides, bent"],
];

// ── the patch ─────────────────────────────────────────────────────

const rv = createRoofView(el<HTMLDivElement>("view"));
// Family 0 of the reticulum points up its panel and along +x here, so stand on the −x
// side and the two agree about which way is up.
rv.camera.position.set(-9, 0, 11);
// The shared view lights from above only, and this roof is worth seeing from below.
{
    const under = new THREE.DirectionalLight(0xffffff, 1.3);
    under.position.set(-4, 6, -10);
    rv.scene.add(under);
}

// The library's guard steps γ off a singular point by nudging offsets, which can leave
// Σγ off a whole number and the page giving the wrong reason. `take` refuses instead.
const set = createGammaSet({ n: 5, sum: 1, guard: false });
let radius = Math.min(MAX_RADIUS, Math.max(MIN_RADIUS, Math.round(prefs.radius)));

let roof: PentaRoof | null = null;
let dual: DualRoof | null = null;
let took = 0;
/** why the picture is not of the γ on the dials, or "" when it is */
let held = "";
/** the γ the picture is of */
let shown: number[] = [];

/**
 * Take the patch the reticulum asks for, or keep the last good one and say why.
 *
 * A singular grid has no answer where three lines meet, so it is refused. The dials pass
 * through such points on the way to somewhere else, so it may not blank the page.
 */
function take(): void {
    const t0 = performance.now();
    const gamma = set.values();
    const d = pentaPatch({ gamma, radius, flip: set.getHeightFlip() });
    if (!d) { held = "no rhombs here"; return; }
    if (d.singular) {
        held = `this γ is singular — ${d.singular} point${d.singular === 1 ? "" : "s"} where three or more grid lines meet`;
        return;
    }
    roof = d;
    dual = dualRoof(d);
    shown = gamma;
    held = "";
    took = performance.now() - t0;
}

// ── drawing ───────────────────────────────────────────────────────

const lines = (pairs: readonly [number, number][], D: DualRoof, color: number): THREE.LineSegments => {
    const pos: number[] = [];
    for (const [a, b] of pairs) pos.push(...D.centers[a], ...D.centers[b]);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color }));
};

/** Films already solved, by face and mesh. There are at most a few dozen. */
const films = new Map<string, Film>();

/**
 * How finely to cut a bent face. The solving is once per kind of face and costs nothing;
 * it is the drawing, multiplied by every copy, that has to be held down as the patch grows.
 */
const cuts = (): number => (radius <= 14 ? 8 : radius <= 24 ? 5 : 3);

function filmOf(f: DualFace, D: DualRoof): Film {
    const n = cuts(), k = `${f.key}|${n}`;
    let film = films.get(k);
    if (!film) {
        const back = f.order.map((_, i) => f.order.indexOf(i));
        film = solveFilm(
            f.order.map((i) => D.centers[f.corners[i]]),
            f.panels.map((p) => p.map((i) => back[i])), n,
        );
        films.set(k, film);
    }
    return film;
}

/** A film at one sharpness: heights, and a normal for every corner of every triangle. */
interface Shaped { film: Film; z: number[]; normals: number[] }

function shape(film: Film, sharp: number): Shaped {
    const z = film.film.map((v, i) => v + (film.creased[i] - v) * sharp);
    const smooth = z.map(() => [0, 0, 0]);
    const own = film.tris.map(([a, b, c]) => {
        const ux = film.xy[b][0] - film.xy[a][0], uy = film.xy[b][1] - film.xy[a][1], uz = z[b] - z[a];
        const vx = film.xy[c][0] - film.xy[a][0], vy = film.xy[c][1] - film.xy[a][1], vz = z[c] - z[a];
        const up = Math.sign(ux * vy - uy * vx);
        const n = [(uy * vz - uz * vy) * up, (uz * vx - ux * vz) * up, (ux * vy - uy * vx) * up];
        for (const v of [a, b, c]) for (let k = 0; k < 3; k++) smooth[v][k] += n[k];
        const l = Math.hypot(...n);
        return n.map((x) => x / l);
    });
    const normals: number[] = [];
    film.tris.forEach((t, i) => {
        for (const v of t) {
            const l = Math.hypot(...smooth[v]);
            // the shading sharpens with the shape, or a crease would arrive already lit
            const n = own[i].map((x, k) => x * sharp + (smooth[v][k] / l) * (1 - sharp));
            const m = Math.hypot(...n);
            normals.push(n[0] / m, n[1] / m, n[2] / m);
        }
    });
    return { film, z, normals };
}

/** Where a face stands relative to the one its film was solved on: turned, moved, or mirrored. */
function placing(f: DualFace, D: DualRoof, film: Film): { at(x: number, y: number, z: number): V3; turn(n: number[]): V3 } {
    const [p0, p1, p2] = [0, 1, 2].map((i) => D.centers[f.corners[f.order[i]]]);
    const [c0, c1, c2] = film.corners;
    const ax = c1[0] - c0[0], ay = c1[1] - c0[1], bx = c2[0] - c0[0], by = c2[1] - c0[1];
    const det = ax * by - ay * bx;
    const X = [p1[0] - p0[0], p2[0] - p0[0]], Y = [p1[1] - p0[1], p2[1] - p0[1]];
    const xx = (X[0] * by - X[1] * ay) / det, xy = (X[1] * ax - X[0] * bx) / det;
    const yx = (Y[0] * by - Y[1] * ay) / det, yy = (Y[1] * ax - Y[0] * bx) / det;
    return {
        at: (x, y, z) => {
            const u = x - c0[0], v = y - c0[1];
            return [p0[0] + xx * u + xy * v, p0[1] + yx * u + yy * v, p0[2] + z - c0[2]];
        },
        turn: (n) => [xx * n[0] + xy * n[1], yx * n[0] + yy * n[1], n[2]],
    };
}

/** The Exceptional page's sizes, so a stick is a stick on both. */
const BALL = 0.062, STICK = 0.026;

/**
 * The dual roof's own frame: a ball at every corner and a stick along every edge.
 *
 * A stick wears its gridline's color, the one that family has on the reticulum, because
 * it is a piece of that line. Follow one color from stick to stick and you are following
 * one line of the grid. The two are chosen separately and neither needs the faces.
 */
function frameOf(D: DualRoof): void {
    const m = new THREE.Matrix4();
    // an edge has two ends, and a corner that ends no edge is a rhomb at the rim whose
    // faces are all missing, which would leave its ball floating
    const used = [...new Set(D.edges.flat())];
    if (ballsSel.value !== "none") {
        const mesh = new THREE.InstancedMesh(
            new THREE.IcosahedronGeometry(BALL, used.length > 2500 ? 1 : 2),
            new THREE.MeshStandardMaterial({
                color: 0x17181c, metalness: 0.35, roughness: 0.28,
                envMap: metalSky(), envMapIntensity: 0.9,
            }),
            used.length,
        );
        used.forEach((c, i) => mesh.setMatrixAt(i, m.makeTranslation(...D.centers[c])));
        rv.add(mesh);
    }
    if (sticksSel.value !== "none") {
        const colored = sticksSel.value === "gridline";
        const mesh = new THREE.InstancedMesh(
            new THREE.CylinderGeometry(STICK, STICK, 1, used.length > 2500 ? 6 : 10, 1, true),
            new THREE.MeshStandardMaterial(colored
                ? { color: 0xffffff, roughness: 0.42, metalness: 0.12, envMap: metalSky() }
                : { color: 0x17181c, roughness: 0.28, metalness: 0.35, envMap: metalSky(), envMapIntensity: 0.9 }),
            D.edges.length,
        );
        const five = FIVE_COLORS.map((c) => new THREE.Color(c));
        const up = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3();
        const q = new THREE.Quaternion(), s = new THREE.Vector3();
        D.edges.forEach(([i, j], e) => {
            a.set(...D.centers[i]);
            b.set(...D.centers[j]);
            const along = b.clone().sub(a), l = along.length();
            q.setFromUnitVectors(up, along.divideScalar(l));
            mesh.setMatrixAt(e, m.compose(a.add(b).multiplyScalar(0.5), q, s.set(1, l, 1)));
            if (colored) mesh.setColorAt(e, five[D.families[e]]);
        });
        rv.add(mesh);
    }
}

function draw(): void {
    rv.clear();
    if (!roof || !dual) return;

    const roofAlpha = Number(roofRange.value), dualAlpha = Number(dualRange.value);
    const sharp = Number(sharpRange.value);
    const creaseLines: number[] = [];

    const shaped = new Map<string, Shaped>();
    if (dualAlpha > 0 || (creasesChk.checked && sharp > 0)) {
        const pos: number[] = [], nrm: number[] = [], col: number[] = [];
        const c = new THREE.Color();
        for (const f of dual.faces) {
            c.set(colorOf(f.kind));
            if (f.flat) {
                const p = f.corners.map((i) => dual!.centers[i]);
                const u = [0, 1, 2].map((k) => p[1][k] - p[0][k]), v = [0, 1, 2].map((k) => p[2][k] - p[0][k]);
                const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
                const l = Math.hypot(...n);
                for (let i = 1; i + 1 < p.length; i++) for (const q of [p[0], p[i], p[i + 1]]) {
                    pos.push(...q);
                    nrm.push(n[0] / l, n[1] / l, n[2] / l);
                    col.push(c.r, c.g, c.b);
                }
                continue;
            }
            let sh = shaped.get(f.key);
            if (!sh) shaped.set(f.key, (sh = shape(filmOf(f, dual), sharp)));
            const { film, z, normals } = sh;
            const place = placing(f, dual, film);
            const where = film.xy.map(([x, y], i) => place.at(x, y, z[i]));
            // counter-clockwise from above, whichever way round it was solved
            const [a, b, d] = film.tris[0].map((i) => where[i]);
            const ccw = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0;
            film.tris.forEach((t, i) => {
                for (const j of ccw ? [0, 1, 2] : [0, 2, 1]) {
                    pos.push(...where[t[j]]);
                    nrm.push(...place.turn(normals.slice((i * 3 + j) * 3, (i * 3 + j) * 3 + 3)));
                    col.push(c.r, c.g, c.b);
                }
            });
            for (const run of film.creases) for (let i = 0; i + 1 < run.length; i++) {
                creaseLines.push(...where[run[i]], ...where[run[i + 1]]);
            }
        }
        if (dualAlpha > 0) {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
        g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
        rv.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: 0.62, metalness: 0.04,
            side: THREE.DoubleSide,
            transparent: dualAlpha < 1, opacity: dualAlpha, depthWrite: dualAlpha === 1,
            // the edges are coplanar with the faces, and this is what keeps them on top
            polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
        })));
        }
    }
    frameOf(dual);
    if (edgesChk.checked) rv.add(lines(dual.edges, dual, 0x2b2e35));
    // A crease fades out as the face loses it, and a film has none to draw.
    if (creasesChk.checked && sharp > 0) {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(creaseLines, 3));
        rv.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({
            color: 0xffffff, transparent: sharp < 1, opacity: sharp,
        })));
    }

    if (roofAlpha > 0) {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(surfacePositions(roof).pos, 3));
        g.translate(-roof.offset[0], -roof.offset[1], -roof.offset[2]);
        g.computeVertexNormals();
        const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
            color: 0x8d93a5, roughness: 0.7, metalness: 0, flatShading: true,
            side: THREE.DoubleSide,
            transparent: roofAlpha < 1, opacity: roofAlpha, depthWrite: roofAlpha === 1,
            polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
        }));
        mesh.renderOrder = 1;
        rv.add(mesh);

        const seen = new Set<string>(), pos: number[] = [];
        for (const f of roof.faces) for (let i = 0; i < 4; i++) {
            const a = f.vids[i], b = f.vids[(i + 1) % 4], k = a < b ? `${a}|${b}` : `${b}|${a}`;
            if (seen.has(k)) continue;
            seen.add(k);
            pos.push(...roof.point(a), ...roof.point(b));
        }
        const lg = new THREE.BufferGeometry();
        lg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        const net = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({
            color: 0x5b6172, transparent: true, opacity: Math.min(1, roofAlpha * 1.5),
        }));
        net.renderOrder = 2;
        rv.add(net);
    }
}

function report(): void {
    legendEl.textContent = "";
    if (!roof || !dual) { statusEl.textContent = held; return; }
    const count = new Map<DualKind, number>();
    for (const f of dual.faces) count.set(f.kind, (count.get(f.kind) ?? 0) + 1);
    for (const [k, name] of NAMES) {
        if (!count.has(k)) continue;
        const item = document.createElement("span");
        const chip = document.createElement("i");
        chip.style.background = colorOf(k);
        item.append(chip, `${name} · ${count.get(k)}`);
        legendEl.appendChild(item);
    }
    const g = shown.map((v) => String(Number(v.toFixed(4)))).join(", ");
    statusEl.textContent =
        (held ? `Holding the last patch: ${held}. ` : "") +
        `${roof.faces.length} rhombi → ${dual.faces.length} dual faces, ${dual.edges.length} sides, ` +
        `${dual.creases.length} creases · γ = (${g}) · Σγ = ${Number(shown.reduce((a, b) => a + b, 0).toFixed(4))}${penroseSum(shown) === null ? ", not Penrose" : ""} · ${dual.terraces} terraces · ${took.toFixed(0)} ms`;
    statusEl.classList.toggle("held", held !== "");
}

const reach = (): number => {
    let r = 0;
    for (const c of dual?.centers ?? []) r = Math.max(r, Math.hypot(...c));
    return r;
};

function rebuild(reframe = false): void {
    take();
    draw();
    report();
    if (reframe) rv.frame(reach() * 1.2);
}

// The dials report every step of a drag, and one build per frame is all that shows.
let pending = false;
function soon(): void {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; rebuild(); });
}

// ── the reticulum ─────────────────────────────────────────────────

const watchers: Array<() => void> = [];
function setRadius(v: number): void {
    const want = Math.min(MAX_RADIUS, Math.max(MIN_RADIUS, Math.round(v) || DEFAULTS.radius));
    radiusBox.value = String(want);
    if (want === radius) return;
    radius = want;
    for (const w of watchers) w();
    rebuild(true);
}

const { panel } = mountFloatingReticulum(set, {
    colors: FIVE_COLORS,
    buttons: el<HTMLElement>("reticulum-buttons"),
    // Its own name: pentagrid's pages are on the same origin and store under theirs.
    id: "wr-dual-reticulum",
    x: () => Math.max(12, window.innerWidth - 330),
    y: 70,
    // There is no window for the patch to follow, so here the radius is always held.
    // Letting it go goes back to the default.
    patch: {
        radius: () => radius,
        setRadius,
        computed: () => radius,
        frozen: () => true,
        setFrozen: () => {},
        watch: (fn) => { watchers.push(fn); },
    },
});

/** A preset is the whole vector, so the held total has to be released first. */
function setGamma(g: readonly number[]): void {
    set.setLocked(-1);
    set.setValues(g);
    // then hold it again, so one dial cannot walk out of its class by itself
    set.setLocked(0);
}
setGamma(prefs.gamma);
set.onChange(soon);

for (const [host, list] of [["patches", PATCHES], ["anti", ANTI]] as const) for (const [name, label, gamma] of list) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.addEventListener("click", () => { setGamma(gamma); panel.setTitle(name); });
    el<HTMLElement>(host).appendChild(b);
}

// ── controls ──────────────────────────────────────────────────────

prefs.palette = paletteOptions(paletteSel, "groups", prefs.palette);
roofRange.value = String(prefs.roof);
dualRange.value = String(prefs.dual);
sharpRange.value = String(prefs.sharp);
edgesChk.checked = prefs.edges;
creasesChk.checked = prefs.creases;
radiusBox.value = String(radius);
ballsSel.value = prefs.balls;
if (!ballsSel.value) ballsSel.value = DEFAULTS.balls;
sticksSel.value = prefs.sticks;
if (!sticksSel.value) sticksSel.value = DEFAULTS.sticks;

radiusBox.addEventListener("change", () => setRadius(Number(radiusBox.value)));
paletteSel.addEventListener("change", () => { draw(); report(); });
for (const c of [roofRange, dualRange, sharpRange, edgesChk, creasesChk, ballsSel, sticksSel]) c.addEventListener("input", draw);

function persist(): void {
    savePrefs(PREFS_KEY, {
        gamma: shown.length ? shown : prefs.gamma,
        radius,
        palette: paletteSel.value,
        roof: Number(roofRange.value),
        dual: Number(dualRange.value),
        sharp: Number(sharpRange.value),
        edges: edgesChk.checked,
        creases: creasesChk.checked,
        balls: ballsSel.value,
        sticks: sticksSel.value,
    });
}
window.addEventListener("beforeunload", persist);
window.addEventListener("pagehide", persist);
el<HTMLButtonElement>("reset").addEventListener("click", () => {
    if (confirm("Reset the dual roof to default settings?")) {
        window.removeEventListener("beforeunload", persist);
        window.removeEventListener("pagehide", persist);
        resetPrefs(PREFS_KEY);
    }
});
window.addEventListener("resize", () => rv.resize());

console.log(`dualroof build ${BUILD_ID}`);
el<HTMLElement>("buildtag").textContent = `· build ${BUILD_ID}`;

rv.resize();
rebuild(true);
rv.start();
