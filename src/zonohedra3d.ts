// The work page for the solids made of a grid's rhombs. zonohedra.html
//
// The geometry is all in zonohedra.ts. This draws it and says what the current height does.

import * as THREE from "three";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { loadPrefs, savePrefs, resetPrefs } from "./prefs.js";
import { BUILD_ID } from "./build-id.js";
import { createRoofView } from "./roofview.js";
import { wheelable } from "./wheel.js";
import type { V3 } from "./solids.js";
import type { ZonoCell } from "./zonohedra.js";
import {
    polarZonohedron, axisPoint, diagonalRatio, uniteAt, squareAt, centerBy, nameOf, dissect, sumName,
} from "./zonohedra.js";

const el = <T extends HTMLElement>(id: string): T => {
    const found = document.getElementById(id);
    if (!found) throw new Error(`missing element #${id} (stale cached script?)`);
    return found as T;
};

/** Jake's drawing's colors, by how many families apart a rhomb's generators are. 0 is the belt. */
const SHAPE = ["#b9bcc6", "#e3c27e", "#8cb4d8", "#cd9163"];

/** Heights worth a button: [label, what it does, the height]. */
const HEIGHTS: Record<5 | 7, ReadonlyArray<readonly [string, string, number]>> = {
    7: [
        ["1/(2√ρ)", "Rhombs 1 and 3 are one shape, with diagonals σ to 1", uniteAt(7, 1, 3)],
        ["1/√(2σ)", "Rhomb 2 is a square", squareAt(7, 2)],
        ["½", "The pentagrid's height, for comparison", 0.5],
        ["½√σ", "Rhombs 2 and 3 are one shape, with diagonals σ to ρ, and their normals meet", uniteAt(7, 2, 3)],
        ["√(ρ/2)", "Rhomb 3 is a square", squareAt(7, 3)],
    ],
    5: [
        ["½", "Both rhombs are golden, with diagonals φ to 1, and their normals meet", 0.5],
        ["√(φ/2)", "The thin rhomb is a square", squareAt(5, 2)],
    ],
};

/** Colors for the pieces, smallest first, apart from the rhombs' own. */
const PIECE = ["#d9695c", "#63a878", "#5b86c9", "#a673bd", "#dba63f", "#48a5a5", "#8d8f9c"];
/** how far out a piece goes, as a multiple of where its center was */
const SPREAD = 1.6;

const PREFS_KEY = "wr-zonohedra";
const DEFAULTS = { n: 7, h: uniteAt(7, 2, 3), t: 0, rings: 6, normals: true, labels: true, opacity: 1, pieces: "whole", explode: 0, paint: "piece" };
const prefs = loadPrefs(PREFS_KEY, DEFAULTS);

const gridSel = el<HTMLSelectElement>("grid");
const riseRange = el<HTMLInputElement>("rise");
const axisRange = el<HTMLInputElement>("axis");
const ringsRange = el<HTMLInputElement>("rings");
const opacityRange = el<HTMLInputElement>("opacity");
const piecesSel = el<HTMLSelectElement>("pieces");
const explodeRange = el<HTMLInputElement>("explode");
const paintSel = el<HTMLSelectElement>("paint");
const normalsChk = el<HTMLInputElement>("normals");
const labelsChk = el<HTMLInputElement>("labels");

let n: 5 | 7 = prefs.n === 5 ? 5 : 7;
// the exact numbers: a slider rounds what it is given to its own steps
let h = prefs.h, t = prefs.t;

const rv = createRoofView(el<HTMLDivElement>("view"));
{
    // A long lens. From the pole this is a plan, and ordinary perspective would hide the
    // steep third ring behind the second.
    rv.camera.fov = 7;
    rv.scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const under = new THREE.DirectionalLight(0xffffff, 1.1);
    under.position.set(-4, 6, -10);
    rv.scene.add(under);
}

const discs = new Map<string, THREE.Texture>();
/** A white disc with a number on it, as in the drawing. */
function disc(text: string): THREE.Texture {
    let had = discs.get(text);
    if (had) return had;
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const g = c.getContext("2d")!;
    g.beginPath();
    g.arc(48, 48, 42, 0, 2 * Math.PI);
    g.fillStyle = "#fff";
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = "#222";
    g.stroke();
    g.fillStyle = "#111";
    g.font = 'bold 52px -apple-system, "Helvetica Neue", Arial, sans-serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 48, 51);
    had = new THREE.CanvasTexture(c);
    had.colorSpace = THREE.SRGBColorSpace;
    discs.set(text, had);
    return had;
}

const wide = (pos: number[], color: THREE.ColorRepresentation, width: number, opacity = 1): LineSegments2 => {
    const g = new LineSegmentsGeometry();
    g.setPositions(pos);
    return new LineSegments2(g, new LineMaterial({ color, linewidth: width, transparent: opacity < 1, opacity }));
};

