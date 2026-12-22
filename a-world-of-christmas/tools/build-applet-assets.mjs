import { readdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
};
const assets = Object.create(null);

async function collect(directory = '') {
  const entries = await readdir(join(dist, directory), { withFileTypes: true });
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory()) {
      await collect(path);
    } else if (entry.isFile()) {
      const type = types[extname(path)];
      if (!type) throw new Error(`Unknown asset type: ${path}`);
      const bytes = await readFile(join(dist, path));
      assets[path] = { type, size: bytes.length, data: bytes.toString('base64') };
    }
  }
}

await collect();
await writeFile(new URL('../worker/assets.generated.js', import.meta.url),
  `// Generated from dist/ by npm run build:applet.\nexport const assets = ${JSON.stringify(assets)};\n`);
