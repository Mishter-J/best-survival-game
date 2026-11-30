// Tiny static server for playing Emberfall Vale locally: node serve.ts
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameRoot = join(fileURLToPath(new URL('.', import.meta.url)), 'game');
const mimeTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

const server = createServer(async (request, response) => {
  const rawPath = decodeURIComponent((request.url || '/').split('?')[0]);
  const relative = normalize(rawPath === '/' ? 'index.html' : rawPath.replace(/^\/+/, ''));
  if (relative.startsWith('..')) {
    response.writeHead(403).end('forbidden');
    return;
  }
  try {
    const bytes = await readFile(join(gameRoot, relative));
    response.writeHead(200, { 'content-type': mimeTypes[extname(relative)] || 'application/octet-stream' });
    response.end(bytes);
  } catch {
    response.writeHead(404).end('not found');
  }
});

server.listen(8080, () => {
  console.log('Emberfall Vale at http://localhost:8080');
});
