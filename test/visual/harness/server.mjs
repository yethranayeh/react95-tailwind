// Static server for the harness: one origin, two documents (reference and fork), so
// both iframes are same-origin and each keeps its own :root and style scope.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { findForkStylesheet, outRoot } from './build.mjs';

const HOST = '127.0.0.1';
const PORT = 5188;

const CONTENT_TYPES = {
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

const DOCUMENT_STYLE =
  'html,body{margin:0;padding:0}*,*::before,*::after{transition:none!important;animation:none!important}';

function harnessPage() {
  return `<!doctype html>
<html>
<head><meta charset="utf-8"><style>html,body{margin:0}</style></head>
<body><iframe name="reference" src="/reference/" width="800" height="600" style="width:800px;height:600px;border:0"></iframe><iframe name="fork" src="/fork/" width="800" height="600" style="width:800px;height:600px;border:0"></iframe></body>
</html>
`;
}

function sideDocument(side, forkCss) {
  const stylesheet = side === 'fork' ? `<link rel="stylesheet" href="/${forkCss}">` : '';
  return `<!doctype html>
<html>
<head><meta charset="utf-8"><style>${DOCUMENT_STYLE}</style>${stylesheet}</head>
<body><div id="root"></div><script type="module" src="/${side}/main.js"></script></body>
</html>
`;
}

function send(response, status, body, contentType) {
  response.writeHead(status, {
    'Content-Type': contentType,
    'Cache-Control': 'no-store',
  });
  response.end(body);
}

async function serveFile(response, root, pathname) {
  const filePath = path.resolve(root, `.${pathname}`);
  if (filePath !== root && !filePath.startsWith(`${root}${path.sep}`)) {
    send(response, 403, 'forbidden', 'text/plain; charset=utf-8');
    return;
  }
  let body;
  try {
    body = await readFile(filePath);
  } catch {
    send(response, 404, `not found: ${pathname}`, 'text/plain; charset=utf-8');
    return;
  }
  const contentType = CONTENT_TYPES[path.extname(filePath)] ?? 'application/octet-stream';
  send(response, 200, body, contentType);
}

export async function startServer({ host = HOST, port = PORT, root = outRoot, forkCss = undefined } = {}) {
  const stylesheet = forkCss ?? findForkStylesheet(root);

  const server = createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url ?? '/', `http://${host}:${port}`).pathname);

    if (pathname === '/' || pathname === '/index.html') {
      send(response, 200, harnessPage(), 'text/html; charset=utf-8');
      return;
    }
    if (pathname === '/reference/' || pathname === '/fork/') {
      const side = pathname.replaceAll('/', '');
      send(response, 200, sideDocument(side, stylesheet), 'text/html; charset=utf-8');
      return;
    }
    serveFile(response, root, pathname).catch((error) => {
      send(response, 500, String(error), 'text/plain; charset=utf-8');
    });
  });

  await new Promise((resolve, reject) => {
    server.once('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        reject(new Error(`visual harness server cannot listen on ${host}:${port}: the port is already in use`));
        return;
      }
      reject(new Error(`visual harness server cannot listen on ${host}:${port}: ${error.message}`));
    });
    server.listen(port, host, resolve);
  });

  return {
    url: `http://${host}:${port}/`,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}
