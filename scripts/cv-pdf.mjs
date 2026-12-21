// Make site/cv.pdf from the CV page's print style (A4, cream paper).
// Run after editing the CV:  npm run cv:pdf
// Needs Playwright once:     npm install --no-save playwright && npx playwright install chromium
// (Or open cv.html in Chrome/Edge → Print → Save as PDF, A4, "Background graphics" on.)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  console.error('Playwright is not installed. Run: npm install --no-save playwright && npx playwright install chromium');
  process.exit(1);
}

const root = new URL('../site/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.md': 'text/markdown' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  try {
    const body = await readFile(join(root, path || 'index.html'));
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(0);

const port = server.address().port;
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`http://localhost:${port}/cv.html`, { waitUntil: 'networkidle' });
await page.waitForSelector('#cv .cv-head');
await page.pdf({ path: join(root, 'cv.pdf'), preferCSSPageSize: true, printBackground: true });
await browser.close();
server.close();
console.log('Saved site/cv.pdf');
