// Golden rhombi in space, drawn the way the Cage draws them.
//
// Everything on `rhombohedra.html` that is about *looking* rather than about the
// dissection: faces as flat quads or as crossing ribbons, a frame of edges or of ball
// and stick, two cameras for the two projections, and lights that hang either in the
// world or on the eye. The Cage still carries its own copy; this module exists because
// the Exceptional page wants the same language for a different subject, and copying a
// renderer is how two pages come to disagree about what a color means.
//
// The subject is a bag of **golden rhombi**, each with the two axes it is spanned by.
// That is all the schemes need: `Kowalewski five` colors a face by its axis pair, and
// `bands` colors it by the two ribbons crossing it. Where the rhombi come from — the
// cells of a zonohedron, or a Wieringa roof lifted out of the plane — is not this
// module's business.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { pairColorOn } from "./dissect.js";
import type { AxisSet } from "./dissect.js";
import type { V3 } from "./solids.js";

/**
 * One rhombus to draw.
 *
 * `corners` wound in order, and `dirs` naming the generator each pair of edges runs
 * along: edges 0 and 2 (corner 0→1, 2→3) lie along `dirs[0]`, edges 1 and 3 along
 * `dirs[1]`. Sorting them would lose which is which, and a ribbon cannot be drawn
 * without knowing — the same fact `bandAxes` carries for a cell face.
 */
export interface GoldenFace {
    corners: [V3, V3, V3, V3];
    dirs: [number, number];
}

// `FaceMode`, `EdgeMode` and `Scheme` lived here and are gone. Faces are a number now
// rather than three names, the frame is two independent choices rather than one mode,
// and the two colorings stack instead of excluding one another — so each of the three
// was a smaller question than the thing it was standing for.
/**
 * What colors a stick.
 *
 * An edge of a golden rhombus runs along one of the two generators spanning it, so it
 * can be colored by that one — **parallel** — or by the other, which is the ribbon
 * crossing it — **perpendicular**. Black is neither, for when the frame should say
 * nothing and leave the colors to the faces.
 */
export type Sticks = "parallel" | "perpendicular" | "black" | "none";

/**
 * A cover over one or more faces.
 *
 * `group` is what the rim is computed per: edges are counted within a group, and an
 * edge belonging to one face of it is a boundary. `edges` decides what is drawn —
 * `rim` the boundary only, which is right for a cap laid over part of a surface, and
 * `all` for a **closed solid**, which has no boundary at all, every edge belonging to
 * two of its faces, so a rim there would come out empty.
 */
export interface Cap {
    /** Draw nothing at all for this face — no fill, no edge, no bead, no rim. */
    hidden?: boolean;
    /**
     * Paint the face flat in `color` instead of letting the scheme have it. Left false —
     * which is the default — the face is drawn exactly as the rest of the surface is,
     * and the cap contributes **only its rim**. That is how a singularity shows on this
     * page: not as a colored patch laid over the tiling, but as the same golden rhombi
     * everything else is made of, outlined.
     */
    fill?: boolean;
    color: THREE.Color;
    group: number;
    edges?: "rim" | "all";
    /**
     * Draw the face banded rather than flat, with `color` as its ground and **only the
     * ribbon of this generator** shown. A skewb carries one band: the two rhombi of the
     * ribbon segment take it and the third, which does not run along that generator,
     * stays bare — which is the figure itself, a ribbon with a third rhomb added.
     */
    band?: number;
    /** color the rim by the generator each edge runs along, rather than one color */
    rimByBand?: boolean;
    /** one color for this cap's whole rim, overriding `rimByBand` — the hover mark */
    rim?: THREE.Color;
    /**
     * The shell color this face wears — a wash laid over everything the face already
     * shows, at `shellAlpha`.
     *
     * This was `ground`, which painted only the part of the face outside its ribbons.
     * That made the figure a layer *beneath* the bands, which is the wrong way round:
     * the shell is what is being pointed at. As an overprint it covers the banding at
     * full strength and lets it through at less, and the slider is the whole range
     * between "a solid pink hexahedron" and "nothing but an outline".
     */
    shell?: THREE.Color;
}

