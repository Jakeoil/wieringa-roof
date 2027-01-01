// Chapter 4, part 4 — the roof as a layer of golden hexahedra.
//
// **One hexahedron per rhomb, and there is no choice to make.** A roof rhomb spans two
// of the five lifting axes; the third edge of its cell is the **vertical**, which is the
// sixth icosahedral axis. Every generator satisfies `E_j · e_z = 1/√5`, so
// `{E_j, E_k, e_z}` is a golden rhombohedron like any other triple of the six, and the
// cell hangs straight down: acute under a thick rhomb, obtuse under a thin one. See
// `hexlayer.ts` for the construction and `tools/hexlayer.mjs` for the checks.
//
// The cells carry their own upper and lower surfaces, so the roof is an accessory on
// this page rather than the subject — off by default, and useful mainly as a transparent
// film held over the model to read the tiling's own coloring through the solid.

import * as THREE from "three";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { loadPrefs, savePrefs, resetPrefs } from "./prefs.js";
import { BUILD_ID } from "./build-id.js";
import { seedTypes, generatePatch, allRhombs, pairColor, FIVE_COLORS } from "./geometry.js";
import { buildRoof } from "./roofgeom.js";
import type { RoofData } from "./roofgeom.js";
import { createRoofView, shadeColor, roofFill, PLAIN_COLOR } from "./roofview.js";
import type { FillInfo } from "./roofview.js";
import { schemeOptions } from "./schemes.js";
import { buildPatchLine, buildRenderLine } from "./bars.js";
import { hexLayer, gridLayer } from "./hexlayer.js";
import { pentaPatch } from "./pentapatch.js";
import type { PentaRoof } from "./pentapatch.js";
import type { HexLayer, HexCell } from "./hexlayer.js";
import type { V3 } from "./geometry.js";

const el = <T extends HTMLElement>(id: string): T => {
    const found = document.getElementById(id);
    if (!found) throw new Error(`missing element #${id} (stale cached script?)`);
    return found as T;
};
const view = el<HTMLDivElement>("view");
const gridSel = el<HTMLSelectElement>("grid");
const patch7Sel = el<HTMLSelectElement>("patch7");
const radius7 = el<HTMLInputElement>("radius7");
const tails7 = el<HTMLInputElement>("tails7");
const color7Sel = el<HTMLSelectElement>("color7");
const show7Sel = el<HTMLSelectElement>("show7");
const cellSel = el<HTMLSelectElement>("cellmode");
const cellShowSel = el<HTMLSelectElement>("cellshow");
const rimSel = el<HTMLSelectElement>("rim");
const shrinkInput = el<HTMLInputElement>("shrink");
const shrinkOut = el<HTMLElement>("shrinkOut");
const topsChk = el<HTMLInputElement>("tops");
const floorsChk = el<HTMLInputElement>("floors");
const edgesChk = el<HTMLInputElement>("edges");
const roofSel = el<HTMLSelectElement>("roofmode");
const roofColorSel = el<HTMLSelectElement>("roofcolor");
const flatChk = el<HTMLInputElement>("flat");
const roofEdgesChk = el<HTMLInputElement>("roofedges");
const roofIsoChk = el<HTMLInputElement>("roofiso");
const roofPanel = el<HTMLDetailsElement>("roofpanel");
const roofState = el<HTMLElement>("roofstate");
const statusEl = el<HTMLElement>("status");

const PREFS_KEY = "wr-hexroof";
const PREF_DEFAULTS = {
    patch: "Pe3", gen: 3, tails: false,
    cellcolor: "groups", cellpalette: "screen", markthin: false, cellmode: "solid", cellshow: "both", rim: "cell", shrink: 1,
    tops: true, floors: true, edges: true, shade: false, isogloss: false,
    roofmode: "invisible", roofcolor: "groups", flat: false,
    roofedges: true, roofiso: false, roofopen: false,
    grid: "5", patch7: "1", radius7: 6, tails7: false, color7: "piece", show7: "all",
};
const prefs = loadPrefs(PREFS_KEY, PREF_DEFAULTS);
const rv = createRoofView(view, 0xf4f1e8);

