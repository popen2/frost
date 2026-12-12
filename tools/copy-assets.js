// Copies the non-TypeScript files the app loads at runtime from `src/` into
// `dist/`, keeping their paths relative to `src/`. Run by `npm run build`
// after `tsc`.
//
// A file missing from `dist/` fails only at runtime - a blank dashboard, a
// tray with no icon - so every asset the main process reads off disk needs a
// rule here. A rule that matches nothing fails the build instead.
//
// Replaces `copyfiles`, which was unmaintained and pulled in a vulnerable
// `glob` for what is two directory listings.

import { copyFile, mkdir, readdir } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "src");
const dist = join(root, "dist");

/** A directory under `src/`, and a pattern for the file names to copy. */
const RULES = [
    { dir: "icons", name: /^TrayIcon.*\.png$/, recursive: true },
    { dir: ".", name: /^dashboard\.html$/, recursive: false },
];

let copied = 0;
for (const { dir, name, recursive } of RULES) {
    const entries = await readdir(join(src, dir), { recursive, withFileTypes: true });
    const files = entries
        .filter((entry) => entry.isFile() && name.test(entry.name))
        .map((entry) => join(entry.parentPath, entry.name));
    if (files.length === 0) {
        throw new Error(`copy-assets: nothing in src/${dir} matches ${name}`);
    }
    for (const file of files) {
        const target = join(dist, relative(src, file));
        await mkdir(dirname(target), { recursive: true });
        await copyFile(file, target);
        copied++;
    }
}
console.log(`copy-assets: copied ${copied} files to dist/`);
