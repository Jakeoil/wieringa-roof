// The dual roof page — DUAL-ROOF.md.
//
// The patch comes from the reticulum: a γ and a radius, no seed and no generation. The
// roof is ghosted and the dual, made by joining its rhomb centers, stands in it. The
// geometry is `pentapatch.ts` and `dualroof.ts`, both checked in node; what is here is
// the drawing, the controls, and the rule for a γ this page cannot draw.

import * as THREE from "three";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { loadPrefs, savePrefs, resetPrefs } from "./prefs.js";
import { BUILD_ID } from "./build-id.js";
import { FIVE_COLORS, tileFill } from "./geometry.js";
import { paletteOptions } from "./schemes.js";
import { createRoofView } from "./roofview.js";
import { metalSky } from "./goldenview.js";
import { pentaPatch, penroseSum, RISES, LEVEL4 } from "./pentapatch.js";
import { nthsRise } from "./zonohedra.js";
import { facets, isCap, readings } from "./gems.js";
import type { Gem, Leaf } from "./gems.js";
import type { PentaRoof } from "./pentapatch.js";
import { dualRoof } from "./dualroof.js";
import type { DualFace, DualKind, DualRoof } from "./dualroof.js";
import { solveFilm } from "./film.js";
import type { Film } from "./film.js";
import type { V3 } from "./solids.js";
import { growth, strands } from "./growth.js";
import type { Growth, Strand } from "./growth.js";
import { wheelable } from "./wheel.js";
import { contours, dashes, MOUNTAIN, VALLEY } from "./contour.js";
import { createGammaSet } from "../vendor/pentagrid/lib/gamma.js";
import { mountFloatingReticulum } from "../vendor/pentagrid/lib/reticulum.js";

const el = <T extends HTMLElement>(id: string): T => {
    const found = document.getElementById(id);
    if (!found) throw new Error(`missing element #${id} (stale cached script?)`);
    return found as T;
};

/**
 * How many families of gridlines: five, or `?n=7` or `?n=4` for the others.
 *
 * The choice is made at loading, since the reticulum, its dials and the saved settings all
 * belong to one of them.
 */
const asked = new URLSearchParams(location.search).get("n");
const N: 4 | 5 | 7 = asked === "7" ? 7 : asked === "4" ? 4 : 5;
const COLORS: readonly string[] = [...FIVE_COLORS, "#2aa7a5", "#d977ae"].slice(0, N);

type Patches = ReadonlyArray<readonly [string, string, readonly number[]]>;

/** `P_n(a/b)`, Lutfalla's name for the tiling whose n offsets are all a/b. */
const lutfalla = (a: number, b: number): string =>
    `<span class="pn">P<sub>${N}</sub><span class="frac"><span>${a}</span><span>${b}</span></span></span>`;
const uniform = (...list: Array<readonly [number, number]>): Patches =>
    list.map(([a, b]) => [`P${"₀₁₂₃₄₅₆₇"[N]}(${a}/${b})`, `${a}/${b}`, Array<number>(N).fill(a / b)]);

/**
 * The regular patches worth a button. The reticulum's own catalog has the first three,
 * and the singular ones as well. `deca` is the cartwheel: a hair off γ = 0, so
 * the cartwheel is there and every point of the grid still has only two lines through it.
 */
const PATCHES: Patches = N === 7 ? uniform([1, 7], [2, 7], [3, 7]) : N === 4 ? uniform([1, 2], [1, 3], [1, 4]) : [
    ["sun", "Sun", [0.2, 0.2, 0.2, 0.2, 0.2]],
    ["star", "Star", [0.4, 0.4, 0.4, 0.4, 0.4]],
    ["deca", "Cartwheel", [0, 0.001, -0.001, -0.001, 0.001]],
];
/** Jake's anti-Penrose, Σγ half way between whole numbers: 100, 300 and 500 on the dials. */
const ANTI: Patches = N === 7 ? uniform([1, 14], [3, 14], [5, 14], [1, 2]) : N === 4 ? [] : [
    ["sun*", "Sun*", [0.1, 0.1, 0.1, 0.1, 0.1]],
    ["star*", "Star*", [0.3, 0.3, 0.3, 0.3, 0.3]],
    ["flower", "Flower", [0.5, 0.5, 0.5, 0.5, 0.5]],
];

const MIN_RADIUS = 1;
const MAX_RADIUS = 40;

/** Grids with points where three or more lines meet, each point holding a gem. */
const SINGULAR: Patches = N === 7 ? [
    ["All four hexahedra", "all four", [0, 0, 0.5, 0, 0.5, 0.5, 0.5]],
    ["Seven lines at a point", "0", [0, 0, 0, 0, 0, 0, 0]],
    ["Six lines at a point", "six lines", [0.5, 0, 0, 0, 0, 0, 0]],
] : N === 5 ? [
    ["Couple", "Couple", [0, 0, 0.5, 0.5, 0]],
    ["Octagon", "Octagon", [0, 0, 0, 0, 0.5]],
    ["Decagon", "Decagon", [0, 0, 0, 0, 0]],
] : [["Four lines at a point", "0", [0, 0, 0, 0]]];

/** The notation for a patch, by its button's label, where all its offsets are one fraction. */
const NOTATION: Readonly<Record<string, string>> = Object.fromEntries([...PATCHES, ...ANTI, ...SINGULAR].flatMap(([, label, g]) => {
    if (!g.every((v) => v === g[0])) return [];
    if (g[0] === 0) return [[label, `<span class="pn">P<sub>${N}</sub>(0)</span>`]];
    const b = [2, 3, 4, 5, 7, 10, 14].find((d) => Math.abs(g[0] * d - Math.round(g[0] * d)) < 1e-9);
    return b ? [[label, lutfalla(Math.round(g[0] * b), b)]] : [];
}));
/** What to call a patch: Jake's name where it has one, and the notation. */
const called = (label: string): string => {
    const p = NOTATION[label];
    return !p ? label : /^\d/.test(label) ? p : `${label} ${p}`;
};

/**
 * The heights offered for each grid, first the default: [saved name, label]. A heptagrid's
 * is `nthsRise`; its other two were earlier tries, and stay in the menu under that name.
 */