/**
 * A cell, described the way the shared color resolver wants to be asked: a hexahedron
 * takes the color of the rhomb it hangs from, since that is the one it *is*.
 */
const fillInfo = (c: HexCell): FillInfo => ({
    group: allRhombs[c.rhomb].group,
    thick: c.acute,
    pair: c.pair,
});

const ACUTE = new THREE.Color(0xd98d3a);
const OBTUSE = new THREE.Color(0x4a7fb5);
const FIVE = FIVE_COLORS.map((h) => new THREE.Color(h));
/** the seven gridline colors the Heptagrid page uses */
const SEVEN = [...FIVE, new THREE.Color("#2aa7a5"), new THREE.Color("#d977ae")];
/** the Zonohedra page's colors for the heptagrid's rhombs, by shape */
const SHAPE = ["#000000", "#e3c27e", "#8cb4d8", "#cd9163"].map((h) => new THREE.Color(h));
const onSeven = (): boolean => gridSel.value === "7";
const FLOOR_TINT = 0.72; // floors sit a shade back, so up and down read apart

let edgeMats: LineMaterial[] = [];
let patchKey = "";
let layerCache: HexLayer | null = null;
let seven: { key: string; roof: PentaRoof; layer: HexLayer } | null = null;

/** The heptagrid's roof and layer. Built upright, since the page turns things over itself. */
function sevenPatch(): { roof: PentaRoof; layer: HexLayer } {
    const radius = Math.min(20, Math.max(1, Math.round(Number(radius7.value)) || PREF_DEFAULTS.radius7));
    const key = `${patch7Sel.value}|${radius}`;
    if (seven?.key !== key) {
        const roof = pentaPatch({ gamma: Array<number>(7).fill(Number(patch7Sel.value) / 7), radius })!;
        seven = { key, roof, layer: gridLayer(roof) };
    }
    return seven;
}

// Every generation is offered and the ones that would not hold up are ghosted, rather
// than the list being cut to a length that suits the largest patch. Pe5 generation 6 is
// 33,820 rhombs and Sun generation 1 is 55 — capping both at the same number throws away
// most of what the small patches can do.
//
// The limits are on the cell count, since that is what the page actually pays for: each
// cell is six faces and twenty-four edge segments, and the edges are the expensive half.
const BUSY = 8000;   // drawn, but the edge overlay starts to tell
const LIMIT = 45000; // beyond this the page stops being usable, so the option is ghosted

// Codes are what `generatePatch` matches on; the nicknames are for reading.

function ensurePatch(): void {
    const key = `${patchLine.values.patch}|${patchLine.values.gen}`;
    if (patchKey === key) return;
    const quiet = console.log;
    console.log = () => {};
    generatePatch(seedTypes.findIndex((s) => s.label === patchLine.values.patch), true, patchLine.values.gen);
    console.log = quiet;
    patchKey = key;
    layerCache = null;
}

/**
 * Height contours across one rhomb face, on the eighths the roof's own isoglosses use.
 *
 * A rhomb always spans exactly 2 index levels — a roof edge changes the index by exactly
 * 1 — so eighths of a face's own span are quarter-index levels globally, and the contours
 * run continuously from one rhomb into the next.
 *
 * Only the tops and floors get these. A side wall is plumb, so height restricted to it
 * depends on nothing but z and its contours would be horizontal lines on every wall
 * alike: dense, uniform, and carrying no information the construction has not already
 * guaranteed. What the walls do encode is that the slab is √5 ≈ 2.236 index levels thick,
 * which is a sentence rather than a drawing.
 */
