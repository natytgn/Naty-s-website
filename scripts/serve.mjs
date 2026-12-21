// Local preview server: npm run serve, then open http://localhost:8000
// Like "python -m http.server", but it tells the browser to check for changes on
// every load (Cache-Control: no-cache), so after an update you never get an old
// script mixed with new content. Only Node's built-in modules: no npm install.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../site/', import.meta.url));
const port = Number(process.env.PORT) || 8000;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
  '.yml': 'text/yaml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.csv': 'text/csv; charset=utf-8',
};

async function file(path) {
  const s = await stat(path).catch(() => null);
  if (s?.isDirectory()) return file(join(path, 'index.html'));
  return s?.isFile() ? path : null;
}

createServer(async (req, res) => {
  let rel;
  try {
    rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  const target = normalize(join(root, rel));
  const found = target.startsWith(root) || target + sep === root ? await file(target) : null;
  const path = found ?? join(root, '404.html');
  res.writeHead(found ? 200 : 404, { 'Content-Type': TYPES[extname(path).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
  res.end(req.method === 'HEAD' ? undefined : await readFile(path));
}).listen(port, '127.0.0.1', () => console.log(`Serving site/ at http://localhost:${port}  (Ctrl+C to stop)`));
