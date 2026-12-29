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
import { pentaPatch, penroseSum } from "./pentapatch.js";
import type { PentaRoof } from "./pentapatch.js";
import { dualRoof } from "./dualroof.js";
import type { DualKind, DualRoof } from "./dualroof.js";
import { createGammaSet } from "../vendor/pentagrid/lib/gamma.js";
import { mountFloatingReticulum } from "../vendor/pentagrid/lib/reticulum.js";

const el = <T extends HTMLElement>(id: string): T => {
    const found = document.getElementById(id);
    if (!found) throw new Error(`missing element #${id} (stale cached script?)`);
    return found as T;
};

/**
 * The regular Penrose patches worth a button. The reticulum's own catalog has these
 * three and the singular ones as well. `deca` is the cartwheel: a hair off γ = 0, so
 * the cartwheel is there and every point of the grid still has only two lines through it.
 */
const PATCHES: ReadonlyArray<readonly [string, string, readonly number[]]> = [
    ["sun", "Sun", [0.2, 0.2, 0.2, 0.2, 0.2]],
    ["star", "Star", [0.4, 0.4, 0.4, 0.4, 0.4]],
    ["deca", "Cartwheel", [0, 0.001, -0.001, -0.001, 0.001]],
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
    edges: true,
    creases: true,
};
const prefs = loadPrefs(PREFS_KEY, DEFAULTS);
if (prefs.gamma.length !== 5 || !prefs.gamma.every(Number.isFinite)) prefs.gamma = [...DEFAULTS.gamma];

const statusEl = el<HTMLElement>("status");
const legendEl = el<HTMLElement>("legend");
const paletteSel = el<HTMLSelectElement>("palette");
const roofRange = el<HTMLInputElement>("roof");
const dualRange = el<HTMLInputElement>("dual");
const edgesChk = el<HTMLInputElement>("edges");
const creasesChk = el<HTMLInputElement>("creases");
const radiusBox = el<HTMLInputElement>("radius");

// ── color ─────────────────────────────────────────────────────────
//
// The three extremes wear the rhomb-group palette, so a pentagon, rhombus or golden
// triangle matches the star, boat or diamond it stands on. The rest are quiet, and the
// three bent kinds are one family, since what they have in common is the thing to see.

const MIDDLE: Partial<Record<DualKind, string>> = {
    triangle: "#f2f0ea", pentagon: "#c9c5bb",
    five: "#b7d3cb", six: "#8fbcb0", seven: "#649c8f",
};
const GROUP: Partial<Record<DualKind, string>> = { star: "Pe5", boat: "Pe3", diamond: "Pe1" };
const colorOf = (k: DualKind): string =>
    MIDDLE[k] ?? tileFill("groups", paletteSel.value, false, GROUP[k]!, true);

const NAMES: ReadonlyArray<readonly [DualKind, string]> = [
    ["star", "pentagon, on a star"],
    ["boat", "rhombus, on a boat"],
    ["diamond", "golden triangle, on a diamond"],
    ["triangle", "equilateral triangle"],
    ["pentagon", "pentagon, between extremes"],
    ["five", "five sides, creased"],
    ["six", "six sides, creased"],
    ["seven", "seven sides, creased"],
];

// ── the patch ─────────────────────────────────────────────────────

const rv = createRoofView(el<HTMLDivElement>("view"));
// Family 0 of the reticulum points up its panel and along +x here, so stand on the −x
// side and the two agree about which way is up.
rv.camera.position.set(-9, 0, 11);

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
 * Two γ are refused: a sum that is not a whole number is not Penrose, and a singular
 * grid has no answer where three lines meet. The dials pass through both on the way to
 * somewhere else, so neither may blank the page.
 */
function take(): void {
    const t0 = performance.now();
    const gamma = set.values();
    if (penroseSum(gamma) === null) {
        held = "Σγ is not a whole number, so this is not a Penrose tiling";
        return;
    }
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

function draw(): void {
    rv.clear();
    if (!roof || !dual) return;

    const roofAlpha = Number(roofRange.value), dualAlpha = Number(dualRange.value);

    if (dualAlpha > 0) {
        const pos: number[] = [], col: number[] = [];
        const c = new THREE.Color();
        for (const f of dual.faces) {
            c.set(colorOf(f.kind));
            for (const p of f.panels) {
                for (let i = 1; i + 1 < p.length; i++) {
                    for (const k of [p[0], p[i], p[i + 1]]) {
                        pos.push(...dual.centers[f.corners[k]]);
                        col.push(c.r, c.g, c.b);
                    }
                }
            }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
        g.computeVertexNormals();
        rv.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: 0.62, metalness: 0.04, flatShading: true,
            side: THREE.DoubleSide,
            transparent: dualAlpha < 1, opacity: dualAlpha, depthWrite: dualAlpha === 1,
            // the edges are coplanar with the faces, and this is what keeps them on top
            polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
        })));
    }
    if (edgesChk.checked) rv.add(lines(dual.edges, dual, 0x2b2e35));
    if (creasesChk.checked) rv.add(lines(dual.creases, dual, 0xc0563f));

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
        const item = document.createElement("span");
        const chip = document.createElement("i");
        chip.style.background = colorOf(k);
        item.append(chip, `${name} · ${count.get(k) ?? 0}`);
        legendEl.appendChild(item);
    }
    const g = shown.map((v) => String(Number(v.toFixed(4)))).join(", ");
    statusEl.textContent =
        (held ? `Holding the last patch: ${held}. ` : "") +
        `${roof.faces.length} rhombi → ${dual.faces.length} dual faces, ${dual.edges.length} sides, ` +
        `${dual.creases.length} creases · γ = (${g}) · Σγ = ${penroseSum(shown)} · ${took.toFixed(0)} ms`;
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
    // then hold it again, so one dial cannot walk out of Penrose by itself
    set.setLocked(0);
}
setGamma(prefs.gamma);
set.onChange(soon);

for (const [name, label, gamma] of PATCHES) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.addEventListener("click", () => { setGamma(gamma); panel.setTitle(name); });
    el<HTMLElement>("patches").appendChild(b);
}

// ── controls ──────────────────────────────────────────────────────

prefs.palette = paletteOptions(paletteSel, "groups", prefs.palette);
roofRange.value = String(prefs.roof);
dualRange.value = String(prefs.dual);
edgesChk.checked = prefs.edges;
creasesChk.checked = prefs.creases;
radiusBox.value = String(radius);

radiusBox.addEventListener("change", () => setRadius(Number(radiusBox.value)));
paletteSel.addEventListener("change", () => { draw(); report(); });
for (const c of [roofRange, dualRange, edgesChk, creasesChk]) c.addEventListener("input", draw);

function persist(): void {
    savePrefs(PREFS_KEY, {
        gamma: shown.length ? shown : prefs.gamma,
        radius,
        palette: paletteSel.value,
        roof: Number(roofRange.value),
        dual: Number(dualRange.value),
        edges: edgesChk.checked,
        creases: creasesChk.checked,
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