function contours(poly: V3[], index: number[], out: number[], place: (p: V3) => V3): void {
    let k = 0;
    for (let i = 1; i < 4; i++) if (index[i] < index[k]) k = i;
    const lo = poly[k], r1 = poly[(k + 1) % 4], hi = poly[(k + 2) % 4], r3 = poly[(k + 3) % 4];
    const mid = (a: V3, b: V3, s: number): V3 =>
        [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s];
    for (let i = 1; i <= 7; i++) {
        const t = i / 8;
        const s = t <= 0.5 ? t * 2 : (t - 0.5) * 2;
        const L = place(t <= 0.5 ? mid(lo, r3, s) : mid(r3, hi, s));
        const R = place(t <= 0.5 ? mid(lo, r1, s) : mid(r1, hi, s));
        out.push(L[0], L[1], L[2], R[0], R[1], R[2]);
    }
}

function lineLayer(seg: number[], color: number, width: number, opacity = 1): void {
    if (!seg.length) return;
    const g = new LineSegmentsGeometry();
    g.setPositions(seg);
    const m = new LineMaterial({
        color, linewidth: width, worldUnits: false, alphaToCoverage: true,
        transparent: opacity < 1, opacity,
    });
    m.resolution.set(view.clientWidth || 1, view.clientHeight || 1);
    edgeMats.push(m);
    const lines = new LineSegments2(g, m);
    lines.renderOrder = 2;
    rv.add(lines);
}