interface Kind { kind: string; cells: ZonoCell[]; volume: number; color: string }
/** The pieces by kind, smallest first. */
function kinds(): Kind[] {
    const by = new Map<string, ZonoCell[]>();
    for (const c of dissect(n, h, t)) by.set(c.kind, [...(by.get(c.kind) ?? []), c]);
    return [...by].map(([kind, cells]) => ({ kind, cells, volume: cells[0].volume, color: "" }))
        .sort((a, b) => a.volume - b.volume || a.kind.localeCompare(b.kind))
        .map((k, i) => ({ ...k, color: PIECE[i] }));
}

/** The menu lists what this solid has, and keeps the choice when it still exists. */
function listPieces(all: readonly Kind[]): void {
    const want = piecesSel.value;
    piecesSel.replaceChildren(
        new Option("whole solid", "whole"),
        new Option(`all ${all.reduce((s, k) => s + k.cells.length, 0)} pieces`, "all"),
        ...all.map((k) => new Option(`${k.cells.length} × ${volumeName(k.volume)}`, k.kind)),
    );
    piecesSel.value = want;
    if (!piecesSel.value) piecesSel.value = "all";
}
const volumeName = (v: number): string => { const s = sumName(n, v) || nameOf(v); return s ? `volume ${s}` : `volume ${v.toFixed(3)}`; };

const surface = (pos: number[], col: number[], alpha: number): THREE.Mesh => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return new THREE.Mesh(g, new THREE.MeshStandardMaterial({
        vertexColors: true, roughness: 0.65, metalness: 0.02, flatShading: true, side: THREE.DoubleSide,
        transparent: alpha < 1, opacity: alpha, depthWrite: alpha === 1,
        polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    }));
};

function drawPieces(all: readonly Kind[]): void {
    const out = Number(explodeRange.value) * SPREAD, alpha = Number(opacityRange.value);
    const pos: number[] = [], col: number[] = [], edges: number[] = [], c = new THREE.Color();
    let count = 0;
    for (const k of all) {
        if (piecesSel.value !== "all" && piecesSel.value !== k.kind) continue;
        for (const cell of k.cells) {
            count++;
            for (const f of cell.faces) {
                c.set(paintSel.value === "rhomb" ? SHAPE[f.shape] : k.color);
                const p = f.corners.map((q) => q.map((x, i) => x + cell.center[i] * out));
                for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...p[i]); col.push(c.r, c.g, c.b); }
                p.forEach((q, i) => edges.push(...q, ...p[(i + 1) % 4]));
            }
        }
    }
    if (alpha > 0) rv.add(surface(pos, col, alpha));
    rv.add(wide(edges, 0x3b3f4a, 1.4));
    // where one kind sits in the solid it came from
    if (piecesSel.value !== "all") {
        const shell = polarZonohedron(n, h, t).flatMap((f) => f.corners.flatMap((p, i) => [...p, ...f.corners[(i + 1) % 4]]));
        rv.add(wide(shell.map((x) => x * (1 + out)), 0x3b3f4a, 1, 0.22));
    }
    report(all);
    el<HTMLElement>("status").textContent = `${count} pieces shown of ${all.reduce((s, k) => s + k.cells.length, 0)}`;
}