export interface DrawOptions {
    /**
     * **The base**: white, saturated toward the face's Kowalewski color.
     *
     * 0 is solid white and 1 solid Kowalewski, and it is one number because there was
     * never anything else in that row. It was three controls — a `tint` checkbox, its
     * strength, and a `white base` checkbox — and all three were asking the same
     * question: how much of the five-coloring is in the white. A checkbox is that
     * question answered at one end of the range.
     */
    baseSat: number;
    /** the ribbons, laid over the base */
    bands: boolean;
    /** ribbon width as a fraction of the face */
    ribbon: number;
    /**
     * How strongly the ribbons print on what is under them, 0 to 1.
     *
     * The bands are a *layer*, not a replacement: each is laid over the backdrop the
     * base left, so at 1 a ribbon is its own full color — never washed by the base —
     * and at 0 it is gone.
     */
    bandAlpha: number;
    /**
     * How strongly a figure's shell prints on what is under it, 0 to 1.
     *
     * The shell is the **top** layer — the pink or purple wash a singularity wears —
     * so at 1 it covers the banding flat and at 0 it is gone and only the rim says a
     * figure is there. It used to be the *ground*, painted only where the ribbons were
     * not, which put it under the bands rather than over them.
     */
    shellAlpha: number;
    /**
     * **The base's own opacity**, 0 — invisible, the scene showing through — to 1.
     *
     * It governs the base *alone*. The bands keep their own strength and a shell keeps
     * its gas, so turning the base down leaves the ribbons standing over the scene as a
     * lattice with the figures still in it, which is the picture it is for. It was the
     * whole mesh's opacity, which made it a master fader with the layers above it along
     * for the ride.
     *
     * It is carried as **per-vertex alpha** rather than on the material, since one mesh
     * has one opacity and this needs two. three.js reads a four-component `color`
     * attribute as RGBA (`USE_COLOR_ALPHA`), so a base patch goes in at this and a band
     * patch at 1.
     */
    faceOpacity: number;
    /** beads at the corners, their own choice now rather than half of a frame mode */
    balls: boolean;
    /** the frame, and what colors it */
    sticks: Sticks;
    /** which axes the solid stands on, so the coloring can be minimal on it */
    axes: AxisSet;
    /**
     * Height shading, the same as the 3D page's and for the same reason — one surface
     * drawn two ways should not disagree about which way is up.
     *
     * `shadeAt` gives a **signed** parameter at a point, −1 at the lowest part of the
     * surface and +1 at the highest, and the color is lerped toward white above the
     * middle and toward black below by `amount · |t| · 0.55`. Two differences from what
     * this module did before, both of which matter: it is **per vertex**, so a rhombus
     * carries a gradient rather than one flat tone, and it lightens as well as darkens.
     */
    shadeAt?: (p: V3) => number;
    /** how strongly, 0 to 1 */
    shadeAmount?: number;
    /**
     * Cover a face rather than draw it: return a color and the rhombus is painted flat
     * in it with **no edges of its own**, so a run of capped faces reads as one surface
     * and not as the tiling underneath. The boundary of the capped region is then drawn
     * as a `rim` — the edges belonging to exactly one capped face — which is how a
     * singularity shows as a solid covering its own shadow.
     */
    capOf?: (f: GoldenFace, i: number) => Cap | null;
    /** the rim around the capped regions */
    rimColor?: number;
}

// ── the palettes ──────────────────────────────────────────────────

/** The Kowalewski five, at the strengths the three-dimensional pages use. */
export const FIVE = [0xd94f3d, 0xe8a33d, 0x4f9d4a, 0x3d7fc4, 0x9b59b6].map(
    (h) => new THREE.Color(h),
);
/** One per axis for the ribbons: the five, plus a teal for a sixth axis. */
export const BAND = [...FIVE, new THREE.Color(0x2f9e9e)];
/** What a face shows outside its ribbons: the page's own background. */
export const BAND_GROUND = new THREE.Color(0xf4f1e8);

const bandColor = (axis: number, axes: AxisSet): THREE.Color =>
    BAND[axes.indexOf(axis)] ?? BAND_GROUND;

/**
 * The sky the metal reflects.
 *
 * A metallic surface with nothing to reflect renders **black** — metalness is a
 * statement about *reflection*, and an empty scene reflects nothing. So the beads and
 * the black rods get a small gradient to work against, applied to those materials alone
 * rather than to `scene.environment`, which would relight the faces and the rims too.
 *
 * The Cage carries the same texture at the top of `rhombohedra3d.ts`; the two must
 * agree, since this is the material that page's ball-and-stick is made of. Built on
 * first use rather than at module load: a module that touches `document` while being
 * imported cannot be loaded by a checker under node.
 */