function build(reframe: boolean): void {
    const t0 = performance.now();
    edgeMats = [];
    shrinkOut.textContent = `${(100 * Number(shrinkInput.value)).toFixed(0)}%`;
    const on7 = onSeven();
    if (!on7) ensurePatch();

    const flip = on7 ? tails7.checked : !patchLine.values.heads;
    let d: RoofData | null;
    if (on7) {
        const { roof } = sevenPatch(), [x, y, z] = roof.offset;
        d = { ...roof, offset: [x, y, flip ? -z : z] };
    } else d = buildRoof(1, flip);
    if (!d) {
        statusEl.textContent = `${patchLine.values.patch} generation ${patchLine.values.gen}: no rhombi yet — try a later generation.`;
        rv.renderer.render(rv.scene, rv.camera);
        return;
    }
    if (!on7 && !layerCache) layerCache = hexLayer();
    const layer = on7 ? sevenPatch().layer : layerCache!;

    // Parity is a pure z-reflection, so the cells stay exactly golden under it — which is
    // why this page offers tails and heads but not the vertical-scale slider of the 3D
    // page. Squashing would leave the solids no longer golden, and they are the subject.
    const zsign = flip ? -1 : 1;
    const k = Number(shrinkInput.value);
    const shrinking = k < 1;

    /** Cell-local shrink, then parity, then the shared centering offset. */
    const place = (p: V3, c: HexCell): V3 => {
        const q: V3 = shrinking
            ? [
                c.center[0] + (p[0] - c.center[0]) * k,
                c.center[1] + (p[1] - c.center[1]) * k,
                c.center[2] + (p[2] - c.center[2]) * k,
            ]
            : p;
        return [q[0] - d.offset[0], q[1] - d.offset[1], q[2] * zsign - d.offset[2]];
    };

    // Shading is a hint about which way is up *on screen*, so it keys off the displayed
    // height rather than the index — which means it inverts under tails, and that
    // inversion is itself the cue that the model has been turned over.
    const zLo = Math.min(...layer.cells.flatMap((c) => c.corners.map((p) => p[2] * zsign)));
    const zHi = Math.max(...layer.cells.flatMap((c) => c.corners.map((p) => p[2] * zsign)));
    const span = Math.max(1e-9, zHi - zLo);
    // the rendering line is the pentagrid's, and hidden on the heptagrid
    const shading = !on7 && renderLine.values.shading !== 0;
    const tOf = (z: number) => ((z * zsign - zLo) / span - 0.5) * 2;

    const cellMode = cellSel.value;
    const showMode = cellShowSel.value;
    const rv2 = renderLine.values;
    const rimMode = rimSel.value;
    let drawnCells = 0;
    let topZ = -Infinity;
    // The view used to be framed from `roofRadius()`, but that is only set when the roof
    // is drawn — and the roof is now off by default. The cells have to measure themselves.
    let frameR2 = 0;

    if (cellMode !== "invisible") {
        const tris: number[] = [];
        const cols: number[] = [];
        const seg: number[] = [];
        const iso: number[] = [];
        for (const c of layer.cells) {
            if (on7 ? show7Sel.value !== "all" && show7Sel.value !== String(c.shape)
                : (showMode === "acute" && !c.acute) || (showMode === "obtuse" && c.acute)) continue;
            drawnCells++;
            // `five` is the one scheme that differs face to face — a cell wears three
            // of the five, opposite faces agreeing — so it is resolved inside the loop.
            // Everything else colors the whole cell, and comes from the same resolver
            // the roof and the flat pages use, so a rhomb and the cell hanging from it
            // are never two different colors.
            const base = on7 ? SHAPE[c.shape] : rv2.scheme === "five" ? null
                : false ? (c.acute ? ACUTE : OBTUSE)
                : roofFill(rv2.scheme, rv2.palette, fillInfo(c), rv2.markThin);
            c.faces.forEach((f, fi) => {
                if (fi === 0 && !topsChk.checked) return;
                if (fi === 1 && !floorsChk.checked) return;
                // A wall spans one lifting axis and the vertical, and `pairColor(m, 5)`
                // is `m`, so a wall's Kowalewski color *is* its axis. That is the whole
                // of the matching rule: the color says which of the five the edge runs
                // along, and the rise says which end of it is high.
                const wall = fi >= 2;
                // On the heptagrid the walls are the roof's own third rhomb, and `face` shows it
                const face = on7
                    ? wall && rimMode !== "cell" ? SEVEN[c.colors[fi]] : wall && color7Sel.value === "face" ? SHAPE[3] : base!
                    : wall && rimMode !== "cell"
                    ? FIVE[c.colors[fi]]
                    : rv2.scheme === "five" ? FIVE[c.colors[fi]] : base!;
                // A floor is the same rhomb as the top; darkening it a little is the only
                // thing keeping the two surfaces apart when both are on.
                const tinted = fi === 1 ? face.clone().multiplyScalar(FLOOR_TINT) : face;
                // Corners 0 and 3 are one end of the wall's top edge, 1 and 2 the other.
                // Which end is high is read after the mirror, so it follows what is on
                // screen rather than what the unmirrored cell was built from.
                const aHigh = wall && (f[0][2] - f[1][2]) * zsign > 0;
                const q = f.map((p) => place(p as V3, c));
                for (const i of [0, 1, 2, 0, 2, 3]) {
                    const v = q[i];
                    if (v[2] > topZ) topZ = v[2];
                    const r2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
                    if (r2 > frameR2) frameR2 = r2;
                    tris.push(v[0], v[1], v[2]);
                    // Shading a wall by its own height would only say "this end is
                    // the top", which every wall says. Shading it by which *end of its
                    // top edge* is high says something a neighbor can disagree with.
                    const col = wall && rimMode === "rise"
                        ? shadeColor(tinted, aHigh === (i === 0 || i === 3) ? 0.8 : -0.8, 1)
                        : shading && fi < 2
                        ? shadeColor(tinted, tOf(f[i][2]), 1)
                        : tinted;
                    cols.push(col.r, col.g, col.b);
                }
                for (let i = 0; i < 4; i++) {
                    const a = q[i], b = q[(i + 1) % 4];
                    seg.push(a[0], a[1], a[2], b[0], b[1], b[2]);
                }
                if (!on7 && renderLine.values.isoglosses && fi < 2) {
                    contours(f as V3[], c.index, iso, (p) => place(p, c));
                }
            });
        }
        if (tris.length) {
            const g = new THREE.BufferGeometry();
            g.setAttribute("position", new THREE.Float32BufferAttribute(tris, 3));
            g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
            g.computeVertexNormals();
            rv.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({
                vertexColors: true, roughness: 0.7, metalness: 0.02, flatShading: true,
                side: THREE.DoubleSide,
                transparent: cellMode === "transparent",
                opacity: cellMode === "transparent" ? 0.45 : 1,
                depthWrite: cellMode !== "transparent",
                polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
            })));
            if (edgesChk.checked) lineLayer(seg, 0x1b1e24, 2.2);
            lineLayer(iso, 0x2b2f38, 1.2, 0.5);
        }
    }

    // The roof, last and optional. Its rhombs are coplanar with the cell tops point for
    // point, so it is lifted clear of them along the outward direction — otherwise the
    // two coincident surfaces mottle together and neither reads. Collapsed, it becomes
    // the flat Penrose tiling held as a sheet above the whole model.
    if (roofSel.value !== "invisible" && !on7) {
        const lift = 0.006 * zsign;
        const dRoof: RoofData = flatChk.checked
            ? { ...d, k: 0, offset: [d.offset[0], d.offset[1], -(topZ > -Infinity ? topZ : 0) - 0.35] as V3 }
            : { ...d, offset: [d.offset[0], d.offset[1], d.offset[2] - lift] as V3 };
        const rmode = roofColorSel.value;
        rv.drawRoof(dRoof, {
            // The roof's own index range, so height coloring matches the 3D page.
            // **The roof panel's own scheme**, which a bulk edit had replaced with the
            // cells' — the select was still built and still saved and no longer did
            // anything. It shares the page's palette: two schemes over one set of
            // colors, rather than a second palette menu inside a folded panel.
            colorOf: (f) => roofFill(roofColorSel.value, rv2.palette, f, rv2.markThin),
            shade: 0,
            useVertexColors: rmode !== "plain",
            flatColor: PLAIN_COLOR,
            transparent: roofSel.value === "transparent",
            edges: roofEdgesChk.checked,
            isoglosses: roofIsoChk.checked,
            skipSurface: false,
        });
    }

    // With the group folded shut its setting would otherwise be invisible, so the header
    // carries it.
    roofState.textContent = roofSel.value === "invisible"
        ? "off"
        : `${flatChk.checked ? "flattened, " : ""}${roofSel.value}, ${roofColorSel.options[roofColorSel.selectedIndex]?.textContent?.toLowerCase() ?? ""}`;

    if (reframe) {
        const r = Math.max(Math.sqrt(frameR2), roofSel.value !== "invisible" && !on7 ? rv.roofRadius() : 0);
        rv.frame((r > 0 ? r : 4) + 1.4);
    }

    const vol = layer.cells.reduce((s, c) => s + c.volume, 0);
    const shown = drawnCells === layer.cells.length ? "" : ` · ${drawnCells} shown`;
    if (on7) {
        const many = [1, 2, 3].map((k) => layer.cells.filter((c) => c.shape === k));
        const least = many[2][0]?.volume;
        statusEl.textContent = `${layer.cells.length} hexahedra, one under each rhomb — ` +
            many.map((m, i) => `${m.length} ${["yellow", "blue", "orange"][i]}${m.length && least ? ` of volume ${["ρ", "σ", "1"][i]}` : ""}`).join(", ") +
            ` · in rhomb edges the smallest is ${least?.toFixed(4) ?? "absent"} · slab one rhomb edge thick${shown} · ${Math.round(performance.now() - t0)} ms`;
        return;
    }
    statusEl.textContent =
        `${allRhombs.length} rhombi · ${layer.cells.length} hexahedra, one apiece — ` +
        `${layer.acute} acute under the thick, ${layer.obtuse} obtuse under the thin ` +
        `(ratio ${(layer.acute / Math.max(1, layer.obtuse)).toFixed(3)}, φ = 1.618) · ` +
        `volume ${vol.toFixed(3)} · slab one rhomb edge thick, √5 = 2.236 index levels` +
        `${shown} · ${Math.round(performance.now() - t0)} ms`;
}