function draw(): void {
    rv.clear();
    const all = kinds();
    listPieces(all);
    const whole = piecesSel.value === "whole";
    // these belong to the outside of the solid
    for (const x of [ringsRange, normalsChk, labelsChk]) x.disabled = !whole;
    paintSel.disabled = whole;
    if (!whole) { drawPieces(all); return; }
    const rings = Math.min(n - 1, Number(ringsRange.value)), alpha = Number(opacityRange.value), m = (n - 1) / 2;
    const faces = polarZonohedron(n, h, t).filter((f) => (f.ring === 0 ? rings >= m : f.ring <= rings));

    const pos: number[] = [], col: number[] = [], edges: number[] = [];
    const c = new THREE.Color();
    for (const f of faces) {
        c.set(SHAPE[f.shape]);
        for (const i of [0, 1, 2, 0, 2, 3]) {
            pos.push(...f.corners[i]);
            col.push(c.r, c.g, c.b);
        }
        f.corners.forEach((p, i) => edges.push(...p, ...f.corners[(i + 1) % 4]));
    }
    if (alpha > 0) rv.add(surface(pos, col, alpha));
    rv.add(wide(edges, 0x3b3f4a, 1.6));

    if (normalsChk.checked) {
        // seen through the faces, since the point is where they go inside
        const show = (o: THREE.Object3D, order: number) => {
            const mat = (o as THREE.Mesh).material as THREE.Material;
            mat.depthTest = false;
            mat.transparent = true;
            o.renderOrder = order;
            rv.add(o);
        };
        const lines = SHAPE.map(() => [] as number[]), stops = new Map<number, string>();
        for (const f of faces) {
            const mid = [0, 1, 2].map((k) => f.corners.reduce((s, p) => s + p[k], 0) / 4);
            const z = axisPoint(n, h, f.ring, t);
            lines[f.shape].push(...mid, 0, 0, z);
            stops.set(Math.round(z * 1e6) / 1e6, SHAPE[f.shape]);
        }
        lines.forEach((p, i) => { if (p.length) show(wide(p, new THREE.Color(SHAPE[i]).multiplyScalar(0.45), 1.6, 0.9), 3); });
        const top = (n / 2) * h + t / 2;
        show(wide([0, 0, -top, 0, 0, top], 0x222222, 1, 0.5), 3);
        for (const [z, color] of stops) {
            const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(0.45) }));
            dot.position.set(0, 0, z);
            show(dot, 4);
        }
    }

    if (labelsChk.checked) {
        const seen = new Set<string>();
        for (const f of faces) f.corners.forEach((p, i) => {
            const k = p.map((x) => x.toFixed(4)).join();
            if (seen.has(k)) return;
            seen.add(k);
            // counted down from the top pole, which in the tiling is the highest index
            const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc(String(n - 1 - f.layers[i])), depthWrite: false }));
            const out = 1 + 0.06 / Math.hypot(...p);
            s.position.set(p[0] * out, p[1] * out, p[2] * out);
            s.scale.setScalar(0.27);
            s.renderOrder = 2;
            rv.add(s);
        });
    }
    const known = HEIGHTS[n].find(([, , v]) => Math.abs(v - h) < 1e-9);
    report(all);
    el<HTMLElement>("status").textContent = `${faces.length} faces shown of ${n * (n - 1) + (t > 0 ? 2 * n : 0)}` + (known ? ` · ${known[1]}` : "");
}

const fmt = (x: number) => x.toFixed(4);

function report(all: readonly Kind[]): void {
    const m = (n - 1) / 2, rows: string[] = [];
    const at = Array.from({ length: m }, (_, i) => axisPoint(n, h, i + 1, t));
    for (let k = 1; k <= m; k++) {
        const q = diagonalRatio(n, h, k), name = nameOf(q);
        const acute = (2 * Math.atan(Math.min(q, 1 / q)) * 180) / Math.PI;
        const with_ = at.map((z, i) => (i !== k - 1 && Math.abs(z - at[k - 1]) < 1e-9 ? i + 1 : 0)).filter(Boolean);
        rows.push(`<tr><td><i style="background:${SHAPE[k]}"></i>${k}</td><td>${acute.toFixed(2)}°</td>` +
            `<td>${fmt(q)}${name ? ` = <b>${name}</b>` : ""}</td>` +
            `<td>${Math.abs(at[k - 1]) < 1e-9 ? "<b>the center</b>" : fmt(at[k - 1])}${with_.length ? `, with ring ${with_.join(" and ")}` : ""}</td></tr>`);
    }
    el<HTMLElement>("facts").innerHTML = rows.join("");
    const known = HEIGHTS[n].find(([, , v]) => Math.abs(v - h) < 1e-9);
    el<HTMLElement>("riseout").textContent = known ? known[0] : fmt(h);
    el<HTMLElement>("axisout").textContent = t ? fmt(t) : "none";
    el<HTMLElement>("ringsout").textContent = `${Math.min(n - 1, Number(ringsRange.value))} of ${n - 1}`;
    el<HTMLElement>("cells").innerHTML = all.map((k) => {
        // the three angles where its edges meet, each as the smaller angle of that rhomb
        const u = k.cells[0].edges.map((e) => e.map((x) => x / Math.hypot(...e)));
        const cos = [[0, 1], [0, 2], [1, 2]].map(([a, b]) => u[a].reduce((s, x, i) => s + x * u[b][i], 0));
        const face = cos.map((x) => (Math.acos(Math.min(1, Math.abs(x))) * 180) / Math.PI);
        const square = cos.filter((x) => Math.abs(x) < 1e-9).length;
        const what = square > 1 ? "straight prism" : square ? "" : cos[0] * cos[1] * cos[2] > 0 ? "acute" : "obtuse";
        const alike = Math.max(...face) - Math.min(...face) < 1e-7 ? "<b>all six faces alike</b>" : "";
        const s = sumName(n, k.volume) || nameOf(k.volume);
        return `<tr><td><i style="background:${k.color}"></i>${k.cells.length}</td><td>${s ? `<b>${s}</b>` : k.volume.toFixed(4)}</td>` +
            `<td>${face.sort((a, b) => a - b).map((x) => `${x.toFixed(2)}°`).join(", ")}</td><td>${[what, alike].filter(Boolean).join(", ")}</td></tr>`;
    }).join("");
}

