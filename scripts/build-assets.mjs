import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import tailwindcss from '@tailwindcss/vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

async function buildStylesheet({ source, outputName, inlineAssets = false }) {
  await build({
    configFile: false,
    root: ROOT,
    base: './',
    publicDir: false,
    logLevel: 'warn',
    plugins: [tailwindcss()],
    build: {
      outDir: DIST,
      emptyOutDir: false,
      cssCodeSplit: true,
      reportCompressedSize: false,
      assetsInlineLimit: inlineAssets ? Infinity : 0,
      rolldownOptions: {
        input: { [outputName]: path.join(ROOT, source) },
        output: {
          assetFileNames: (assetInfo) => {
            const original = assetInfo.originalFileName ?? assetInfo.name ?? '';
            if (original.endsWith('.css')) return outputName;
            return `fonts/${path.basename(original)}`;
          },
        },
      },
    },
  });
}

function copyFonts() {
  const fontsSource = path.join(ROOT, 'src', 'assets', 'fonts', 'dist');
  const fontsTarget = path.join(DIST, 'fonts');
  fs.mkdirSync(fontsTarget, { recursive: true });
  for (const file of ['ms_sans_serif.woff2', 'ms_sans_serif_bold.woff2']) {
    fs.copyFileSync(path.join(fontsSource, file), path.join(fontsTarget, file));
  }
  // src/fonts.css already references ./fonts/... relative to dist/.
  fs.copyFileSync(path.join(ROOT, 'src', 'fonts.css'), path.join(DIST, 'fonts.css'));
}

function copyThemeStylesheets() {
  const themeCssDir = path.join(ROOT, 'src', 'TailwindTheme', 'theme-css');
  const themeFiles = fs
    .readdirSync(themeCssDir)
    .filter((file) => file.endsWith('.css'))
    .sort();
  if (themeFiles.length === 0) {
    throw new Error('No generated theme stylesheets found; run `npm run themes` first');
  }
  const distThemes = path.join(DIST, 'themes');
  fs.mkdirSync(distThemes, { recursive: true });
  for (const file of themeFiles) {
    fs.copyFileSync(path.join(themeCssDir, file), path.join(distThemes, file));
  }
  console.log(`Wrote ${themeFiles.length} theme stylesheets to dist/themes.`);
}

async function main() {
  await buildStylesheet({
    source: 'src/global.css',
    outputName: 'index.css',
    inlineAssets: true,
  });
  await buildStylesheet({
    source: 'src/styles.css',
    outputName: 'styles.css',
  });
  copyFonts();
  copyThemeStylesheets();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