// The patch line and the rendering line, the same two the 3D page and the Workbench
// carry. Slab is not offered: this page *is* the hexahedra layer.
const patchLine = buildPatchLine({
    host: el<HTMLElement>("patchbar"),
    patch: prefs.patch || PREF_DEFAULTS.patch,
    gen: Number(prefs.gen) || PREF_DEFAULTS.gen,
    heads: !prefs.tails,
    limit: LIMIT,
    busy: BUSY,
    noun: "hexahedra",
    onChange: () => rebuild(true),
});

const renderLine = buildRenderLine({
    host: el<HTMLElement>("renderbar"),
    scheme: prefs.cellcolor || PREF_DEFAULTS.cellcolor,
    palette: prefs.cellpalette || PREF_DEFAULTS.cellpalette,
    // A checkbox rather than a slider: these cells are solid, and what the control
    // decides is whether height is read on them at all, not how hard.
    shading: { name: "", value: prefs.shade ? 1 : 0, slider: false },
    markThin: prefs.markthin,
    isoglosses: prefs.isogloss,
    onChange: () => rebuild(false),
});
// `cellmode` meant something else in the previous layout — it carried the color scheme
// as well as the surface. A stored value with no matching option leaves a select
// reporting "", so each one falls back explicitly rather than silently reading empty.
// Both color lists come from `FILL_MODES`, so the cells and the roof over them offer
// the same schemes and call them the same thing. Only `type` differs: a cell is acute
// or obtuse where a rhomb is thick or thin.
schemeOptions(roofColorSel);
cellSel.value = prefs.cellmode || PREF_DEFAULTS.cellmode;
cellShowSel.value = prefs.cellshow || PREF_DEFAULTS.cellshow;
rimSel.value = prefs.rim || PREF_DEFAULTS.rim;
for (const [sel, def] of [
    [cellSel, PREF_DEFAULTS.cellmode],
    [cellShowSel, PREF_DEFAULTS.cellshow], [rimSel, PREF_DEFAULTS.rim],
] as Array<[HTMLSelectElement, string]>) if (!sel.value) sel.value = def;
shrinkInput.value = String(prefs.shrink ?? 1);
topsChk.checked = prefs.tops;
floorsChk.checked = prefs.floors;
edgesChk.checked = prefs.edges;
roofSel.value = prefs.roofmode || PREF_DEFAULTS.roofmode;
roofColorSel.value = prefs.roofcolor || PREF_DEFAULTS.roofcolor;
for (const [sel, def] of [
    [roofSel, PREF_DEFAULTS.roofmode], [roofColorSel, PREF_DEFAULTS.roofcolor],
] as Array<[HTMLSelectElement, string]>) if (!sel.value) sel.value = def;
flatChk.checked = prefs.flat;
roofEdgesChk.checked = prefs.roofedges;
roofIsoChk.checked = prefs.roofiso;
roofPanel.open = !!prefs.roofopen;
roofPanel.addEventListener("toggle", persist);