const RISE_MENU: Readonly<Record<number, ReadonlyArray<readonly [string, string]>>> = {
    4: [["level", "level, two edge lengths"], ["lean", "½, true rhombs, leaning"]],
    5: [["golden", "½"]],
    7: [["sevenths", "ρ/2√(1+ρ)"], ["alike13", "1/(2√ρ), rhombs 1 and 3 alike"], ["alike23", "½√σ, rhombs 2 and 3 alike"]],
};

const PREFS_KEY = N === 5 ? "wr-dualroof" : N === 7 ? "wr-heptaroof" : "wr-tetraroof";
const DEFAULTS = {
    gamma: [...PATCHES[0][2]] as number[],
    name: PATCHES[0][1],
    radius: 6,
    /** a heptagrid's only: which two of its three rhombs are made one shape */
    rise: RISE_MENU[N][0][0],
    /** what the rhomb roof's color says: the two gridlines, or which rhomb it is */
    roofPaint: "gridlines",
    /** how far both roofs have come from the grid, and how far they have risen */
    grow: 1,
    fold: 1,
    roofLines: false,
    regions: false,
    /** how solid the gems are */
    gems: 0.75,
    roof: 0.2,
    roofIso: false,
    roofColor: 0,
    roofEdge: 1,
    roofBalls: "none",
    ballSet: "traditional",
    ballSize: 1,
    dual: 1,
    palette: "screen",
    sharp: 1,
    iso: false,
    edges: true,
    sticks: "gridline",
    creases: true,
    balls: "none",
};
const prefs = loadPrefs(PREFS_KEY, DEFAULTS);
if (prefs.gamma.length !== N || !prefs.gamma.every(Number.isFinite)) prefs.gamma = [...DEFAULTS.gamma];

const statusEl = el<HTMLElement>("status");
const paletteSel = el<HTMLSelectElement>("palette");
const gemsRange = el<HTMLInputElement>("gems");
const readingRange = el<HTMLInputElement>("reading");
const roofRange = el<HTMLInputElement>("roof");
const dualRange = el<HTMLInputElement>("dual");
const titleEl = el<HTMLElement>("patchname");
const isoChk = el<HTMLInputElement>("iso");
const roofIsoChk = el<HTMLInputElement>("roofiso");
const roofColorRange = el<HTMLInputElement>("roofcolor");
const roofEdgeRange = el<HTMLInputElement>("roofedge");
const roofBallsSel = el<HTMLSelectElement>("roofballs");
const ballSetSel = el<HTMLSelectElement>("ballset");
const ballSizeRange = el<HTMLInputElement>("ballsize");
const growRanges = [el<HTMLInputElement>("roofgrow"), el<HTMLInputElement>("dualgrow")];
const foldRanges = [el<HTMLInputElement>("rooffold"), el<HTMLInputElement>("dualfold")];
const roofLinesChk = el<HTMLInputElement>("rooflines");
const regionsChk = el<HTMLInputElement>("regions");
const riseSel = el<HTMLSelectElement>("rise");
const roofPaintSel = el<HTMLSelectElement>("roofpaint");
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

/** Off the pentagrid no face has a name, so color says how many sides, and green says bent. */
const FLAT7 = ["#f2f0ea", "#e2da86", "#9a97d6", "#e8b08f", "#8fb8de", "#d98fa6"];
const BENT7 = ["#d3e4de", "#b7d3cb", "#8fbcb0", "#649c8f", "#437a6e", "#2b5a50"];
const heptaColor = (f: DualFace): string => {
    const n = f.corners.length, list = f.flat ? FLAT7 : BENT7;
    return list[Math.min(list.length - 1, n - (f.flat ? 3 : 4))];
};

/** the rhomb roof's gray */
const GRAY = new THREE.Color(0x8d93a5);

/** The Zonohedra page's colors, by how many families apart a rhomb's two gridlines are. */
const SHAPE = ["", "#e3c27e", "#8cb4d8", "#cd9163"];

/**
 * A rhomb's color from the two gridlines that cross in it: an equal mix of theirs, brought
 * to the gray's own lightness, so that turning color up changes the hue and nothing else.
 */
function rhombColor([i, j]: readonly [number, number], level: number): THREE.Color {
    const light = (c: THREE.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    const mix = new THREE.Color(COLORS[i]).lerp(new THREE.Color(COLORS[j]), 0.5);
    return GRAY.clone().lerp(mix.multiplyScalar(light(GRAY) / light(mix)), level);
}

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
    // and the sticks are thin enough to need more light than a face does
    rv.scene.add(new THREE.AmbientLight(0xffffff, 0.35));
}

// The library's guard steps γ off a singular point by nudging offsets, which can leave
// Σγ off a whole number and the page giving the wrong reason. `take` refuses instead.
const set = createGammaSet({ n: N, sum: 1, guard: false });
let radius = Math.min(MAX_RADIUS, Math.max(MIN_RADIUS, Math.round(prefs.radius)));

let roof: PentaRoof | null = null;
let dual: DualRoof | null = null;
let took = 0;
/** why the picture is not of the γ on the dials, or "" when it is */
let held = "";
/** what the patch is called: the button or preset it came from, until a dial moves it */
let name = prefs.name;
/** the γ the picture is of */
let shown: number[] = [];

/**
 * Take the patch the reticulum asks for, or keep the last good one and say why.
 *
 * A singular grid has no tiling where three lines meet, and a gem stands there instead.
 */
function take(): void {
    const t0 = performance.now();
    const gamma = set.values();
    const d = pentaPatch({
        gamma, radius, flip: set.getHeightFlip(), openSingular: true,
        rise: N === 7 ? (riseSel.value === "alike23" ? RISES.high : riseSel.value === "alike13" ? RISES.low : nthsRise(7)) : undefined,
        climbs: N === 4 && riseSel.value === "level" ? LEVEL4 : undefined,
    });
    if (!d) { held = "no rhombs here"; return; }
    roof = d;
    dual = dualRoof(d, N);
    shown = gamma;
    held = "";
    took = performance.now() - t0;
}

