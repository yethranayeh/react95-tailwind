import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, '..');
const MANIFEST_LABEL = 'scripts/api-surface.json';
const MANIFEST_FILE = path.join(ROOT, MANIFEST_LABEL);
const DIST = path.join(ROOT, 'dist');
const DIST_FILES = ['dist/index.mjs', 'dist/index.cjs', 'dist/index.d.ts'];
const IGNORED_EXPORTS = new Set(['default', '__esModule', 'module.exports']);
const REFERENCE_VALUE_COUNT = 58;
const REFERENCE_TYPE_COUNT = 52;

const require = createRequire(import.meta.url);

let failed = false;

function fail(message) {
  failed = true;
  console.error(`Error: ${message}`);
}

function isFile(relativePath) {
  try {
    return fs.statSync(path.resolve(ROOT, relativePath)).isFile();
  } catch {
    return false;
  }
}

function isStringList(value) {
  return Array.isArray(value) && value.every((name) => typeof name === 'string');
}

function toStringList(value) {
  return isStringList(value) ? value : [];
}

function checkSorted(list, label, errors) {
  const sorted = [...list].sort();
  for (let index = 0; index < list.length; index += 1) {
    if (list[index] !== sorted[index]) {
      errors.push(`Manifest ${label} must be sorted alphabetically`);
      return;
    }
  }
}

function checkUnique(list, label, errors) {
  const seen = new Set();
  for (const name of list) {
    if (seen.has(name)) {
      errors.push(`Manifest ${label} lists ${name} twice`);
    }
    seen.add(name);
  }
}