const frame = (): void => {
    const { clientWidth: w, clientHeight: tall } = rv.renderer.domElement;
    rv.frame((1.4 * Math.max(n === 7 ? 2.45 : 1.8, (n / 2) * h + t / 2)) / Math.min(1, w / Math.max(1, tall)) * spread);
}

function setRise(v: number): void {
    h = v;
    riseRange.value = String(v);
    draw();
}
function setAxis(v: number): void {
    t = Math.max(0, v);
    axisRange.value = String(t);
    draw();
}

/** Pull the pieces apart, backing the camera off so that they keep their place in the picture. */
let spread = 1;
function explode(): void {
    const now = 1 + Number(explodeRange.value) * SPREAD * 0.8;
    if (now > 1 && piecesSel.value === "whole") piecesSel.value = "all";
    rv.camera.position.multiplyScalar(now / spread);
    spread = now;
    draw();
}

/** The parts of the page that belong to one grid. */
function dress(): void {
    ringsRange.max = String(n - 1);
    const row = el<HTMLElement>("heights");
    row.replaceChildren(...HEIGHTS[n].map(([label, what, v]) => {
        const b = document.createElement("button");
        b.textContent = label;
        b.title = what;
        b.addEventListener("click", () => { setRise(v); frame(); });
        return b;
    }));
    const pull = el<HTMLElement>("centers");
    pull.replaceChildren(...Array.from({ length: (n - 1) / 2 }, (_, i) => {
        const b = document.createElement("button");
        b.textContent = `ring ${i + 1}`;
        b.title = "Lengthen the axis until this ring's normals meet at the center of the solid";
        b.addEventListener("click", () => { setAxis(centerBy(n, h, i + 1)); frame(); });
        return b;
    }));
}

gridSel.value = String(n);
if (!gridSel.value) gridSel.value = "7";
gridSel.addEventListener("input", () => {
    n = gridSel.value === "5" ? 5 : 7;
    dress();
    ringsRange.value = String(n - 1);
    t = 0;
    axisRange.value = "0";
    setRise(n === 5 ? 0.5 : uniteAt(7, 2, 3));
    frame();
});
dress();
riseRange.value = String(h);
axisRange.value = String(t);
ringsRange.value = String(prefs.rings);
opacityRange.value = String(prefs.opacity);
normalsChk.checked = prefs.normals;
labelsChk.checked = prefs.labels;
riseRange.addEventListener("input", () => setRise(Number(riseRange.value)));
axisRange.addEventListener("input", () => setAxis(Number(axisRange.value)));
explodeRange.value = String(prefs.explode);
spread = 1 + Number(explodeRange.value) * SPREAD * 0.8;
paintSel.value = prefs.paint;
if (!paintSel.value) paintSel.value = DEFAULTS.paint;
listPieces(kinds());
piecesSel.value = prefs.pieces;
if (!piecesSel.value) piecesSel.value = DEFAULTS.pieces;
explodeRange.addEventListener("input", explode);
piecesSel.addEventListener("input", () => {
    // the whole solid has nothing to pull apart
    if (piecesSel.value === "whole" && Number(explodeRange.value)) { explodeRange.value = "0"; explode(); } else draw();
});
for (const c of [paintSel, ringsRange, opacityRange, normalsChk, labelsChk]) c.addEventListener("input", draw);
wheelable(el<HTMLElement>("controls"));

// Straight down would put the camera on its own up direction, so a hair off it
const look = (x: number, y: number, z: number) => () => {
    rv.controls.target.set(0, 0, 0);
    rv.camera.position.set(x, y, z);
    frame();
};
el<HTMLButtonElement>("north").addEventListener("click", look(-0.02, 0, 10));
el<HTMLButtonElement>("side").addEventListener("click", look(-10, 0, 0.6));

function persist(): void {
    savePrefs(PREFS_KEY, {
        n, h, t, rings: Number(ringsRange.value), opacity: Number(opacityRange.value),
        normals: normalsChk.checked, labels: labelsChk.checked,
        pieces: piecesSel.value, explode: Number(explodeRange.value), paint: paintSel.value,
    });
}
window.addEventListener("beforeunload", persist);
window.addEventListener("pagehide", persist);
el<HTMLButtonElement>("reset").addEventListener("click", () => {
    if (confirm("Reset the zonohedra page to default settings?")) {
        window.removeEventListener("beforeunload", persist);
        window.removeEventListener("pagehide", persist);
        resetPrefs(PREFS_KEY);
    }
});
window.addEventListener("resize", () => rv.resize());

rv.resize();
look(-7, -2, 6)();
draw();
rv.start();
console.log(`zonohedra build ${BUILD_ID}`);
el<HTMLElement>("buildtag").textContent = `· build ${BUILD_ID}`;