// ── drawing ───────────────────────────────────────────────────────

const loose = (pos: number[], color: number, opacity: number): THREE.LineSegments => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
};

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
const cuts = (): number => (radius <= 8 ? 12 : radius <= 14 ? 8 : radius <= 24 ? 5 : 3);

function filmOf(f: DualFace, D: DualRoof): Film {
    const n = cuts(), k = `${f.key}|${n}|${riseSel.value}`;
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

/**
 * The Cage's ball-and-stick metal: pale, and dark only where it reflects something dark.
 * Its menu word is "black" there and on the Exceptional page, so it is here.
 */
const metal = () => new THREE.MeshStandardMaterial({
    color: 0xd8dae0, metalness: 0.92, roughness: 0.24, envMap: metalSky(), envMapIntensity: 1,
});

// ── the pool balls ────────────────────────────────────────────────

/** Three sets of balls, one to eight. An index wears its own number's color. */
const BALL_SETS: Record<string, readonly string[]> = {
    traditional: ["#F5CE19", "#1745B5", "#D92329", "#703C91", "#F58B20", "#16834B", "#792B32", "#171717"],
    procup: ["#F5CE19", "#1745B5", "#D92329", "#ED75AD", "#F58B20", "#16834B", "#B98A58", "#171717"],
    black: ["#F5CE19", "#1745B5", "#D92329", "#ED75AD", "#A17ACD", "#85C84B", "#B98A58", "#171717"],
};

/**
 * One letter for each of the sixteen vertex stars: Kléman and Pavlovitch's names, with
 * their ST as `*`. pentagrid's `geometry/vertexenv.ts` is the source, and does not publish
 * them from its `lib/` yet.
 */
const LETTER: Record<string, string> = {
    "334": "D", "244": "Q", "2224": "K", "1333": "L", "1243": "M", "12133": "J",
    "11242": "R", "22222": "S", "112222": "T", "121213": "U", "1121122": "V",
    "1121212": "W", "11112112": "X", "11111212": "Y", "111111112": "Z", "1111111111": "*",
};

/**
 * A full-size ball's radius, in rhomb edges, and its markings as shares of its diameter:
 * the white circle and the height of the figure.
 *
 * A shrinking ball loses its colored belt first, while the circle and figure keep their
 * size. Once the circle is `THIN` of the ball there is no more belt to give, and the whole
 * ball shrinks. A figure too small to read on the screen is not drawn, nor its circle, and
 * the ball is plain color. That is under `READABLE` pixels tall, ball by ball.
 */
const POOL = 0.14, SPOT = 0.54, FIGURE = 0.3, THIN = 0.8;
const READABLE = 5.5;
const painted = new Map<string, THREE.Texture>();

/** The side of a ball that faces you: its color, and a white spot with a figure on it. */
function ballTexture(color: string, mark: string): THREE.Texture {
    const k = `${color}${mark}`;
    const had = painted.get(k);
    if (had) return had;
    const N = 256, c = document.createElement("canvas");
    c.width = c.height = N;
    const g = c.getContext("2d")!;
    g.fillStyle = color;
    g.fillRect(0, 0, N, N);
    if (mark) {
        g.fillStyle = "#fffdf5";
        g.beginPath();
        g.arc(N / 2, N / 2, (N * SPOT) / 2, 0, 2 * Math.PI);
        g.fill();
        g.fillStyle = "#171717";
        // sized by the height of its capitals, which the figures share
        const font = (px: number) => `bold ${px}px -apple-system, "Helvetica Neue", Arial, sans-serif`;
        g.font = font(100);
        g.font = font((N * FIGURE * 100) / g.measureText("H").actualBoundingBoxAscent);
        g.textAlign = "center";
        // centered by its own ink: a baseline rule sits a star far too high
        const m = g.measureText(mark);
        g.fillText(mark, N / 2, N / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    painted.set(k, t);
    return t;
}

/** which way the balls are turned, shared by all of them: always toward the camera */
const facing = { value: new THREE.Matrix3() };
/** half the picture's height in pixels, shared the same way */
const halfHeight = { value: 1 };

/**
 * A ball at every vertex of the original roof, colored by index.
 *
 * The figures have to be readable from anywhere, so every ball turns to keep its spot
 * toward you. That is one rotation for the lot, applied in the shader before each ball is
 * put in its place, and nothing is rebuilt as the camera moves.
 */
function poolBalls(d: PentaRoof, D: DualRoof, G: Growth): void {
    const mode = roofBallsSel.value;
    if (mode === "none") return;
    const set = BALL_SETS[ballSetSel.value];
    // a vertex at the rim has no whole star, so its ball has a color and no letter
    const letter = new Map(D.faces.map((f) => [f.vid, LETTER[f.star] ?? ""]));
    const racks = new Map<string, { color: string; mark: string; at: number[] }>();
    const vids = new Set(d.faces.flatMap((f) => f.vids));
    for (const v of vids) {
        const i = d.indexAt(v);
        // four families have no lowest index, and the colors go round again both ways
        const color = set[(((i - 1) % set.length) + set.length) % set.length];
        const mark = mode === "numbered" ? String(i) : mode === "lettered" ? letter.get(v) ?? "" : "";
        const k = `${color}${mark}`;
        const rack = racks.get(k);
        if (rack) rack.at.push(v);
        else racks.set(k, { color, mark, at: [v] });
    }
    const m = new THREE.Matrix4(), size = POOL * Number(ballSizeRange.value);
    // the size of ball its markings are drawn for
    const marked = Math.min(POOL, (size * THIN) / SPOT);
    for (const { color, mark, at } of racks.values()) {
        const g = new THREE.IcosahedronGeometry(size, vids.size < 500 ? 4 : vids.size < 2500 ? 2 : 1);
        const p = g.getAttribute("position"), uv = g.getAttribute("uv");
        for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / marked / 2 + 0.5, p.getY(i) / marked / 2 + 0.5);
        const mat = new THREE.MeshStandardMaterial({ map: ballTexture(color, mark), roughness: 0.22, metalness: 0 });
        mat.onBeforeCompile = (s) => {
            s.uniforms.facing = facing;
            s.uniforms.halfHeight = halfHeight;
            s.uniforms.figure = { value: 2 * marked * FIGURE };
            s.uniforms.belt = { value: new THREE.Color(color) };
            s.fragmentShader = "uniform vec3 belt;\nvarying float legible;\n" + s.fragmentShader
                .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb = mix(belt, diffuseColor.rgb, legible);");
            s.vertexShader = "uniform mat3 facing;\nuniform float halfHeight, figure;\nvarying float legible;\n" + s.vertexShader
                .replace("#include <beginnormal_vertex>", "vec3 objectNormal = facing * normal;")
                .replace("#include <begin_vertex>", `vec3 transformed = facing * position;
                    float away = (projectionMatrix * modelViewMatrix * instanceMatrix[3]).w;
                    legible = step(${READABLE.toFixed(2)}, figure * projectionMatrix[1][1] * halfHeight / away);`);
        };
        const mesh = new THREE.InstancedMesh(g, mat, at.length);
        at.forEach((v, i) => mesh.setMatrixAt(i, m.makeTranslation(...G.vertex(v))));
        mesh.onBeforeRender = (r, _s, camera) => {
            facing.value.setFromMatrix4(camera.matrixWorld);
            halfHeight.value = r.domElement.clientHeight / 2;
        };
        rv.add(mesh);
    }
}

// ── the gems ──────────────────────────────────────────────────────

/**
 * A gem's color, from the Exceptional page: pink for a saddle, green for a peak or pit, and
 * lavender from five lines up. Blue for four, which that page never has.
 */
function gemColor(kind: string): string {
    if (kind.length > 4) return "#7b63c8";
    if (kind.length === 4) return "#4f8fe0";
    // the heptagrid has two of each, told apart by shade
    if (isCap(kind, N)) return kind === "223" ? "#17a08a" : "#5fd45f";
    return kind === "124" ? "#f0567c" : "#d45fc4";
}

/** The kinds in this patch, fewest lines first, with how many of each. */
const gemKinds = (): Array<[string, number]> => {
    const by = new Map<string, number>();
    for (const g of roof?.gems ?? []) by.set(g.kind, (by.get(g.kind) ?? 0) + 1);
    return [...by].sort(([a], [b]) => a.length - b.length || a.localeCompare(b));
};

/** The gems that are open, by name: a click opens one, and another closes it. */
const open = new Set<string>();
const split = new Map<string, Leaf[][]>();
/** A gem's readings, worked out once. Its place is part of the key, since a patch can move. */
function readingsOf(g: Gem): Leaf[][] {
    const k = `${nameOfGem(g)}|${g.base.join()}|${g.edges[0][2]}`;
    let had = split.get(k);
    if (!had) split.set(k, (had = readings(g)));
    return had;
}
/** the same for one singular point however the patch is trimmed: the corner its families leave */
const nameOfGem = (g: Gem): string => `${g.families.join()}@${roof!.n[g.rim[0]]!.join()}`;
/** how far an open gem's top goes up and its underside down, in edges */
const APART = 0.9;
/** the gems as drawn, and whose each triangle is, for picking */
let stones: Array<{ mesh: THREE.Mesh; whose: number[] }> = [];

/**
 * Cut stones: flat facets, a hard shine, and the far side seen through the near one. The
 * far facets are drawn first and brighter, as light comes back up out of a real one.
 *
 * An open one is its two halves, drawn apart, with the chosen reading between them in its
 * true place: the rhombs that would fill the hole and make this an ordinary roof.
 */
function drawGems(d: PentaRoof, G: Growth, grow: number, rise: number): void {
    stones = [];
    const solid = Number(gemsRange.value);
    if (!d.gems.length || solid === 0 || grow === 0) return;
    const heap = () => ({ pos: [] as number[], col: [] as number[], edge: [] as number[], whose: [] as number[] });
    const shut = heap(), apart = heap(), c = new THREE.Color();
    const leafPos: number[] = [], leafCol: number[] = [], leafEdge: number[] = [], leafWhose: number[] = [];
    d.gems.forEach((gem, i) => {
        const at = G.centers[d.faces.length + i];
        c.set(gemColor(gem.kind));
        const put = (q: V3, by = 0): V3 => [at[0] + grow * (q[0] - gem.center[0]), at[1] + grow * (q[1] - gem.center[1]), rise * q[2] + grow * by];
        let polys: V3[][];
        if (!open.has(nameOfGem(gem))) polys = facets(gem).map((f) => f.map((q) => put(q)));
        else {
            const all = readingsOf(gem), last = all.length - 1;
            polys = [...all[last].map((t) => t.corners.map((q) => put(q, APART))), ...all[0].map((t) => t.corners.map((q) => put(q, -APART)))];
            const hue = new THREE.Color();
            for (const { corners, pair: [a, b] } of all[Math.round(Number(readingRange.value) * last)]) {
                hue.set(SHAPE[Math.min(b - a, N - b + a)]);
                const p = corners.map((q) => put(q));
                for (const k of [0, 1, 2, 0, 2, 3]) { leafPos.push(...p[k]); leafCol.push(hue.r, hue.g, hue.b); }
                leafWhose.push(i, i);
                p.forEach((q, k) => leafEdge.push(...q, ...p[(k + 1) % 4]));
            }
        }
        const { pos, col, edge, whose } = open.has(nameOfGem(gem)) ? apart : shut;
        for (const p of polys) {
            whose.push(i, i);
            // a flipped roof turns the solid over, and its facets still face out
            for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...p[k]); col.push(c.r, c.g, c.b); }
            p.forEach((q, k) => edge.push(...q, ...p[(k + 1) % 4]));
        }
    });
    for (const { pos, col, edge, whose } of [shut, apart]) {
        if (!pos.length) continue;
        // the halves of an open gem are thinner glass, to show what lies between them
        const clear = pos === apart.pos ? solid * 0.3 : solid;
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
        g.computeVertexNormals();
        for (const back of [true, false]) {
            const mesh = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({
                vertexColors: true, flatShading: true, roughness: 0.06, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03,
                envMap: metalSky(), envMapIntensity: back ? 1.5 : 1,
                side: back ? THREE.BackSide : THREE.FrontSide,
                transparent: clear < 1, opacity: back ? clear : clear * 0.72 + (clear === 1 ? 0.28 : 0), depthWrite: clear === 1,
            }));
            mesh.renderOrder = back ? 3 : 4;
            rv.add(mesh);
            stones.push({ mesh, whose });
        }
        const lg = new LineSegmentsGeometry();
        lg.setPositions(edge);
        const net = new LineSegments2(lg, new LineMaterial({ color: 0xffffff, linewidth: 1.6, transparent: true, opacity: 0.85 }));
        net.renderOrder = 5;
        rv.add(net);
    }
    if (leafPos.length) {
        const lg = new THREE.BufferGeometry();
        lg.setAttribute("position", new THREE.Float32BufferAttribute(leafPos, 3));
        lg.setAttribute("color", new THREE.Float32BufferAttribute(leafCol, 3));
        lg.computeVertexNormals();
        const mesh = new THREE.Mesh(lg, new THREE.MeshStandardMaterial({
            vertexColors: true, flatShading: true, roughness: 0.6, metalness: 0.02, side: THREE.DoubleSide,
            polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
        }));
        rv.add(mesh);
        stones.push({ mesh, whose: leafWhose });
        const line = new LineSegmentsGeometry();
        line.setPositions(leafEdge);
        rv.add(new LineSegments2(line, new LineMaterial({ color: 0x2b2e35, linewidth: 1.6 })));
    }
}