function validateManifest(manifest) {
  const errors = [];
  const reference = manifest.reference ?? {};
  const supported = manifest.supported ?? {};
  const additions = manifest.additions ?? {};
  const compatibility = Array.isArray(manifest.compatibility)
    ? manifest.compatibility
    : [];
  const replacements = Array.isArray(manifest.replacements)
    ? manifest.replacements
    : [];
  const pending = manifest.pending ?? {};

  const lists = [
    ['reference.values', reference.values],
    ['reference.types', reference.types],
    ['supported.values', supported.values],
    ['supported.types', supported.types],
    ['additions.values', additions.values],
    ['additions.types', additions.types]
  ];

  let shaped = true;
  for (const [label, list] of lists) {
    if (!isStringList(list)) {
      errors.push(`Manifest ${label} must be an array of strings`);
      shaped = false;
    }
  }

  for (const [owner, entry] of Object.entries(pending)) {
    if (
      entry === null ||
      typeof entry !== 'object' ||
      !isStringList(entry.values) ||
      !isStringList(entry.types)
    ) {
      errors.push(
        `Manifest pending.${owner} must have "values" and "types" arrays of strings`
      );
      shaped = false;
    }
  }

  if (!Array.isArray(manifest.compatibility)) {
    errors.push('Manifest compatibility must be an array');
    shaped = false;
  }
  if (!Array.isArray(manifest.replacements)) {
    errors.push('Manifest replacements must be an array');
    shaped = false;
  }

  if (!shaped) {
    return errors;
  }

  for (const [label, list] of lists) {
    checkSorted(list, label, errors);
    checkUnique(list, label, errors);
  }

  if (reference.values.length !== REFERENCE_VALUE_COUNT) {
    errors.push(
      `Manifest reference.values must list ${REFERENCE_VALUE_COUNT} names, found ${reference.values.length}`
    );
  }
  if (reference.types.length !== REFERENCE_TYPE_COUNT) {
    errors.push(
      `Manifest reference.types must list ${REFERENCE_TYPE_COUNT} names, found ${reference.types.length}`
    );
  }

  for (const [owner, entry] of Object.entries(pending)) {
    checkSorted(entry.values, `pending.${owner}.values`, errors);
    checkSorted(entry.types, `pending.${owner}.types`, errors);
    checkUnique(entry.values, `pending.${owner}.values`, errors);
    checkUnique(entry.types, `pending.${owner}.types`, errors);
  }

  const pendingValues = Object.values(pending).flatMap((entry) =>
    toStringList(entry.values)
  );
  const pendingTypes = Object.values(pending).flatMap((entry) =>
    toStringList(entry.types)
  );

  checkUnique(pendingValues, 'pending values', errors);
  checkUnique(pendingTypes, 'pending types', errors);

  const replacementValues = [];
  const replacementTypes = [];
  for (const entry of replacements) {
    if (
      entry === null ||
      typeof entry !== 'object' ||
      typeof entry.name !== 'string' ||
      (entry.kind !== 'value' && entry.kind !== 'type')
    ) {
      errors.push(
        'Manifest replacements entries must have a "name" string and a "kind" of "value" or "type"'
      );
      continue;
    }
    if (
      typeof entry.state !== 'string' ||
      typeof entry.owner !== 'string' ||
      typeof entry.replacement !== 'string'
    ) {
      errors.push(
        `Manifest replacement ${entry.name} must have "state", "owner" and "replacement" strings`
      );
    }
    if (entry.kind === 'value') {
      replacementValues.push(entry.name);
    } else {
      replacementTypes.push(entry.name);
    }
  }

  checkSorted(
    replacements.map((entry) => entry.name).filter((name) => typeof name === 'string'),
    'replacements names',
    errors
  );
  checkUnique(replacementValues, 'replacements values', errors);
  checkUnique(replacementTypes, 'replacements types', errors);

  const categories = [
    ['supported', supported.values, supported.types],
    ['replacements', replacementValues, replacementTypes],
    ['pending', pendingValues, pendingTypes]
  ];

  const seen = new Map();
  for (const [label, values, types] of categories) {
    for (const [kind, list] of [
      ['value', values],
      ['type', types]
    ]) {
      for (const name of list) {
        const previous = seen.get(name);
        if (previous !== undefined && previous !== label) {
          errors.push(
            `Manifest ${kind} ${name} is in both ${previous} and ${label}`
          );
        }
        seen.set(name, label);
      }
    }
  }

  const categoryCount = (name, kind) =>
    categories.filter(([, values, types]) =>
      (kind === 'value' ? values : types).includes(name)
    ).length;

  for (const name of reference.values) {
    const count = categoryCount(name, 'value');
    if (count !== 1) {
      errors.push(
        `Manifest reference value ${name} is classified ${count} times across supported/replacements/pending`
      );
    }
  }
  for (const name of reference.types) {
    const count = categoryCount(name, 'type');
    if (count !== 1) {
      errors.push(
        `Manifest reference type ${name} is classified ${count} times across supported/replacements/pending`
      );
    }
  }

  const additionValues = new Set(additions.values);
  const additionTypes = new Set(additions.types);
  for (const name of additionValues) {
    if (!supported.values.includes(name)) {
      errors.push(`Manifest additions value ${name} is not a supported value`);
    }
  }
  for (const name of additionTypes) {
    if (!supported.types.includes(name)) {
      errors.push(`Manifest additions type ${name} is not a supported type`);
    }
  }

  const referenceValueSet = new Set(reference.values);
  const referenceTypeSet = new Set(reference.types);
  for (const name of supported.values) {
    if (!referenceValueSet.has(name) && !additionValues.has(name)) {
      errors.push(
        `Manifest supported value ${name} is not a reference name; list it in additions.values`
      );
    }
  }
  for (const name of supported.types) {
    if (!referenceTypeSet.has(name) && !additionTypes.has(name)) {
      errors.push(
        `Manifest supported type ${name} is not a reference name; list it in additions.types`
      );
    }
  }

  for (const entry of compatibility) {
    if (
      entry === null ||
      typeof entry !== 'object' ||
      typeof entry.name !== 'string' ||
      typeof entry.owner !== 'string' ||
      typeof entry.note !== 'string'
    ) {
      errors.push(
        'Manifest compatibility entries must have "name", "owner" and "note" strings'
      );
    } else if (!supported.values.includes(entry.name)) {
      errors.push(
        `Manifest compatibility name ${entry.name} is not a supported value`
      );
    }
  }

  const replacementSet = new Set([...replacementValues, ...replacementTypes]);
  for (const [kind, list, referenceSet] of [
    ['value', pendingValues, referenceValueSet],
    ['type', pendingTypes, referenceTypeSet]
  ]) {
    for (const name of list) {
      if (supported.values.includes(name) || supported.types.includes(name)) {
        errors.push(
          `Manifest pending ${kind} ${name} is also supported; remove it from pending`
        );
      } else if (replacementSet.has(name)) {
        errors.push(
          `Manifest pending ${kind} ${name} is also a replacement; remove it from pending`
        );
      } else if (!referenceSet.has(name)) {
        errors.push(
          `Manifest pending ${kind} ${name} is not a reference ${kind}`
        );
      }
    }
  }

  return errors;
}

