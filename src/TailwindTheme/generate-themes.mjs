import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import ts from 'typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const themesDir = path.resolve(__dirname, './themes');
const outputCssFile = path.resolve(__dirname, './tokens.css');
const outputDefaultCssFile = path.resolve(__dirname, './tokens.default.css');
const outputThemeCssDir = path.resolve(__dirname, './theme-css');

const HEADER = '/* Generated file - do not edit manually */\n\n';

// Themes are authored in TypeScript as one module per theme, so compile each
// module in memory and import the JavaScript through a data: URL rather than
// parsing the source as text.
async function loadTheme(name) {
  const sourceFile = path.join(themesDir, `${name}.ts`);
  const source = fs.readFileSync(sourceFile, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2020
    },
    fileName: sourceFile
  });

  const url = `data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`;
  const module = await import(url);

  if (module[name] === undefined) {
    throw new Error(`Theme module ${name}.ts does not export ${name}`);
  }
  return module[name];
}

async function loadThemes() {
  const names = fs
    .readdirSync(themesDir)
    .filter(file => file.endsWith('.ts'))
    .map(file => path.basename(file, '.ts'))
    .sort();
  const themes = {};
  for (const name of names) {
    themes[name] = await loadTheme(name);
  }
  return themes;
}

const toKebabCase = key => key.replace(/[A-Z]/g, m => `-${m.toLowerCase()}`);

function renderBlock(name, theme) {
  const selector =
    name === 'original'
      ? `:root:not([data-theme]), [data-theme="${name}"]`
      : `[data-theme="${name}"]`;

  const declarations = Object.entries(theme)
    .map(([key, value]) => `  --t-${toKebabCase(key)}: ${value};\n`)
    .join('');

  return `${selector} {\n${declarations}}\n`;
}

function renderCss(themes) {
  const names = Object.keys(themes).sort();
  const blocks = names.map(name => renderBlock(name, themes[name]));

  return { css: HEADER + blocks.join('\n'), count: names.length };
}

function renderDefaultCss(themes) {
  if (themes.original === undefined) {
    throw new Error('Missing original theme');
  }
  return HEADER + renderBlock('original', themes.original);
}

function renderThemeCssFiles(themes) {
  const files = new Map();
  for (const name of Object.keys(themes).sort()) {
    files.set(`${name}.css`, HEADER + renderBlock(name, themes[name]));
  }
  return files;
}

function readThemeCssFiles() {
  if (!fs.existsSync(outputThemeCssDir)) {
    return new Map();
  }
  const files = new Map();
  for (const file of fs.readdirSync(outputThemeCssDir).filter(f => f.endsWith('.css'))) {
    files.set(file, fs.readFileSync(path.join(outputThemeCssDir, file), 'utf8'));
  }
  return files;
}

async function main() {
  const check = process.argv.includes('--check');
  const themes = await loadThemes();
  const { css, count } = renderCss(themes);
  const defaultCss = renderDefaultCss(themes);
  const themeCssFiles = renderThemeCssFiles(themes);

  if (check) {
    const stale = [];

    const committed = fs.existsSync(outputCssFile) ? fs.readFileSync(outputCssFile, 'utf8') : '';
    if (committed !== css) stale.push('tokens.css');

    const committedDefault = fs.existsSync(outputDefaultCssFile)
      ? fs.readFileSync(outputDefaultCssFile, 'utf8')
      : '';
    if (committedDefault !== defaultCss) stale.push('tokens.default.css');

    const committedThemeFiles = readThemeCssFiles();
    for (const [file, content] of themeCssFiles) {
      if (committedThemeFiles.get(file) !== content) stale.push(`theme-css/${file}`);
      committedThemeFiles.delete(file);
    }
    for (const file of committedThemeFiles.keys()) stale.push(`theme-css/${file}`);

    if (stale.length > 0) {
      console.error(
        `${stale.slice(0, 5).join(', ')}${stale.length > 5 ? ', ...' : ''} out of date with themes/. Run \`npm run themes\` and commit the result.`
      );
      process.exit(1);
    }

    console.log(`tokens.css is up to date (${count} themes)`);
    console.log(`tokens.default.css and theme-css/ are up to date (${count} themes)`);
    return;
  }

  fs.writeFileSync(outputCssFile, css);
  fs.writeFileSync(outputDefaultCssFile, defaultCss);
  fs.mkdirSync(outputThemeCssDir, { recursive: true });
  for (const [file, content] of themeCssFiles) {
    fs.writeFileSync(path.join(outputThemeCssDir, file), content);
  }
  console.log(`Wrote tokens.css (${count} themes)`);
  console.log(`Wrote tokens.default.css and theme-css/*.css (${count} files)`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
