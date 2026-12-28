// Serves dist/ the way render.yaml describes: headers, /api rewrite, SPA fallback.
import { readFile } from 'node:fs/promises';
import { createServer, request as forward } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { parse } from 'yaml';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.webmanifest': 'application/manifest+json',
};

const matches = (pattern, path) =>
  pattern.endsWith('/*') ? path.startsWith(pattern.slice(0, -1)) : path === pattern;

export async function serve({ port, apiPort, faults = {} }) {
  const [site] = parse(await readFile('render.yaml', 'utf8')).services;
  const root = resolve('dist');

  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://local').pathname;
    if (path.startsWith('/api/')) {
      const upstream = forward(
        { port: apiPort, path: req.url, method: req.method, headers: req.headers },
        (answer) => {
          // The backend has already acted; only its answer is held back.
          const delay = path === '/api/auth/refresh' ? (faults.refreshDelayMs ?? 0) : 0;
          setTimeout(() => {
            res.writeHead(answer.statusCode, answer.headers);
            answer.pipe(res);
          }, delay);
        },
      );
      upstream.on('error', () => res.writeHead(502).end());
      req.pipe(upstream);
      return;
    }
    void sendFile(path, res);
  });

  async function sendFile(path, res) {
    let file = resolve(join(root, path));
    let body = file.startsWith(root + sep) ? await readFile(file).catch(() => null) : null;
    if (!body) {
      file = join(root, 'index.html');
      body = await readFile(file);
    }
    for (const header of site.headers) {
      if (matches(header.path, path)) res.setHeader(header.name, header.value);
    }
    res.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream');
    res.end(body);
  }

  await new Promise((done) => server.listen(port, done));
  return server;
}