/** The gem under the pointer, or null. */
function gemAt(e: PointerEvent): Gem | null {
    if (!roof || !stones.length) return null;
    const r = rv.renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), rv.camera);
    const hit = ray.intersectObjects(stones.map((s) => s.mesh), false)[0];
    if (!hit) return null;
    const stone = stones.find((s) => s.mesh === hit.object)!;
    return roof.gems[stone.whose[hit.faceIndex!]] ?? null;
}

/** What the open gems are showing. One kind can be counted; of several only the way through. */
function readingText(): string {
    const shown = (roof?.gems ?? []).filter((g) => open.has(nameOfGem(g)));
    const t = Number(readingRange.value), lasts = new Set(shown.map((g) => readingsOf(g).length - 1));
    if (lasts.size === 1) {
        const last = [...lasts][0], at = Math.round(t * last);
        return at === 0 ? "underside" : at === last ? "top" : `step ${at} of ${last}`;
    }
    return t === 0 ? "underside" : t === 1 ? "top" : `${Math.round(t * 100)}%`;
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
            ballsSel.value === "metal" ? metal() : new THREE.MeshStandardMaterial({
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
            colored
                ? new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.12, envMap: metalSky() })
                : metal(),
            D.edges.length,
        );
        const five = COLORS.map((c) => new THREE.Color(c));
        const up = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3();
        const q = new THREE.Quaternion(), s = new THREE.Vector3();
        D.edges.forEach(([i, j], e) => {
            a.set(...D.centers[i]);
            b.set(...D.centers[j]);
            const along = b.clone().sub(a), l = along.length();
            q.setFromUnitVectors(up, along.divideScalar(l || 1));
            mesh.setMatrixAt(e, m.compose(a.add(b).multiplyScalar(0.5), q, s.set(1, l, 1)));
            if (colored) mesh.setColorAt(e, five[D.families[e]]);
        });
        rv.add(mesh);
    }
}