function observeDeclarations(entryPath) {
  const errors = [];
  const values = new Set();
  const types = new Set();

  const program = ts.createProgram([entryPath], {
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    module: ts.ModuleKind.ESNext,
    jsx: ts.JsxEmit.ReactJSX,
    skipLibCheck: true,
    types: [],
    noEmit: true
  });

  const distPrefix = `${DIST}${path.sep}`;
  const diagnostics = ts.getPreEmitDiagnostics(program).filter(
    (diagnostic) =>
      diagnostic.category === ts.DiagnosticCategory.Error &&
      diagnostic.file !== undefined &&
      path.resolve(diagnostic.file.fileName).startsWith(distPrefix)
  );

  for (const diagnostic of diagnostics) {
    const message = ts.flattenDiagnosticMessageText(
      diagnostic.messageText,
      ' '
    );
    errors.push(
      `${path.relative(ROOT, diagnostic.file.fileName)}: ${message}`
    );
  }

  if (errors.length > 0) {
    return { values, types, errors };
  }

  const checker = program.getTypeChecker();
  const source = program.getSourceFile(entryPath);
  if (source === undefined) {
    return {
      values,
      types,
      errors: [`cannot read ${path.relative(ROOT, entryPath)}`]
    };
  }

  const moduleSymbol = checker.getSymbolAtLocation(source);
  if (moduleSymbol === undefined) {
    return {
      values,
      types,
      errors: [
        `cannot read the exports of ${path.relative(ROOT, entryPath)}`
      ]
    };
  }

  for (const exported of checker.getExportsOfModule(moduleSymbol)) {
    const name = exported.getName();
    const symbol =
      (exported.flags & ts.SymbolFlags.Alias) !== 0
        ? checker.getAliasedSymbol(exported)
        : exported;
    const isValue = (symbol.flags & ts.SymbolFlags.Value) !== 0;
    const isType = (symbol.flags & ts.SymbolFlags.Type) !== 0;

    if (!isValue && !isType) {
      errors.push(
        `Declaration export ${name} is neither a value nor a type`
      );
    }
    if (isValue) {
      values.add(name);
    }
    if (isType) {
      types.add(name);
    }
  }

  return { values, types, errors };
}

async function observeSurface() {
  const esmModule = await import(
    pathToFileURL(path.join(DIST, 'index.mjs')).href
  );
  const cjsModule = require(path.join(DIST, 'index.cjs'));

  const esm = new Set(
    Object.keys(esmModule).filter((name) => !IGNORED_EXPORTS.has(name))
  );
  const cjs = new Set(
    Object.keys(cjsModule).filter((name) => !IGNORED_EXPORTS.has(name))
  );
  const declarations = observeDeclarations(path.join(DIST, 'index.d.ts'));

  return { esm, cjs, declarations };
}

function evaluateSurface(manifest, observed) {
  const errors = [];
  const notes = [];
  const { esm, cjs, declarations } = observed;

  const supportedValues = new Set(manifest.supported.values);
  const supportedTypes = new Set(manifest.supported.types);
  const replacementNames = new Set(
    manifest.replacements.map((entry) => entry.name)
  );
  const allowed = new Set([
    ...supportedValues,
    ...supportedTypes,
    ...replacementNames
  ]);

  const pendingOwner = new Map();
  for (const [owner, entry] of Object.entries(manifest.pending)) {
    for (const name of [...entry.values, ...entry.types]) {
      pendingOwner.set(name, owner);
    }
  }

  for (const name of manifest.supported.values) {
    if (!esm.has(name)) {
      errors.push(`Supported value ${name} is missing from the ESM export`);
    }
    if (!cjs.has(name)) {
      errors.push(`Supported value ${name} is missing from the CJS export`);
    }
    if (!declarations.values.has(name)) {
      errors.push(
        `Supported value ${name} is missing from the declaration values`
      );
    }
  }

  for (const name of manifest.supported.types) {
    if (!declarations.types.has(name)) {
      errors.push(
        `Supported type ${name} is missing from the declaration types`
      );
    }
  }

  for (const name of esm) {
    if (!cjs.has(name)) {
      errors.push(`Value ${name} is exported by ESM but not by CJS`);
    }
  }
  for (const name of cjs) {
    if (!esm.has(name)) {
      errors.push(`Value ${name} is exported by CJS but not by ESM`);
    }
  }

  const observedNames = new Set([
    ...esm,
    ...cjs,
    ...declarations.values,
    ...declarations.types
  ]);

  for (const name of observedNames) {
    const owner = pendingOwner.get(name);
    if (owner !== undefined) {
      errors.push(
        `Pending name ${name} (${owner}) is already exported; move it to supported`
      );
    }
  }

  for (const entry of manifest.replacements) {
    if (entry.state === 'absent' && observedNames.has(entry.name)) {
      errors.push(
        `Replacement ${entry.name} (${entry.owner}) must stay absent but is exported; update ${MANIFEST_LABEL}`
      );
    }
  }

  for (const name of observedNames) {
    if (!allowed.has(name)) {
      errors.push(
        `Exported name ${name} is not classified as supported or a replacement in ${MANIFEST_LABEL}`
      );
    }
  }

  for (const entry of manifest.compatibility) {
    if (allowed.has(entry.name)) {
      notes.push(`${entry.name} (${entry.owner}): ${entry.note}`);
    }
  }

  return { errors, notes };
}

