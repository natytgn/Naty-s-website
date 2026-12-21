// Astro integration: after a build, list every page that still shows a [TODO]
// placeholder, so nothing unfinished goes live unnoticed.
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (entry.name.endsWith('.html')) yield path;
  }
}

export default function todoReport() {
  return {
    name: 'todo-report',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const hits = [];
        for await (const file of walk(root)) {
          const rel = relative(root, file);
          if (rel.startsWith('admin') || rel.startsWith('styleguide')) continue;
          const html = await readFile(file, 'utf8');
          const count = (html.match(/\[TODO/g) ?? []).length;
          if (count) hits.push([rel, count]);
        }
        if (!hits.length) {
          logger.info('No [TODO] placeholders left.');
          return;
        }
        const total = hits.reduce((n, [, c]) => n + c, 0);
        logger.warn(`${total} [TODO] placeholders on ${hits.length} pages:`);
        for (const [rel, c] of hits) logger.warn(`  ${rel}: ${c}`);
        if (process.env.FAIL_ON_TODO === '1') throw new Error('[TODO] placeholders found');
      },
    },
  };
}