/** The words and the controls follow the grid. */
function dress(): void {
    for (const e of Array.from(document.querySelectorAll<HTMLElement>("[data-n]"))) e.hidden = e.dataset.n !== gridSel.value;
}
const asked = new URLSearchParams(location.search).get("n");
gridSel.value = asked === "7" || asked === "5" ? asked : prefs.grid;
if (!gridSel.value) gridSel.value = PREF_DEFAULTS.grid;
patch7Sel.value = prefs.patch7;
if (!patch7Sel.value) patch7Sel.value = PREF_DEFAULTS.patch7;
color7Sel.value = prefs.color7;
if (!color7Sel.value) color7Sel.value = PREF_DEFAULTS.color7;
show7Sel.value = prefs.show7;
if (!show7Sel.value) show7Sel.value = PREF_DEFAULTS.show7;
radius7.value = String(prefs.radius7);
tails7.checked = prefs.tails7;
dress();
gridSel.addEventListener("change", () => { dress(); rebuild(true); });
patch7Sel.addEventListener("change", () => rebuild(true));
radius7.addEventListener("change", () => { rebuild(true); });
for (const c of [tails7, color7Sel, show7Sel]) c.addEventListener("change", () => rebuild(false));

function rebuild(reframe: boolean): void {
    if (!onSeven() && `${patchLine.values.patch}|${patchLine.values.gen}` !== patchKey) {
        rv.clear();
        statusEl.textContent =
            `building ${patchLine.values.patch} generation ${patchLine.values.gen}…`;
        rv.renderer.render(rv.scene, rv.camera);
        requestAnimationFrame(() => build(reframe));
        return;
    }
    rv.clear();
    build(reframe);
}