let METAL_SKY: THREE.Texture | null = null;
export function metalSky(): THREE.Texture {
    if (METAL_SKY) return METAL_SKY;
    const c = document.createElement("canvas");
    c.width = 8;
    c.height = 64;
    const g = c.getContext("2d")!;
    const grad = g.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.45, "#cdd2da");
    grad.addColorStop(0.62, "#8d939d");
    grad.addColorStop(1, "#3f434b");
    g.fillStyle = grad;
    g.fillRect(0, 0, 8, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    METAL_SKY = tex;
    return tex;
}

const CROSS = new Map<string, THREE.Color>();
function crossColor(a: THREE.Color, b: THREE.Color): THREE.Color {
    const k = `${a.getHex()},${b.getHex()}`;
    let hit = CROSS.get(k);
    if (!hit) CROSS.set(k, (hit = new THREE.Color((a.r + b.r) / 2, (a.g + b.g) / 2, (a.b + b.b) / 2)));
    return hit;
}

/**
 * The color of `c` at the point `p`, shaded by height. Lerped toward white above the
 * middle of the surface and toward black below it, which is `shadeColor` in
 * `roofview.ts` written out — the 3D page and this one then agree.
 */
function shadeRGB(c: THREE.Color, p: V3, o: DrawOptions): [number, number, number] {
    const amt = o.shadeAmount ?? 0;
    if (amt <= 0 || !o.shadeAt) return [c.r, c.g, c.b];
    const t = o.shadeAt(p);
    const k = amt * Math.min(1, Math.abs(t)) * 0.55;
    const to = t >= 0 ? 1 : 0;
    return [c.r + (to - c.r) * k, c.g + (to - c.g) * k, c.b + (to - c.b) * k];
}

// ── the view ──────────────────────────────────────────────────────

export interface GoldenView {
    scene: THREE.Scene;
    controls: OrbitControls;
    /** the camera in use — swapped by `setProjection`, so read it, do not keep it */
    camera(): THREE.PerspectiveCamera | THREE.OrthographicCamera;
    /** world-fixed lights, or lights carried with the eye */
    setLighting(eye: boolean): void;
    /** perspective, or parallel */
    setProjection(ortho: boolean): void;
    setSpin(on: boolean): void;
    /** stand back far enough to hold a sphere of this radius, keeping the direction */
    frame(radius: number): void;
    /** replace what is drawn */
    draw(faces: GoldenFace[], opts: DrawOptions): void;
    clear(): void;
    resize(): void;
    start(): void;
    /** how many triangles the last draw emitted, for the readout */
    triangles(): number;
    /**
     * Which face is under the pointer, as an index into the array last drawn, or null.
     *
     * Works by keeping, per triangle, the face it came from — the faces are merged into
     * one buffer for speed, so three.js can only report a triangle and the mapping has
     * to be carried alongside.
     */
    pick(ev: { clientX: number; clientY: number }): number | null;
}

const FOV = 34;
/** The opening eye point, and the distance the fit factor is read off. */
const EYE: V3 = [3.4, -4.2, 3.0];
/**
 * Straight down, near enough. Two degrees off the vertical rather than none: with `up`
 * along z a camera exactly on the axis has no horizon to orbit about, and OrbitControls
 * degenerates. Two degrees is invisible and keeps the controls sane.
 */
export const PLAN_VIEW: V3 = [0, -0.035, 1];
const LAMPS_WORLD: V3[] = [[4, -6, 8], [-6, 4, -2]];
const LAMPS_EYE: V3[] = [[3, 4, 5], [-4, -2, -1]];
/** Where a face is cut for its ribbons, in half-edge coordinates. */
const cutsAt = (w: number) => [-1, -w, w, 1];