/** What each folded section is showing, beside its name, or that it shows nothing. */
function summarize(): void {
    const pct = (r: HTMLInputElement) => `${Math.round(Number(r.value) * 100)}%`;
    const opaque = (r: HTMLInputElement) => (Number(r.value) === 1 ? "solid" : `${pct(r)} opaque`);
    const chosen = (sel: HTMLSelectElement) => sel.selectedOptions[0]?.text ?? "";
    const say = (id: string, parts: Array<string | false>) => {
        el<HTMLElement>(id).textContent = parts.filter(Boolean).join(" · ") || "off";
    };
    const sharp = Number(sharpRange.value), heavy = Number(roofEdgeRange.value);
    const roofOn = Number(roofRange.value) > 0, dualOn = Number(dualRange.value) > 0;
    const g = Number(growRanges[0].value), f = Number(foldRanges[0].value);
    const stage = g === 0 ? "on the grid" : g === 1 && f === 1 ? "full" : `${pct(growRanges[0])}, ${f === 0 ? "flat" : `${pct(foldRanges[0])} folded`}`;
    const found = gemKinds();
    el<HTMLElement>("s-gems").hidden = found.length === 0;
    const opened = (roof?.gems ?? []).filter((x) => open.has(nameOfGem(x))).length;
    say("n-gems", [Number(gemsRange.value) > 0 && opaque(gemsRange), opened > 0 && `${opened} open`]);
    el<HTMLElement>("readingrow").hidden = opened === 0;
    el<HTMLElement>("gemhint").hidden = opened > 0;
    el<HTMLElement>("readingout").textContent = opened ? readingText() : "";
    el<HTMLButtonElement>("openall").textContent = opened ? "Close all" : "Open all";
    el<HTMLElement>("gemlist").innerHTML = found.map(([k, m]) => `<span><i style="background:${gemColor(k)}"></i>${m} × ${k}</span>`).join("");
    say("n-roof-grow", [stage, roofLinesChk.checked && "gridlines"]);
    say("n-dual-grow", [stage, regionsChk.checked && "K-regions"]);
    say("n-roof-faces", [
        roofOn && opaque(roofRange),
        roofOn && (Number(roofColorRange.value) ? `${pct(roofColorRange)} color${roofPaintSel.value === "shape" ? " by shape" : ""}` : "gray"),
        roofIsoChk.checked && "isoglosses",
    ]);
    say("n-roof-edges", [heavy === 1 ? "hairline" : heavy > 1 && `${heavy} pixels`]);
    say("n-roof-vertices", roofBallsSel.value === "none" ? [] : [
        `${chosen(roofBallsSel)} balls`, chosen(ballSetSel),
        Number(ballSizeRange.value) < 1 && `${pct(ballSizeRange)} size`,
    ]);
    say("n-dual-faces", [
        dualOn && opaque(dualRange),
        dualOn && (sharp === 1 ? "creased" : sharp === 0 ? "soap film" : `${pct(sharpRange)} creased`),
        dualOn && paletteSel.value !== DEFAULTS.palette && chosen(paletteSel),
        isoChk.checked && "isoglosses",
    ]);
    say("n-dual-edges", [
        sticksSel.value !== "none" && `${chosen(sticksSel)} sticks`,
        edgesChk.checked && "outline",
        // a soap film has no creases to draw
        creasesChk.checked && sharp > 0 && "creases",
    ]);
    say("n-dual-vertices", [ballsSel.value !== "none" && `${chosen(ballsSel)} balls`]);
}

