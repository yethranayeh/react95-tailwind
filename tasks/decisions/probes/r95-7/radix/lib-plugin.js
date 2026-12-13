import { mkdirSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

/** Records every module that ended up in a chunk, with rendered bytes. */
export function moduleMeta(name) {
  return {
    name: 'module-meta',
    generateBundle(_options, bundle) {
      const modules = [];
      for (const [file, chunk] of Object.entries(bundle)) {
        if (chunk.type !== 'chunk') continue;
        const mods = chunk.modules || {};
        for (const [id, m] of Object.entries(mods)) {
          modules.push({ file, id, renderedLength: m.renderedLength ?? null, code: m.code ? m.code.length : null });
        }
        if (Array.isArray(chunk.moduleIds)) {
          for (const id of chunk.moduleIds) {
            if (!modules.some((x) => x.id === id && x.file === file)) {
              modules.push({ file, id, renderedLength: null, code: null });
            }
          }
        }
      }
      mkdirSync(`dist-${name}`, { recursive: true });
      writeFileSync(`dist-${name}/modules-${name}.json`, JSON.stringify(modules, null, 2));
      writeFileSync(
        `dist-${name}/npm-ls.txt`,
        execSync('npm ls --depth=0', { encoding: 'utf8' }),
      );
    },
  };
}