function printSummary(manifest) {
  const { reference, supported, additions, replacements, pending } = manifest;
  const pendingValues = Object.values(pending).flatMap((entry) => entry.values);
  const pendingTypes = Object.values(pending).flatMap((entry) => entry.types);

  console.log(
    `Reference: ${reference.package}@${reference.version} (published ${reference.publishedAt}, base commit ${reference.baseCommit})`
  );
  console.log(
    `Supported: ${supported.values.length} values, ${supported.types.length} types`
  );
  console.log(
    `Additions: ${additions.values.length + additions.types.length} names (${additions.values.length} values, ${additions.types.length} types)`
  );
  console.log(`Replacements: ${replacements.length} absent`);
  console.log(
    `Pending: ${pendingValues.length + pendingTypes.length} names (${pendingValues.length} values, ${pendingTypes.length} types)`
  );
  console.log('Pending by owner:');
  for (const owner of Object.keys(pending).sort()) {
    const entry = pending[owner];
    console.log(
      `  ${owner} (${entry.values.length} values, ${entry.types.length} types)`
    );
    console.log(`    values: ${entry.values.join(', ')}`);
    console.log(`    types: ${entry.types.join(', ')}`);
  }
}

// (a) Built artifacts
const missing = DIST_FILES.filter((file) => !isFile(file));
if (missing.length > 0) {
  for (const file of missing) {
    fail(`${file} is missing`);
  }
  fail('dist/ is missing; run npm run build first');
  process.exit(1);
}

// (b) Manifest
let manifest = null;
try {
  manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8'));
} catch (error) {
  fail(`cannot read ${MANIFEST_LABEL}: ${error.message}`);
  process.exit(1);
}

const manifestErrors = validateManifest(manifest);
if (manifestErrors.length > 0) {
  for (const message of manifestErrors) {
    fail(message);
  }
  process.exit(1);
}

// (c) Built surface
let observed = null;
try {
  observed = await observeSurface();
} catch (error) {
  fail(`cannot observe the built surface: ${error.message}`);
  process.exit(1);
}

for (const message of observed.declarations.errors) {
  fail(message);
}
if (observed.declarations.errors.length > 0) {
  process.exit(1);
}

// (d) Surface checks
const evaluation = evaluateSurface(manifest, observed);

printSummary(manifest);
for (const note of evaluation.notes) {
  console.log(`NOTE ${note}`);
}

if (evaluation.errors.length > 0) {
  for (const message of evaluation.errors) {
    fail(message);
  }
  process.exit(1);
}

// (e) Self-test: the checks must catch a supported name going missing
const selfTestErrors = evaluateSurface(manifest, {
  ...observed,
  esm: new Set([...observed.esm].filter((name) => name !== 'Button'))
}).errors;
const selfTestCaught = selfTestErrors.some((message) =>
  message.includes('Supported value Button')
);

if (!selfTestCaught) {
  fail('self-test did not report the removed supported value Button');
  process.exit(1);
}

console.log('PASS');
console.log('PASS self-test: removing a supported name fails the check');