/** Lines in the five gridline colors, `width` pixels wide. */
function gridlines(all: readonly Strand[], width: number, opacity: number): THREE.Object3D {
    const g = new LineSegmentsGeometry(), five = COLORS.map((c) => new THREE.Color(c));
    g.setPositions(all.flatMap(({ a, b }) => [...a, ...b]));
    g.setColors(all.flatMap(({ family }) => [0, 1].flatMap(() => five[family].toArray())));
    return new LineSegments2(g, new LineMaterial({
        vertexColors: true, linewidth: width, transparent: opacity < 1, opacity,
    }));
}

/** A film let down with its face. Exact standing up; on the way, only the same shape scaled. */
function lowered(film: Film, rise: number): Film {
    if (rise === 1) return film;
    const down = (z: number) => z * rise;
    return {
        ...film, creased: film.creased.map(down), film: film.film.map(down),
        corners: film.corners.map(([x, y, z]): V3 => [x, y, z * rise]),
    };
}

/** A film carried along by its corners to wherever a half-grown face has them. */
function carried(film: Film, f: DualFace, D: DualRoof, rise: number): Film {
    const corners = f.order.map((i) => D.centers[f.corners[i]]);
    const at = film.hold.map(({ of, by }) => [0, 1, 2].map((k) => of.reduce((s, c, i) => s + corners[c][k] * by[i], 0)));
    return {
        ...film, corners,
        xy: at.map(([x, y]): [number, number] => [x, y]),
        creased: at.map((p) => p[2]),
        film: at.map((p, i) => p[2] + (film.film[i] - film.creased[i]) * rise),
    };
}

function draw(): void {
    summarize();
    rv.clear();
    if (!roof || !dual) return;

    const roofAlpha = Number(roofRange.value), dualAlpha = Number(dualRange.value);
    const sharp = Number(sharpRange.value);
    const grow = Number(growRanges[0].value), fold = Number(foldRanges[0].value), rise = grow * fold;
    const G = growth(roof, dual, grow, fold), D: DualRoof = { ...dual, centers: G.centers };
    const folds: number[] = [], isos: number[] = [];
    // Quarters of an index step, the same heights the roof's own isoglosses stand at.
    // They rise with the surface, each keeping to its own place on it, and a level grid has none.
    const level = rise > 1e-3;
    const base = D.centers.reduce((a, c) => Math.min(a, c[2]), Infinity), quarter = (rise * roof.step) / 4;
    // Finer close up, and never so coarse that a fold cannot show its whole pattern
    const unit = Math.min(0.036, Math.max(0.018, 0.003 * radius));

    const shaped = new Map<string, Shaped>();
    {
        const pos: number[] = [], nrm: number[] = [], col: number[] = [];
        const c = new THREE.Color();
        for (const f of dual.faces) {
            c.set(N === 5 && !f.gem ? colorOf(f.kind) : heptaColor(f));
            if (f.flat) {
                const p = f.corners.map((i) => D.centers[i]);
                const u = [0, 1, 2].map((k) => p[1][k] - p[0][k]), v = [0, 1, 2].map((k) => p[2][k] - p[0][k]);
                const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
                const l = Math.hypot(...n) || 1;
                if (isoChk.checked && level) isos.push(...contours(p, p.slice(2).map((_, i) => [0, i + 1, i + 2]), base, quarter));
                for (let i = 1; i + 1 < p.length; i++) for (const q of [p[0], p[i], p[i + 1]]) {
                    pos.push(...q);
                    nrm.push(n[0] / l, n[1] / l, n[2] / l);
                    col.push(c.r, c.g, c.b);
                }
                continue;
            }
            let sh = shaped.get(f.key);
            // Full grown, two faces with one key are copies and share a shape. Before that
            // no two regions are alike, and each takes the mesh along with its own corners.
            if (!sh) {
                sh = shape(grow === 1 ? lowered(filmOf(f, dual), rise) : carried(filmOf(f, dual), f, D, rise), sharp);
                if (grow === 1) shaped.set(f.key, sh);
            }
            const { film, z, normals } = sh;
            const place = placing(f, D, film);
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
            if (isoChk.checked && level) isos.push(...contours(where, film.tris, base, quarter));
            if (creasesChk.checked && sharp > 0) for (const { run, mountain } of film.creases) {
                // straight at every sharpness that has corners; bent in between
                const path = sharp === 1 ? [where[run[0]], where[run[run.length - 1]]] : run.map((i) => where[i]);
                folds.push(...dashes(path, mountain ? MOUNTAIN : VALLEY, unit));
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
    frameOf(D);
    if (edgesChk.checked) rv.add(lines(dual.edges, D, 0x2b2e35));
    if (regionsChk.checked) {
        const start = growth(roof, dual, 0, 0).centers;
        rv.add(gridlines(dual.edges.map(([a, b], e) => ({ a: start[a], b: start[b], family: dual!.families[e] })), 1.5, 0.55));
    }
    if (roofLinesChk.checked) rv.add(gridlines(strands(roof, G), 3.5, 1));
    if (isos.length) rv.add(loose(isos, 0x1d2026, 0.6));
    // A crease fades out as the face loses it, and a film has none to draw. Two pixels
    // wide, since the dots of a mountain fold are too small to see at one.
    if (folds.length) {
        const g = new LineSegmentsGeometry();
        g.setPositions(folds);
        rv.add(new LineSegments2(g, new LineMaterial({
            color: 0x3a3d44, linewidth: 2, transparent: sharp < 1, opacity: sharp,
        })));
    }
    poolBalls(roof, dual, G);
    drawGems(roof, G, grow, rise);

    const tiles = roof.faces.map((_, i) => G.tile(i));
    if (roofAlpha > 0 && grow > 0) {
        const g = new THREE.BufferGeometry(), per = 6;
        const at = tiles.flatMap((t) => [0, 1, 2, 0, 2, 3].flatMap((i) => t[i]));
        g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
        const depth = Number(roofColorRange.value), hue: number[] = [];
        for (const f of roof.faces) {
            const c = roofPaintSel.value === "shape"
                ? GRAY.clone().lerp(new THREE.Color(SHAPE[roof!.shape[f.id]]), depth)
                : rhombColor(f.pair, depth);
            for (let i = 0; i < per; i++) hue.push(c.r, c.g, c.b);
        }
        g.setAttribute("color", new THREE.Float32BufferAttribute(hue, 3));
        g.computeVertexNormals();
        const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
            color: 0xffffff, vertexColors: true, roughness: 0.7, metalness: 0, flatShading: true,
            side: THREE.DoubleSide,
            transparent: roofAlpha < 1, opacity: roofAlpha, depthWrite: roofAlpha === 1,
            polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
        }));
        mesh.renderOrder = 1;
        rv.add(mesh);
    }
    const heavy = Number(roofEdgeRange.value);
    if (heavy > 0 && grow > 0) {
        const seen = new Set<string>(), pos: number[] = [];
        roof.faces.forEach((f, t) => {
            for (let i = 0; i < 4; i++) {
                const a = f.vids[i], b = f.vids[(i + 1) % 4], k = a < b ? `${a}|${b}` : `${b}|${a}`;
                // neighbors share an edge once they have met, and until then have one each
                if (grow === 1 && seen.has(k)) continue;
                seen.add(k);
                pos.push(...tiles[t][i], ...tiles[t][(i + 1) % 4]);
            }
        });
        // The first step is a hairline as faint as the faces allow. From there the slider is
        // the width in pixels, and the line firms up as it widens.
        const faint = 0.3 + roofAlpha * 0.7;
        let net: THREE.Object3D = loose(pos, 0x5b6172, faint);
        if (heavy > 1) {
            const lg = new LineSegmentsGeometry();
            lg.setPositions(pos);
            net = new LineSegments2(lg, new LineMaterial({
                color: 0x5b6172, linewidth: heavy, transparent: true,
                opacity: faint + (1 - faint) * (heavy - 1) / (Number(roofEdgeRange.max) - 1),
            }));
        }
        net.renderOrder = 2;
        rv.add(net);
    }
    if (roofIsoChk.checked && level) {
        const pos: number[] = [];
        for (const t of tiles) pos.push(...contours(t, [[0, 1, 2], [0, 2, 3]], base, quarter));
        rv.add(loose(pos, 0x3d4353, 0.55));
    }
}