export function createGoldenView(
    host: HTMLElement, background = 0xf4f1e8, eye: V3 = EYE,
): GoldenView {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(background);

    // Two cameras, because a projection cannot be changed on a camera that has one.
    const persp = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
    const ortho = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 400);
    const eye0 = Math.hypot(...eye) < 1e-9 ? EYE : eye;
    for (const c of [persp, ortho]) {
        c.position.set(eye0[0], eye0[1], eye0[2]);
        c.up.set(0, 0, 1);
    }
    let cam: THREE.PerspectiveCamera | THREE.OrthographicCamera = persp;
    let orthoHalf = 1.9;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(persp, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    // Pan with the right button, as the 3D page has it — that page simply leaves
    // OrbitControls at its defaults, and the Cage turns panning off because a single
    // solid at the origin never needs it. A patch of six hundred rhombi does: without
    // it the only way to look at a skewb out near the rim is to zoom the whole thing.
    // Left drags to orbit, right drags to pan, wheel dollies.
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controls.autoRotateSpeed = 1.0;
    controls.addEventListener("start", () => { controls.autoRotate = false; });
    // A hand only while the pointer is down and moving. The canvas used to show `grab`
    // at rest, which says "this is for dragging" on a surface whose whole point is that
    // you can click it.
    const el = renderer.domElement;
    el.style.cursor = "default";
    el.addEventListener("pointerdown", () => { el.style.cursor = "grabbing"; });
    for (const ev of ["pointerup", "pointercancel", "pointerleave"]) {
        el.addEventListener(ev, () => { el.style.cursor = "default"; });
    }

    scene.add(new THREE.AmbientLight(0xffffff, 0.68));
    const lamps = new THREE.Group();
    const key = new THREE.DirectionalLight(0xffffff, 1.35);
    const rim = new THREE.DirectionalLight(0xffffff, 0.32);
    lamps.add(key, rim);
    scene.add(lamps);
    // Both cameras join the graph so whichever carries the lights has its children
    // traversed. A camera draws nothing itself, so this costs nothing.
    scene.add(persp, ortho);

    let drawn: THREE.Object3D[] = [];
    let edgeMats: LineMaterial[] = [];
    /** vertices pushed, which is **three per triangle** — the picking map is per
     *  triangle, so it is filled against `tris / 3` and not against this. */
    let verts = 0;
    /** the face each emitted triangle belongs to, parallel to the position buffer */
    let triFace: number[] = [];
    let faceMesh: THREE.Mesh | null = null;
    const raycaster = new THREE.Raycaster();

    function clear(): void {
        for (const o of drawn) {
            scene.remove(o);
            const m = o as THREE.Mesh;
            m.geometry?.dispose();
            const mat = m.material;
            if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
            else mat?.dispose();
        }
        drawn = [];
        edgeMats = [];
        faceMesh = null;
    }

    function resize(): void {
        const w = host.clientWidth, h = host.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        for (const m of edgeMats) m.resolution.set(w, h);
        persp.aspect = w / h;
        persp.updateProjectionMatrix();
        // An orthographic frustum has no field of view to stretch, so the aspect has to
        // go into its width by hand or the solid comes out squashed.
        ortho.top = orthoHalf;
        ortho.bottom = -orthoHalf;
        ortho.right = (orthoHalf * w) / h;
        ortho.left = -ortho.right;
        ortho.updateProjectionMatrix();
    }

    function setLighting(eye: boolean): void {
        const offs = eye ? LAMPS_EYE : LAMPS_WORLD;
        key.position.set(offs[0][0], offs[0][1], offs[0][2]);
        rim.position.set(offs[1][0], offs[1][1], offs[1][2]);
        const hostObj: THREE.Object3D = eye ? cam : scene;
        if (lamps.parent !== hostObj) hostObj.add(lamps);
    }

    function setProjection(wantOrtho: boolean): void {
        const next = wantOrtho ? ortho : persp;
        if (next === cam) return;
        if (next === ortho) {
            // size the frustum to the perspective camera's apparent height, so ticking
            // the box changes the projection and nothing else
            const d = persp.position.distanceTo(controls.target);
            orthoHalf = d * Math.tan((FOV / 2) * (Math.PI / 180));
            ortho.zoom = 1;
        }
        next.position.copy(cam.position);
        next.up.copy(cam.up);
        const carried = lamps.parent === cam;
        cam = next;
        if (carried) next.add(lamps);
        // The typings give `object` as a perspective camera; OrbitControls branches on
        // `isOrthographicCamera` throughout and drives both.
        (controls as unknown as { object: THREE.Camera }).object = next;
        resize();
        controls.update();
    }

    /** The distance the camera stands per unit radius, read off the opening view. */
    const FIT = Math.hypot(EYE[0], EYE[1], EYE[2]) / ((1 + Math.sqrt(5)) / 2);

    function frame(radius: number): void {
        const dir = new THREE.Vector3().subVectors(cam.position, controls.target);
        if (dir.lengthSq() < 1e-12) dir.set(eye0[0], eye0[1], eye0[2]);
        dir.setLength(Math.max(radius, 1e-6) * FIT);
        cam.position.copy(controls.target).add(dir);
        if (cam === ortho) {
            orthoHalf = radius * FIT * Math.tan((FOV / 2) * (Math.PI / 180));
            ortho.zoom = 1;
            resize();
        }
        controls.update();
    }

    /**
     * A face painted as its two ribbons crossing.
     *
     * The face is `center + s·u + t·v` over `s,t ∈ [−1,1]`, with `u` along `dirs[0]` and
     * `v` along `dirs[1]`. The ribbon of the first joins the two edges that run along
     * it, which sit at `t = ±1`, so it spans `t` entirely and is narrow in `s`; the
     * other is the same the other way about. Cut both at width `w` and the rhombus falls
     * into nine patches: two per band, one crossing, and four corners of base. The base
     * is always painted, so all nine are always drawn.
     */
    function emitBands(
        f: GoldenFace, w: number, ground: THREE.Color, alpha: number,
        groundAlpha: number,
        axes: AxisSet, emit: (p: V3, c: THREE.Color, a: number) => void,
    ): void {
        const cut = cutsAt(w);
        const c = f.corners;
        const ctr = [0, 1, 2].map((d) => (c[0][d] + c[1][d] + c[2][d] + c[3][d]) / 4);
        const u = [0, 1, 2].map((d) => (c[1][d] - c[0][d]) / 2);
        const v = [0, 1, 2].map((d) => (c[3][d] - c[0][d]) / 2);
        // the ribbons are laid on the base rather than put in place of it
        const lay = (k: THREE.Color): THREE.Color =>
            alpha >= 1 ? k : ground.clone().lerp(k, alpha);
        const cu = lay(bandColor(f.dirs[0], axes));
        const cv = lay(bandColor(f.dirs[1], axes));
        const at = (s: number, t: number): V3 =>
            [0, 1, 2].map((d) => ctr[d] + s * u[d] + t * v[d]) as V3;
        for (let a = 0; a < 3; a++) {
            for (let b = 0; b < 3; b++) {
                const onU = a === 1, onV = b === 1;
                const col = onU && onV ? crossColor(cu, cv) : onU ? cu : onV ? cv : ground;
                const s0 = cut[a], s1 = cut[a + 1], t0 = cut[b], t1 = cut[b + 1];
                if (Math.abs(s1 - s0) < 1e-9 || Math.abs(t1 - t0) < 1e-9) continue;
                const p00 = at(s0, t0), p10 = at(s1, t0), p11 = at(s1, t1), p01 = at(s0, t1);
                // the ribbons keep their own strength; only the base carries the fade
                const pa = onU || onV ? 1 : groundAlpha;
                for (const p of [p00, p10, p11, p00, p11, p01]) emit(p, col, pa);
            }
        }
    }

    /**
     * Beads and sticks for one face, deduplicated — unlike the Cage's, where the cells
     * come apart and each must carry its own. A roof is one surface, so coincident beads
     * at a shared corner are the same bead drawn five times.
     */
    function addSticks(
        f: GoldenFace, beads: V3[], rods: Array<[V3, V3, number]>,
        seen: Set<string>, vkey: (p: V3) => string, o: DrawOptions,
    ): void {
        for (let k = 0; k < 4; k++) {
            const a = f.corners[k], b = f.corners[(k + 1) % 4];
            const ka = vkey(a), kb = vkey(b);
            if (o.balls && !seen.has(ka)) { seen.add(ka); beads.push(a); }
            const ke = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
            if (seen.has(ke)) continue;
            seen.add(ke);
            if (o.balls && o.sticks !== "none")
                rods.push([a, b, f.dirs[o.sticks === "perpendicular" ? (k + 1) % 2 : k % 2]]);
        }
    }

    function draw(faces: GoldenFace[], o: DrawOptions): void {
        clear();
        verts = 0;
        triFace = [];
        const bands = o.bands;
        const showFaces = o.faceOpacity > 0;
        /**
         * What a patch of bare base goes in at. A patch with anything printed on it —
         * a ribbon, or a shell that is actually showing — goes in at 1 instead: those
         * layers are above the base and are not the base's to fade.
         */
        const baseAlpha = Math.min(1, Math.max(0, o.faceOpacity));
        // **Base, then bands, then shell**, each laid on what is already there. The
        // base is white carrying the face's Kowalewski color at `baseSat` — solid white
        // at one end, solid Kowalewski at the other — and it is always painted, so
        // every layer above it has something to print on. Whether the faces are there
        // at all is `faceOpacity`, which is the same row.
        const WHITE = new THREE.Color(0xffffff);
        const baseOf = (f: GoldenFace): THREE.Color => {
            const k = FIVE[pairColorOn(f.dirs[0], f.dirs[1], o.axes)] ?? FIVE[0];
            return WHITE.clone().lerp(k, o.baseSat);
        };
        const shellAlpha = o.shellAlpha;
        const overprint = (c: THREE.Color, shell: THREE.Color | undefined): THREE.Color =>
            !shell || shellAlpha <= 0 ? c : c.clone().lerp(shell, shellAlpha);

        const pos: number[] = [];
        const cols: number[] = [];
        const seg: number[] = [];
        const segCol: number[] = [];
        const beads: V3[] = [];
        const rods: Array<[V3, V3, number]> = [];
        const seen = new Set<string>();
        const vkey = (p: V3) =>
            `${Math.round(p[0] * 1e5)},${Math.round(p[1] * 1e5)},${Math.round(p[2] * 1e5)}`;

        // edges of capped faces, counted **within each group**, so one count means a
        // boundary of that group and not merely of the capped region as a whole
        const capEdge = new Map<string, {
            a: V3; b: V3; n: number; all: boolean; col: THREE.Color | null;
        }>();

        // Which face each triangle belongs to, filled by watching the count rather than
        // at every emission: the body has three branches and several early returns, and
        // one push missed would mis-identify a click without ever looking wrong.
        /** every drawn vertex goes through here, so shading is per vertex everywhere */
        const emit = (p: V3, c: THREE.Color, a = 1): void => {
            pos.push(p[0], p[1], p[2]);
            const [r, g, b] = shadeRGB(c, p, o);
            cols.push(r, g, b, a);
            verts++;
        };
        let prev = -1;
        faces.forEach((f, i) => {
            while (triFace.length < verts / 3) triFace.push(prev);
            prev = i;
            const cap = o.capOf ? o.capOf(f, i) : null;
            if (cap?.hidden) return;
            if (cap) {
                const c = f.corners;
                // record the rim whether or not the fill is taken over
                for (let k = 0; k < 4; k++) {
                    const a = c[k], b = c[(k + 1) % 4];
                    const ka = vkey(a), kb = vkey(b);
                    const key = `${cap.group}:${ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`}`;
                    const hit = capEdge.get(key);
                    if (hit) hit.n++;
                    // a rim edge takes the generator it runs along, so it reads
                    // continuous with the ribbons passing it in the field
                    else capEdge.set(key, {
                        a, b, n: 1, all: cap.edges === "all",
                        col: cap.rim ?? (cap.rimByBand ? bandColor(f.dirs[k % 2], o.axes) : null),
                    });
                }
                if (!cap.fill) {
                    // the scheme paints it; only the outline is ours. Beads and sticks
                    // still want it, so fall through rather than return.
                    if (showFaces) {
                        const gnd = baseOf(f);
                        // a shell showing is a layer of its own, so it does not fade
                        // with the base either — it has the gas slider for that
                        const op = cap.shell && shellAlpha > 0 ? 1 : baseAlpha;
                        const put = (p: V3, k: THREE.Color, a = op): void =>
                            emit(p, overprint(k, cap.shell), a);
                        if (bands) emitBands(f, o.ribbon, gnd, o.bandAlpha, op, o.axes, put);
                        else for (const pt of [c[0], c[1], c[2], c[0], c[2], c[3]]) put(pt, gnd);
                    }
                    if (o.balls || o.sticks !== "none") addSticks(f, beads, rods, seen, vkey, o);
                    return;
                }
                if (showFaces) {
                    // `fill` takes the face over outright, so its own color is the shell
                    const flatCol = overprint(baseOf(f), cap.color);
                    if (cap.band !== undefined && f.dirs.includes(cap.band)) {
                        // one band only: the face is cut across the generator the
                        // ribbon runs on, the rest left as ground
                        const which = f.dirs[0] === cap.band ? 0 : 1;
                        const u = [0, 1, 2].map((dd) => (c[1][dd] - c[0][dd]) / 2);
                        const v = [0, 1, 2].map((dd) => (c[3][dd] - c[0][dd]) / 2);
                        const ctr = [0, 1, 2].map((dd) => (c[0][dd] + c[1][dd] + c[2][dd] + c[3][dd]) / 4);
                        const at = (a: number, b: number): V3 =>
                            [0, 1, 2].map((dd) => ctr[dd] + a * u[dd] + b * v[dd]) as V3;
                        const bc = bandColor(cap.band, o.axes);
                        const cut = cutsAt(o.ribbon);
                        for (let a = 0; a < 3; a++) {
                            const onBand = which === 0 ? a === 1 : a === 1;
                            const col2 = onBand ? bc : flatCol;
                            // the band of dirs[0] is narrow in s; of dirs[1], narrow in t
                            const s0 = which === 0 ? cut[a] : -1, s1 = which === 0 ? cut[a + 1] : 1;
                            const t0 = which === 0 ? -1 : cut[a], t1 = which === 0 ? 1 : cut[a + 1];
                            if (Math.abs(s1 - s0) < 1e-9 || Math.abs(t1 - t0) < 1e-9) continue;
                            for (const pt of [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t0), at(s1, t1), at(s0, t1)]) emit(pt, col2, onBand ? 1 : 1);
                        }
                    } else {
                        for (const pt of [c[0], c[1], c[2], c[0], c[2], c[3]]) emit(pt, flatCol, 1);
                    }
                }
                if (o.balls || o.sticks !== "none") addSticks(f, beads, rods, seen, vkey, o);
                return;
            }
            const gnd = baseOf(f);
            if (showFaces) {
                if (bands) emitBands(f, o.ribbon, gnd, o.bandAlpha, baseAlpha, o.axes, emit);
                else {
                    const c = f.corners;
                    for (const p of [c[0], c[1], c[2], c[0], c[2], c[3]]) emit(p, gnd, baseAlpha);
                }
            }
            if (o.sticks !== "none" && !o.balls) {
                for (let k = 0; k < 4; k++) {
                    const a = f.corners[k], b = f.corners[(k + 1) % 4];
                    // An edge runs along `dirs[k % 2]`; the ribbon crossing it is the
                    // other one. Black is neither, for a frame that says nothing.
                    const e = o.sticks === "black" ? null
                        : bandColor(f.dirs[o.sticks === "perpendicular" ? (k + 1) % 2 : k % 2], o.axes);
                    const r = e ? e.r : 0.1, g = e ? e.g : 0.1, bl = e ? e.b : 0.1;
                    seg.push(a[0], a[1], a[2], b[0], b[1], b[2]);
                    segCol.push(r, g, bl, r, g, bl);
                }
            }
            if (o.balls || o.sticks !== "none") addSticks(f, beads, rods, seen, vkey, o);
        });

        while (triFace.length < verts / 3) triFace.push(prev);

        if (pos.length) {
            const g = new THREE.BufferGeometry();
            g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
            // four components, not three: the alpha is per vertex because the base
            // fades and the layers over it do not
            g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 4));
            g.computeVertexNormals();
            const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
                vertexColors: true,
                roughness: 0.72,
                metalness: 0.02,
                flatShading: true,
                side: THREE.DoubleSide,
                // the opacity lives in the vertex alpha, so the material stays at 1
                transparent: baseAlpha < 1,
                opacity: 1,
                depthWrite: baseAlpha >= 1,
                polygonOffset: true,
                polygonOffsetFactor: 1,
                polygonOffsetUnits: 1,
            }));
            scene.add(mesh);
            drawn.push(mesh);
            faceMesh = mesh;
        }

        // The rim: the boundary of the capped region, and nothing inside it.
        const rim: number[] = [];
        const rimCol: number[] = [];
        const plain = new THREE.Color(o.rimColor ?? 0x4a4458);
        for (const { a, b, n, all, col } of capEdge.values()) {
            if (!all && n !== 1) continue;
            rim.push(a[0], a[1], a[2], b[0], b[1], b[2]);
            const c2 = col ?? plain;
            rimCol.push(c2.r, c2.g, c2.b, c2.r, c2.g, c2.b);
        }
        if (rim.length) {
            const rg2 = new LineSegmentsGeometry();
            rg2.setPositions(rim);
            rg2.setColors(rimCol);
            const rm2 = new LineMaterial({
                vertexColors: true, linewidth: 2.6, worldUnits: false, alphaToCoverage: true,
            });
            rm2.resolution.set(host.clientWidth || 1, host.clientHeight || 1);
            edgeMats.push(rm2);
            const rl = new LineSegments2(rg2, rm2);
            rl.renderOrder = 3;
            scene.add(rl);
            drawn.push(rl);
        }

        if (seg.length) {
            const eg = new LineSegmentsGeometry();
            eg.setPositions(seg);
            eg.setColors(segCol);
            const em = new LineMaterial({
                vertexColors: true, linewidth: 1.4, worldUnits: false, alphaToCoverage: true,
            });
            em.resolution.set(host.clientWidth || 1, host.clientHeight || 1);
            edgeMats.push(em);
            const lines = new LineSegments2(eg, em);
            lines.renderOrder = 2;
            scene.add(lines);
            drawn.push(lines);
        }

        if (beads.length) {
            const m4 = new THREE.Matrix4();
            // The Cage's ball-and-stick metal, down to the radius: this module exists
            // so the two pages do not come to disagree, and a bead is as much a part of
            // that as a color is.
            const mat = new THREE.MeshStandardMaterial({
                color: 0xd8dae0, metalness: 0.92, roughness: 0.24,
                envMap: metalSky(), envMapIntensity: 1.0,
            });
            const bg = new THREE.IcosahedronGeometry(0.062, 2);
            const bm = new THREE.InstancedMesh(bg, mat, beads.length);
            const v3 = new THREE.Vector3();
            const q0 = new THREE.Quaternion();
            const one = new THREE.Vector3(1, 1, 1);
            beads.forEach((p, i) => {
                v3.set(p[0], p[1], p[2]);
                bm.setMatrixAt(i, m4.compose(v3, q0, one));
            });
            bm.instanceMatrix.needsUpdate = true;
            scene.add(bm);
            drawn.push(bm);

            // **A black stick is the beads' own metal**, which is the material the
            // Cage gives its rods whenever they are not carrying the five colors — the
            // ball-and-stick it wears under Kowalewski. Sharing the material is the
            // point: a frame asked to say nothing should at least match the beads it
            // runs between, and two materials that merely look alike are two materials
            // that will drift.
            //
            // A *colored* stick cannot have it. A metal's base color tints what it
            // reflects rather than showing as diffuse, so a band at metalness 0.92 goes
            // into the reflection instead of being seen; those keep the near-dielectric
            // white, for the per-instance color to pass through as itself. So the choice
            // of material is the choice of what the stick is being asked to say.
            const blackSticks = o.sticks === "black";
            const rmat = blackSticks ? mat : new THREE.MeshStandardMaterial({
                color: 0xffffff, roughness: 0.42, metalness: 0.12, envMap: metalSky(),
            });
            const rg = new THREE.CylinderGeometry(0.026, 0.026, 1, 10, 1);
            const rm = new THREE.InstancedMesh(rg, rmat, rods.length);
            const up = new THREE.Vector3(0, 1, 0);
            const dir = new THREE.Vector3();
            const quat = new THREE.Quaternion();
            const pos3 = new THREE.Vector3();
            const scl = new THREE.Vector3();
            rods.forEach(([a, b], i) => {
                dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
                const len = dir.length();
                quat.setFromUnitVectors(up, dir.clone().normalize());
                pos3.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
                scl.set(1, len, 1);
                rm.setMatrixAt(i, m4.compose(pos3, quat, scl));
            });
            rm.instanceMatrix.needsUpdate = true;
            // No instance color on the shared metal: it would multiply the bead color
            // and tint the reflection, which is the one thing that material is for.
            if (!blackSticks) {
                rods.forEach(([, , axis], i) => rm.setColorAt(i, bandColor(axis, o.axes)));
                if (rm.instanceColor) rm.instanceColor.needsUpdate = true;
            }
            scene.add(rm);
            drawn.push(rm);
        }
    }

    setLighting(false);

    return {
        scene,
        controls,
        camera: () => cam,
        setLighting,
        setProjection,
        setSpin: (on: boolean) => { controls.autoRotate = on; },
        frame,
        draw,
        clear,
        resize,
        start: () => renderer.setAnimationLoop(() => {
            controls.update();
            renderer.render(scene, cam);
        }),
        triangles: () => verts / 3,
        pick: (ev) => {
            if (!faceMesh) return null;
            const r = renderer.domElement.getBoundingClientRect();
            if (!r.width || !r.height) return null;
            raycaster.setFromCamera(
                new THREE.Vector2(
                    ((ev.clientX - r.left) / r.width) * 2 - 1,
                    -((ev.clientY - r.top) / r.height) * 2 + 1,
                ),
                cam,
            );
            const hit = raycaster.intersectObject(faceMesh, false)[0];
            // `faceIndex` is typed as possibly null as well as possibly absent
            if (!hit || hit.faceIndex === undefined || hit.faceIndex === null) return null;
            const n = triFace[hit.faceIndex];
            return n === undefined || n < 0 ? null : n;
        },
    };
}
