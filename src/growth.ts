// Both roofs on their way from the grid: where every point is at a partial grow and fold.
//
// The law is pentagrid's `tileCorner`. A rhomb's center travels straight from its crossing
// to its place while the rhomb opens round it, and the height is `grow · fold` of the
// finished one. The dual roof's corners are those centers, so one pair of numbers moves
// both, and the two always agree on where a crossing is.
//
// What differs is what a polygon grows from. A rhomb is a dot on its crossing. A dual face
// is a K-region, the cell of the grid whose K-tuple is its vertex: it is never small, and
// the regions fill the plane from the start. So the one roof opens and the other bends.
//
// No three.js, so it can be checked in node.

import type { PentaRoof } from "./pentapatch.js";
import type { DualRoof } from "./dualroof.js";
import type { V3 } from "./solids.js";

export interface Growth {
    /** the center of every rhomb, which is a corner of the dual roof */
    centers: V3[];
    /** the corners of a rhomb, or past the last rhomb of a gem's rim. Neighbors meet only when fully grown. */
    tile(face: number): V3[];
    /** one place for a vertex whose rhombs have not met: the middle of their corners */
    vertex(vid: number): V3;
}

export function growth(d: PentaRoof, D: DualRoof, grow: number, fold: number): Growth {
    const centers = D.centers.map((c, i): V3 => [
        (1 - grow) * d.from[i][0] + grow * c[0],
        (1 - grow) * d.from[i][1] + grow * c[1],
        grow * fold * c[2],
    ]);
    const tile = (i: number): V3[] => (d.faces[i]?.vids ?? d.gems[i - d.faces.length].rim).map((v): V3 => {
        const p = d.point(v), c = D.centers[i], at = centers[i];
        return [at[0] + grow * (p[0] - c[0]), at[1] + grow * (p[1] - c[1]), grow * fold * p[2]];
    });
    let mean: Map<number, [number, number, number]> | null = null;
    const vertex = (vid: number): V3 => {
        if (!mean) {
            mean = new Map();
            d.faces.forEach((f, i) => tile(i).forEach((p, k) => {
                const m = mean!.get(f.vids[k]) ?? [0, 0, 0];
                mean!.set(f.vids[k], [m[0] + p[0], m[1] + p[1], m[2] + 1]);
            }));
        }
        const m = mean.get(vid)!;
        return [m[0] / m[2], m[1] / m[2], grow * fold * d.point(vid)[2]];
    };
    return { centers, tile, vertex };
}

/** A piece of one gridline, on its way through the rhombs. */
export interface Strand { a: V3; b: V3; family: number }

/**
 * The gridlines by the rhombs' route: across each tile between the middles of the two
 * edges it enters and leaves by, then over the gap to the next tile.
 *
 * The dual's stick between two crossings is the straight sum of the same three pieces. So
 * the routes are one line at grow 0, and afterward still touch at every crossing.
 */
export function strands(d: PentaRoof, g: Growth): Strand[] {
    const out: Strand[] = [];
    const open = new Map<string, V3>();
    const all = [...d.faces.map((f) => ({ vids: f.vids as readonly number[], along: [...f.dirs, ...f.dirs] })), ...d.gems.map((x) => ({ vids: x.rim as readonly number[], along: x.along }))];
    all.forEach((f, i) => {
        const t = g.tile(i), m = t.length;
        const mid = t.map((p, k): V3 => {
            const q = t[(k + 1) % m];
            return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
        });
        for (let k = 0; k < m; k++) {
            const family = f.along[k];
            if (k < m / 2) out.push({ a: mid[k], b: mid[k + m / 2], family });
            const u = f.vids[k], v = f.vids[(k + 1) % m], key = u < v ? `${u}|${v}` : `${v}|${u}`;
            const other = open.get(key);
            if (!other) open.set(key, mid[k]);
            else if (Math.hypot(other[0] - mid[k][0], other[1] - mid[k][1]) > 1e-9) out.push({ a: other, b: mid[k], family });
        }
    });
    return out;
}