function report(): void {
    if (!roof || !dual) { statusEl.textContent = held; return; }
    const g = shown.map((v) => String(Number(v.toFixed(4)))).join(", ");
    statusEl.textContent =
        (held ? `Holding the last patch: ${held}. ` : "") +
        `${roof.faces.length} rhombi${roof.gems.length ? ` and ${roof.gems.length} gem${roof.gems.length === 1 ? "" : "s"}` : ""} → ${dual.faces.length} dual faces, ${dual.edges.length} sides, ` +
        `${dual.creases.length} creases · γ = (${g}) · Σγ = ${Number(shown.reduce((a, b) => a + b, 0).toFixed(4))}${N === 5 && penroseSum(shown) === null ? ", not Penrose" : ""}${N === 4 ? "" : ` · ${dual.terraces} terrace${dual.terraces === 1 ? "" : "s"}`} · ${took.toFixed(0)} ms`;
    statusEl.classList.toggle("held", held !== "");
}

/** How far out the picture goes, over the narrower way across the window. */
const reach = (): number => {
    let r = 0;
    for (const f of roof?.faces ?? []) for (const v of f.vids) r = Math.max(r, Math.hypot(...roof!.point(v)));
    const { clientWidth: w, clientHeight: h } = rv.renderer.domElement;
    return r / Math.min(1, w / Math.max(1, h));
};

function rebuild(reframe = false): void {
    take();
    titleEl.innerHTML = `${called(name in NOTATION || [...PATCHES, ...ANTI, ...SINGULAR].some(([, l]) => l === name) ? name : "by dial")} · radius ${radius}`;
    draw();
    report();
    if (reframe) rv.frame(reach() * 1.15);
}

// The dials report every step of a drag, and one build per frame is all that shows.
let pending = false;
function soon(): void {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; rebuild(); });
}

// ── the reticulum ─────────────────────────────────────────────────

function setRadius(v: number): void {
    const want = Math.min(MAX_RADIUS, Math.max(MIN_RADIUS, Math.round(v) || DEFAULTS.radius));
    radiusBox.value = String(want);
    if (want === radius) return;
    radius = want;
    rebuild(true);
}

const { panel } = mountFloatingReticulum(set, {
    colors: COLORS,
    buttons: el<HTMLElement>("reticulum-buttons"),
    // Its own name: pentagrid's pages are on the same origin and store under theirs.
    id: "wr-dual-reticulum",
    x: () => Math.max(12, window.innerWidth - 330),
    y: 64,
});

/** A preset is the whole vector, so the held total has to be released first. */
function setGamma(g: readonly number[]): void {
    set.setLocked(-1);
    set.setValues(g);
    // then hold it again, so one dial cannot walk out of its class by itself
    set.setLocked(0);
}
setGamma(prefs.gamma);
set.onChange(() => {
    // The panel's title is the preset's name once one is chosen, and stays when a dial
    // moves. The patch's own name is only claimed while the offsets are that preset's.
    const now = set.values();
    const same = [...PATCHES, ...ANTI, ...SINGULAR].find(([, , g]) => g.every((v, i) => Math.abs(v - now[i]) < 1e-9));
    name = same ? same[1] : "by dial";
    soon();
});