for (const c of [
    cellSel, cellShowSel, rimSel, topsChk, floorsChk,
    edgesChk, roofSel, roofColorSel, flatChk, roofEdgesChk, roofIsoChk,
]) c.addEventListener("change", () => rebuild(false));

// Through `rebuild`, not `build` — `build` only adds to the scene and `rebuild` is what
// clears it first.
shrinkInput.addEventListener("input", () => rebuild(false));
shrinkInput.addEventListener("wheel", (e) => {
    e.preventDefault();
    const step = (e.shiftKey ? 0.002 : 0.02) * (e.deltaY > 0 ? -1 : 1);
    shrinkInput.value = String(Math.min(1, Math.max(0.3, Number(shrinkInput.value) + step)));
    rebuild(false);
}, { passive: false });

function persist(): void {
    savePrefs(PREFS_KEY, {
        patch: patchLine.values.patch, gen: patchLine.values.gen,
        tails: !patchLine.values.heads,
        cellcolor: renderLine.values.scheme, cellpalette: renderLine.values.palette, cellmode: cellSel.value,
        cellshow: cellShowSel.value, rim: rimSel.value,
        shrink: Number(shrinkInput.value),
        tops: topsChk.checked, floors: floorsChk.checked, edges: edgesChk.checked,
        shade: renderLine.values.shading !== 0, isogloss: renderLine.values.isoglosses,
        markthin: renderLine.values.markThin,
        roofmode: roofSel.value, roofcolor: roofColorSel.value, flat: flatChk.checked,
        roofedges: roofEdgesChk.checked, roofiso: roofIsoChk.checked,
        roofopen: roofPanel.open,
        grid: gridSel.value, patch7: patch7Sel.value, radius7: Number(radius7.value) || PREF_DEFAULTS.radius7,
        tails7: tails7.checked, color7: color7Sel.value, show7: show7Sel.value,
    });
}
window.addEventListener("beforeunload", persist);
window.addEventListener("pagehide", persist);
el<HTMLButtonElement>("reset").addEventListener("click", () => {
    if (confirm("Reset the hexahedra view to default settings?")) {
        window.removeEventListener("beforeunload", persist);
        window.removeEventListener("pagehide", persist);
        resetPrefs(PREFS_KEY);
    }
});

window.addEventListener("resize", () => {
    rv.resize();
    for (const m of edgeMats) m.resolution.set(view.clientWidth || 1, view.clientHeight || 1);
});

console.log(`hexroof build ${BUILD_ID}`);
{
    const tag = document.getElementById("buildtag");
    if (tag) tag.textContent = `· build ${BUILD_ID}`;
}
rv.resize();
rebuild(true);
rv.start();
