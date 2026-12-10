import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
const root = process.cwd();
function filesIn(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const file = path.join(dir, item.name);
    return item.isDirectory() ? filesIn(file) : [file];
  });
}
const sourceFiles = filesIn(path.join(root, "src"));
const projectFiles = [
  ...sourceFiles,
  ...filesIn(path.join(root, "mocks")),
  ...filesIn(path.join(root, "tests")),
];
assert.equal(
  projectFiles.filter((file) => /\.tsx?$/.test(file)).length,
  0,
  "TypeScript source prohibited",
);
assert.equal(
  fs.existsSync("tsconfig.json"),
  false,
  "TypeScript config prohibited",
);
const graph = new Map();
let imports = 0;
for (const file of sourceFiles.filter((file) => /\.(js|jsx)$/.test(file))) {
  const code = fs.readFileSync(file, "utf8");
  const targets = [];
  for (const match of code.matchAll(
    /(?:import|export)\s+(?:[^;]*?\s+from\s+)?['"]([^'"]+)['"]/g,
  )) {
    const specifier = match[1];
    if (!specifier.startsWith(".")) continue;
    const target = path.resolve(path.dirname(file), specifier);
    assert.ok(fs.existsSync(target), `Missing import ${file} -> ${target}`);
    const rel = path
      .relative(path.join(root, "src"), file)
      .replaceAll("\\", "/");
    const dest = path
      .relative(path.join(root, "src"), target)
      .replaceAll("\\", "/");
    const sourceIsFeatureApi = /^features\/[^/]+\/api\//.test(rel);
    const targetIsFeatureApi = /^features\/[^/]+\/api\//.test(dest);
    assert.ok(
      !dest.startsWith("integrations/") &&
        path.basename(target) !== ".gitkeep",
      "Reserved integration or marker import",
    );
    if (dest.startsWith("shared/api/"))
      assert.ok(
        rel.startsWith("app/") || sourceIsFeatureApi,
        "Only app composition and feature API modules may import shared API",
      );
    if (targetIsFeatureApi)
      assert.ok(
        rel.startsWith("app/") ||
          (sourceIsFeatureApi &&
            rel.split("/")[1] === dest.split("/")[1]),
        "Feature API modules may only be imported by app or their own feature",
      );
    assert.ok(
      !dest.startsWith("../mocks") || rel.startsWith("app/"),
      "Feature/shared UI cannot import mocks",
    );
    if (rel.startsWith("shared/"))
      assert.ok(
        !/^(features|app)\//.test(dest),
        "shared dependency points upward",
      );
    if (rel.startsWith("features/")) {
      assert.ok(!dest.startsWith("app/"), "feature imports app");
      const feature = rel.split("/")[1];
      if (dest.startsWith("features/") && dest.split("/")[1] !== feature)
        assert.ok(dest.endsWith("/index.js"), "Cross-feature deep import");
    }
    targets.push(target);
    imports++;
  }
  graph.set(file, targets);
}
const visiting = new Set(),
  visited = new Set();
function visit(file) {
  if (visited.has(file)) return;
  assert.ok(!visiting.has(file), `Circular import: ${file}`);
  visiting.add(file);
  for (const next of graph.get(file) || []) visit(next);
  visiting.delete(file);
  visited.add(file);
}
for (const file of graph.keys()) visit(file);
const reserved = sourceFiles.filter((f) => path.basename(f) === ".gitkeep");
for (const marker of reserved)
  assert.deepEqual(
    fs.readdirSync(path.dirname(marker)),
    [".gitkeep"],
    "Reserved folder must contain only marker",
  );
const pages = sourceFiles.filter((f) => f.endsWith("Page.jsx"));
assert.equal(pages.length, 60, "60 actual Pages expected");
const catalog = JSON.parse(fs.readFileSync("docs/screen-catalog.json", "utf8"));
assert.equal(catalog.length, 67);
assert.equal(catalog.filter((s) => s.kind !== "Page").length, 7);
const packageData = JSON.parse(fs.readFileSync("package.json", "utf8"));
assert.equal(packageData.name, "komorebi-frontend");
assert.ok(
  !Object.keys({
    ...packageData.dependencies,
    ...packageData.devDependencies,
  }).some((name) => name === "typescript" || name.startsWith("@types/")),
);
console.log(
  JSON.stringify(
    {
      result: "PASS",
      pages: pages.length,
      screenUnits: catalog.length,
      dialogUnits: 7,
      reservedFolders: reserved.length,
      sourceModules: graph.size,
      relativeImports: imports,
      typescriptSource: 0,
      circularImports: 0,
      crossFeatureDeepImports: 0,
      fixtureImportsInUI: 0,
    },
    null,
    2,
  ),
);