for (const [host, list] of [["patches", PATCHES], ["anti", ANTI], ["singular", SINGULAR]] as const) for (const [title, label, gamma] of list) {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = called(label);
    b.addEventListener("click", () => { setGamma(gamma); panel.setTitle(title); });
    el<HTMLElement>(host).appendChild(b);
}

// ── controls ──────────────────────────────────────────────────────

for (const a of Array.from(document.querySelectorAll<HTMLAnchorElement>("#grids a"))) {
    if (a.dataset.grid === String(N)) a.setAttribute("aria-current", "true");
}
// one page, and the words and the menu follow the grid
for (const p of Array.from(document.querySelectorAll<HTMLElement>("[data-n]"))) p.hidden = !p.dataset.n!.includes(String(N));
if (N === 7) {
    document.querySelector('nav a[aria-current="page"]')?.removeAttribute("aria-current");
    document.querySelector('nav a[href$="?n=7"]')?.setAttribute("aria-current", "page");
}
if (N !== 5) document.title = `${N === 7 ? "Heptagrid" : "Tetragrid"} Roof — Wieringa Roof`;
riseSel.replaceChildren(...RISE_MENU[N].map(([v, label]) => new Option(label, v)));
if (N === 7) {
    const old = document.createElement("optgroup");
    old.label = "earlier tries";
    old.append(...Array.from(riseSel.options).slice(1));
    riseSel.append(old);
}
riseSel.value = prefs.rise;
if (!riseSel.value) riseSel.value = DEFAULTS.rise;
riseSel.addEventListener("input", () => rebuild());
roofPaintSel.value = prefs.roofPaint;
if (!roofPaintSel.value) roofPaintSel.value = DEFAULTS.roofPaint;
roofPaintSel.addEventListener("input", draw);
if (N !== 5) {
    // the vertex letters and the rhomb-group palettes are the pentagrid's
    roofBallsSel.querySelector('option[value="lettered"]')?.remove();
    paletteSel.closest("label")!.hidden = true;
    document.querySelector("#anti .cap")!.textContent = "Half-way sums";
    el<HTMLElement>("anti").hidden = ANTI.length === 0;
} else riseSel.closest("label")!.hidden = true;

prefs.palette = paletteOptions(paletteSel, "groups", prefs.palette);
for (const [range, v] of [[gemsRange, prefs.gems], [roofRange, prefs.roof], [dualRange, prefs.dual], [sharpRange, prefs.sharp], [ballSizeRange, prefs.ballSize],
    [roofColorRange, prefs.roofColor], [roofEdgeRange, prefs.roofEdge]] as const) {
    range.value = String(v);
    range.addEventListener("input", draw);
}
// One pair of numbers for both roofs, so each slider has a twin in the other's section
for (const [twins, v] of [[growRanges, prefs.grow], [foldRanges, prefs.fold]] as const) {
    for (const range of twins) {
        range.value = String(v);
        range.addEventListener("input", () => {
            for (const t of twins) t.value = range.value;
            draw();
        });
    }
}
for (const [chk, v] of [
    [roofLinesChk, prefs.roofLines], [regionsChk, prefs.regions],
    [roofIsoChk, prefs.roofIso],
    [isoChk, prefs.iso], [edgesChk, prefs.edges], [creasesChk, prefs.creases],
] as const) {
    chk.checked = v;
    chk.addEventListener("input", draw);
}
for (const [sel, v, home] of [
    [roofBallsSel, prefs.roofBalls, DEFAULTS.roofBalls], [ballSetSel, prefs.ballSet, DEFAULTS.ballSet],
    [ballsSel, prefs.balls, DEFAULTS.balls], [sticksSel, prefs.sticks, DEFAULTS.sticks],
] as const) {
    sel.value = v;
    if (!sel.value) sel.value = home;
    sel.addEventListener("input", draw);
}
readingRange.addEventListener("input", draw);
el<HTMLButtonElement>("openall").addEventListener("click", () => {
    const any = (roof?.gems ?? []).some((g) => open.has(nameOfGem(g)));
    open.clear();
    if (!any) for (const g of roof?.gems ?? []) open.add(nameOfGem(g));
    draw();
});
{
    // a click is a press that goes nowhere; anything longer is the view being turned
    const canvas = rv.renderer.domElement;
    let from: [number, number] | null = null;
    canvas.addEventListener("pointerdown", (e) => { from = e.button === 0 ? [e.clientX, e.clientY] : null; });
    canvas.addEventListener("pointerup", (e) => {
        const still = from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 5;
        from = null;
        const g = still ? gemAt(e) : null;
        if (!g) return;
        const k = nameOfGem(g);
        if (!open.delete(k)) open.add(k);
        draw();
    });
    canvas.addEventListener("pointermove", (e) => { if (!e.buttons) canvas.style.cursor = gemAt(e) ? "pointer" : ""; });
}
radiusBox.value = String(radius);
radiusBox.addEventListener("change", () => setRadius(Number(radiusBox.value)));
paletteSel.addEventListener("change", draw);
wheelable(document.getElementById("controls")!);

function persist(): void {
    savePrefs(PREFS_KEY, {
        gamma: shown.length ? shown : prefs.gamma,
        name,
        radius,
        rise: riseSel.value,
        roofPaint: roofPaintSel.value,
        grow: Number(growRanges[0].value),
        fold: Number(foldRanges[0].value),
        roofLines: roofLinesChk.checked,
        regions: regionsChk.checked,
        gems: Number(gemsRange.value),
        roof: Number(roofRange.value),
        roofIso: roofIsoChk.checked,
        roofColor: Number(roofColorRange.value),
        roofEdge: Number(roofEdgeRange.value),
        roofBalls: roofBallsSel.value,
        ballSet: ballSetSel.value,
        ballSize: Number(ballSizeRange.value),
        dual: Number(dualRange.value),
        palette: paletteSel.value,
        sharp: Number(sharpRange.value),
        iso: isoChk.checked,
        edges: edgesChk.checked,
        sticks: sticksSel.value,
        creases: creasesChk.checked,
        balls: ballsSel.value,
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
