// Verify that every JS import in the runtime modules resolves to a file
// deployed to _site/. Catches the class of bug where a module imports a helper
// (e.g. scripts/url-validation.js) that the Pages build never copies into _site/,
// which silently kills the ES module graph in production.
// Run: node scripts/verify-deployed-imports.js [_site_dir]
// Defaults to _site/ relative to the repository root.

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const JS_DIR = path.join(ROOT, 'js');
const SITE_DIR = process.argv[2] || path.join(ROOT, '_site');

const IMPORT_RE = /^\s*import\s+(?:[^'"]*\s+from\s+)?['"]([^'"]+)['"]/gm;

/** Collect every .js file under js/ recursively. */
function listJsFiles(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listJsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(full);
    }
  }
  return files;
}

/** Resolve an import specifier to an absolute path, mirroring ESM resolution. */
function resolveImport(specifier, importerFile) {
  const importerDir = path.dirname(importerFile);
  // Only relative specifiers are used in this codebase. Bare specifiers would
  // be unresolved here and flagged as missing — correct behavior for a static
  // site with no node_modules bundling.
  if (!specifier.startsWith('./') && !specifier.startsWith('../')) {
    return null;
  }
  let target = path.resolve(importerDir, specifier);
  try {
    if (fs.statSync(target).isFile()) return target;
  } catch {
    /* not found */
  }
  // Fallback: try appending .js if the specifier omitted it.
  const withJs = target + '.js';
  try {
    if (fs.statSync(withJs).isFile()) return withJs;
  } catch {
    /* not found */
  }
  return null;
}

function main() {
  const files = listJsFiles(JS_DIR);
  const missing = [];

  for (const file of files) {
    let source;
    try {
      source = fs.readFileSync(file, 'utf8');
    } catch (err) {
      missing.push(`${file}: cannot read (${err.message})`);
      continue;
    }

    for (const match of source.matchAll(IMPORT_RE)) {
      const specifier = match[1];
      const target = resolveImport(specifier, file);
      if (!target) {
        missing.push(`${file}: unresolved import '${specifier}'`);
        continue;
      }
      const deployed = path.join(SITE_DIR, path.relative(ROOT, target));
      try {
        fs.statSync(deployed);
      } catch {
        missing.push(
          `${file}: import '${specifier}' resolves to ${target} but ${deployed} is not deployed to _site/`
        );
      }
    }
  }

  if (missing.length > 0) {
    console.error(
      'Import-integrity check FAILED — the following imports are not deployed to _site/:'
    );
    for (const m of missing) {
      console.error(`  - ${m}`);
    }
    process.exit(1);
  }

  console.log(
    `Import-integrity check PASSED — ${files.length} JS file(s), all imports resolved to deployed files under ${SITE_DIR}.`
  );
}

main();
