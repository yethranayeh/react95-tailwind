import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

if (!fs.existsSync(DIST)) {
  console.error('Error: dist/ not found; run the build first');
  process.exit(1);
}

function toPosix(file) {
  return file.split(path.sep).join('/');
}

function listDeclarations(dir) {
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...listDeclarations(absolute));
    } else if (entry.name.endsWith('.d.ts')) {
      found.push(absolute);
    }
  }
  return found;
}

function stripDeclarationExtension(specifier) {
  return specifier.replace(/\.(?:js|mjs|cjs)$/, '');
}

// Map an extensionless relative specifier to the declaration target path
// relative to the importing file, ending in `.js`/`.cjs` as requested.
function resolveTarget(fromFile, specifier, outputExtension) {
  const bare = stripDeclarationExtension(specifier);
  const base = path.resolve(path.dirname(fromFile), bare);
  if (fs.existsSync(`${base}.d.ts`)) {
    return `${bare}.${outputExtension}`;
  }
  if (fs.existsSync(path.join(base, 'index.d.ts'))) {
    const trimmed = bare.endsWith('/') ? bare.slice(0, -1) : bare;
    return `${trimmed}/index.${outputExtension}`;
  }
  return null;
}

const IMPORT_PATTERN =
  /((?:from\s*|import\s*\(\s*|import\s+)['"])(\.\.?(?:\/[^'"]*)?)(['"])/g;

function rewrite(source, fromFile, outputExtension) {
  return source.replace(IMPORT_PATTERN, (match, prefix, specifier, quote) => {
    const target = resolveTarget(fromFile, specifier, outputExtension);
    if (!target) {
      console.warn(
        `Warning: could not resolve ${specifier} from ${toPosix(path.relative(ROOT, fromFile))}`
      );
      return match;
    }
    return `${prefix}${target}${quote}`;
  });
}

const declarations = listDeclarations(DIST);
let rewritten = 0;
let ctsWritten = 0;

for (const file of declarations) {
  const original = fs.readFileSync(file, 'utf8');
  const esm = rewrite(original, file, 'js');
  if (esm !== original) {
    fs.writeFileSync(file, esm);
    rewritten += 1;
  }
  if (path.basename(file) === 'global.css.d.ts') continue;
  const cts = rewrite(esm, file, 'cjs');
  const ctsFile = file.replace(/\.d\.ts$/, '.d.cts');
  fs.writeFileSync(ctsFile, cts);
  ctsWritten += 1;
}

console.log(
  `Rewrote ${rewritten} declaration files and wrote ${ctsWritten} .d.cts companions.`
);
