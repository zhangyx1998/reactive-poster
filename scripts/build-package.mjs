import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const rootDir = path.resolve(import.meta.dirname, "..");
const pkgPath = path.join(rootDir, "package.json");
const distDir = path.join(rootDir, "dist");
const distPkgPath = path.join(distDir, "package.json");

const pkg = JSON.parse(await readFile(pkgPath, "utf-8"));

const distPkg = {
  name: pkg.name,
  version: pkg.version,
  description: pkg.description,
  type: pkg.type ?? "module",
  main: "./reactive-poster.cjs",
  module: "./reactive-poster.mjs",
  types: "./index.d.ts",
  exports: {
    ".": {
      types: "./index.d.ts",
      import: "./reactive-poster.mjs",
      require: "./reactive-poster.cjs",
    },
  },
  peerDependencies: pkg.peerDependencies,
};

if (pkg.repository) distPkg.repository = pkg.repository;
if (pkg.license) distPkg.license = pkg.license;
if (pkg.author) distPkg.author = pkg.author;
if (pkg.keywords) distPkg.keywords = pkg.keywords;
if (pkg.bugs) distPkg.bugs = pkg.bugs;
if (pkg.homepage) distPkg.homepage = pkg.homepage;

await mkdir(distDir, { recursive: true });
await writeFile(distPkgPath, `${JSON.stringify(distPkg, null, 2)}\n`, "utf-8");
