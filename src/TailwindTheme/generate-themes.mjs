import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import ts from 'typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const sourceFile = path.resolve(__dirname, './themes.ts');
const outputCssFile = path.resolve(__dirname, './tokens.css');

const HEADER = '/* Generated file - do not edit manually */\n\n';

// Themes are authored in TypeScript, so compile in memory and import the
// JavaScript through a data: URL rather than parsing the source as text.
async function loadThemes() {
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

  return module.themes;
}

const toKebabCase = key => key.replace(/[A-Z]/g, m => `-${m.toLowerCase()}`);

function renderCss(themes) {
  const names = Object.keys(themes).sort();
  const blocks = names.map(name => {
    const theme = themes[name];
    const selector =
      name === 'original'
        ? `:root:not([data-theme]), [data-theme="${name}"]`
        : `[data-theme="${name}"]`;

    const declarations = Object.entries(theme)
      .map(([key, value]) => `  --t-${toKebabCase(key)}: ${value};\n`)
      .join('');

    return `${selector} {\n${declarations}}\n`;
  });

  return { css: HEADER + blocks.join('\n'), count: names.length };
}

async function main() {
  const check = process.argv.includes('--check');
  const themes = await loadThemes();
  const { css, count } = renderCss(themes);

  if (check) {
    const committed = fs.existsSync(outputCssFile) ? fs.readFileSync(outputCssFile, 'utf8') : '';

    if (committed !== css) {
      console.error(
        'tokens.css is out of date with themes.ts. Run `npm run themes` and commit the result.'
      );
      process.exit(1);
    }

    console.log(`tokens.css is up to date (${count} themes)`);
    return;
  }

  fs.writeFileSync(outputCssFile, css);
  console.log(`Wrote tokens.css (${count} themes)`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
