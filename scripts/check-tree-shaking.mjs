import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const SCRIPT_FILE = fileURLToPath(import.meta.url);
const SCRIPT_DIR = path.dirname(SCRIPT_FILE);
const ROOT = path.resolve(SCRIPT_DIR, '..');
const DIST_ENTRY = path.join(ROOT, 'dist/index.mjs');
const BUTTON_MODULE = 'dist/Button/Button.mjs';
const EXTERNALS = [
  'react',
  'react-dom',
  'react/jsx-runtime',
  'react/jsx-dev-runtime',
  'react-dom/client'
];

const FORBIDDEN = [
  { label: 'DatePicker', pattern: /(^|\/)dist\/DatePicker(\/|$)/ },
  { label: 'TreeView', pattern: /(^|\/)dist\/TreeView(\/|$)/ },
  { label: 'MessageBox', pattern: /(^|\/)dist\/MessageBox(\/|$)/ },
  { label: '@ui-sdk/core', pattern: /(^|\/)node_modules\/@ui-sdk\/core(\/|$)/ }
];

const KEY_MODULES = [
  { label: 'Button', test: (id) => id === BUTTON_MODULE },
  { label: 'common utils', test: (id) => id.startsWith('dist/common/') },
  { label: 'clsx', test: (id) => /(^|\/)node_modules\/clsx\//.test(id) },
  {
    label: 'tailwind-merge',
    test: (id) => /(^|\/)node_modules\/tailwind-merge\//.test(id)
  },
  {
    label: 'class-variance-authority',
    test: (id) => /(^|\/)node_modules\/class-variance-authority\//.test(id)
  }
];

export function normalizeModuleId(id) {
  let value = String(id);
  if (value.startsWith('file://')) {
    try {
      value = fileURLToPath(value);
    } catch {
      // Keep the original id if it is not a valid file URL.
    }
  }

  let normalized = value.replace(/\\/g, '/');
  const root = ROOT.replace(/\\/g, '/').replace(/\/+$/, '');
  if (normalized === root) {
    return '';
  }
  if (normalized.startsWith(`${root}/`)) {
    normalized = normalized.slice(root.length + 1);
  }
  while (normalized.startsWith('./')) {
    normalized = normalized.slice(2);
  }
  return normalized;
}

export function findForbiddenModules(ids) {
  const matches = [];
  for (const id of ids) {
    const normalized = normalizeModuleId(id);
    for (const rule of FORBIDDEN) {
      if (rule.pattern.test(normalized)) {
        matches.push({ id, normalized, label: rule.label });
      }
    }
  }
  return matches;
}

async function main() {
  if (!fs.existsSync(DIST_ENTRY) || !fs.statSync(DIST_ENTRY).isFile()) {
    console.error(
      `Error: ${path.relative(ROOT, DIST_ENTRY)} is missing. Run "npm run build" first.`
    );
    process.exitCode = 1;
    return;
  }

  let result;
  try {
    result = await build({
      stdin: {
        contents:
          'import { Button } from "./dist/index.mjs";\nglobalThis.__react95Button = Button;\n',
        resolveDir: ROOT,
        loader: 'js'
      },
      absWorkingDir: ROOT,
      bundle: true,
      format: 'esm',
      minify: true,
      platform: 'browser',
      external: EXTERNALS,
      write: false,
      metafile: true,
      logLevel: 'silent'
    });
  } catch (error) {
    console.error(
      `Error: could not bundle the Button-only entry: ${error?.message ?? error}`
    );
    process.exitCode = 1;
    return;
  }

  const output = result.outputFiles?.[0];
  const outputKeys = Object.keys(result.metafile?.outputs ?? {});
  if (!output || outputKeys.length === 0) {
    console.error('Error: esbuild produced no bundle output or metafile.');
    process.exitCode = 1;
    return;
  }

  const used = new Map();
  for (const key of outputKeys) {
    const inputs = result.metafile.outputs[key]?.inputs ?? {};
    for (const [id, info] of Object.entries(inputs)) {
      if ((info.bytesInOutput ?? 0) > 0 && !used.has(id)) {
        used.set(id, info.bytesInOutput);
      }
    }
  }

  const usedIds = [...used.keys()];
  const forbidden = findForbiddenModules(usedIds);
  if (forbidden.length > 0) {
    console.error('FAIL Button-only bundle uses forbidden modules:');
    for (const match of forbidden) {
      console.error(
        `  - ${match.label}: ${match.normalized} (raw: ${match.id})`
      );
    }
    process.exitCode = 1;
    return;
  }

  const normalizedIds = usedIds.map(normalizeModuleId);
  if (!normalizedIds.includes(BUTTON_MODULE)) {
    console.error(
      `FAIL Button-only bundle does not include ${BUTTON_MODULE} with bytesInOutput > 0.`
    );
    process.exitCode = 1;
    return;
  }

  const keyModules = KEY_MODULES.map(
    ({ label, test }) =>
      `${label}=${normalizedIds.some((id) => test(id)) ? 'yes' : 'no'}`
  ).join(', ');
  const rawSize = output.contents.length;
  const gzipSize = gzipSync(output.contents).length;

  console.log(
    `PASS Button-only bundle excludes DatePicker, TreeView, MessageBox and @ui-sdk/core: ${usedIds.length} resolved modules, ${rawSize} B raw / ${gzipSize} B gzip; key modules: ${keyModules}`
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === SCRIPT_FILE) {
  main().catch((error) => {
    console.error(`Error: ${error?.stack ?? error}`);
    process.exitCode = 1;
  });
}
