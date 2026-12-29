// Vendor the pentagrid library — the entry points this project imports, everything
// behind them, their typings, and the stylesheets the reticulum needs.
//
//   node tools/vendor-pentagrid.mjs
//
// Two sources, in order: a **sibling checkout** at `../pentagrid` if there is one, and
// otherwise the **published site**. Local work then uses whatever is on disk, which may
// be ahead of the deploy, while CI — which has no sibling — fetches the same files
// GitHub Pages serves to anyone else. `npm run vendor` already does this shape for
// three.js out of `node_modules`; this is the same move with a second fallback,
// because pentagrid is not an npm package and `vendor/` is gitignored and rebuilt by
// the deploy workflow.
//
// The layout is preserved exactly — `lib/` beside `dist/` — because the entry points
// import `../dist/…` by relative path and nothing rewrites it. Only the entries are
// named here. What is behind them is found by following their imports, so a module the
// library adds later arrives by itself instead of as a blank page.

import { mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";

const ENTRIES = ["lib/grow", "lib/gamma", "lib/reticulum"];
const STYLES = ["lib/css/reticulum.css", "lib/css/panel.css", "lib/css/dials.css"];
const OUT = "vendor/pentagrid";
const SIBLING = "../pentagrid";
const PUBLISHED = "https://jakeoil.github.io/pentagrid";

const local = existsSync(join(SIBLING, "lib/grow.js"));
const read = async (f) => {
    if (local) return readFileSync(join(SIBLING, f), "utf8");
    const r = await fetch(`${PUBLISHED}/${f}`);
    if (!r.ok) throw new Error(`${PUBLISHED}/${f} -> ${r.status}`);
    return r.text();
};

const seen = new Set();
const queue = [...ENTRIES.flatMap((e) => [`${e}.js`, `${e}.d.ts`]), ...STYLES];
let bytes = 0;
while (queue.length) {
    const f = queue.shift();
    if (seen.has(f)) continue;
    seen.add(f);
    const body = await read(f);
    bytes += body.length;
    const dest = join(OUT, f);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, body);
    if (f.endsWith(".css")) continue;
    // Comments go first: the entry points' headers are full of example imports.
    const code = body.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    for (const m of code.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["'](\.[^"']+)\.js["']/g)) {
        const dep = posix.join(posix.dirname(f), m[1]);
        queue.push(f.endsWith(".d.ts") ? `${dep}.d.ts` : `${dep}.js`);
    }
}
console.log(
    `vendored ${seen.size} pentagrid files, ${(bytes / 1024).toFixed(0)} KB, from ` +
    (local ? `${SIBLING} (sibling checkout)` : `${PUBLISHED} (published)`),
);
