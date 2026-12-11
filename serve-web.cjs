'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { pipeline } = require('node:stream');

const webRoot = path.resolve(__dirname, 'web');
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function sendText(res, status, message) {
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(message);
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end('Method not allowed');
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    return sendText(res, 400, 'Bad request');
  }

  const relativePath = pathname.replace(/^\/+/, '');
  let filePath = path.resolve(webRoot, relativePath || 'index.html');
  const fromRoot = path.relative(webRoot, filePath);
  if (fromRoot === '..' || fromRoot.startsWith(`..${path.sep}`) || path.isAbsolute(fromRoot)) {
    return sendText(res, 403, 'Forbidden');
  }

  try {
    if (!fs.existsSync(webRoot)) {
      return sendText(res, 503, 'The web/ PWA files are not present yet. Add web/index.html and retry.');
    }
    const realWebRoot = fs.realpathSync(webRoot);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    filePath = fs.realpathSync(filePath);
    const realRelativePath = path.relative(realWebRoot, filePath);
    if (realRelativePath === '..' || realRelativePath.startsWith(`..${path.sep}`) || path.isAbsolute(realRelativePath)) {
      return sendText(res, 403, 'Forbidden');
    }
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return sendText(res, 404, 'Not found');

    res.writeHead(200, {
      'Content-Type': mimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Content-Length': stat.size,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-cache',
    });
    if (req.method === 'HEAD') return res.end();
    pipeline(fs.createReadStream(filePath), res, (error) => {
      if (error && !res.headersSent) sendText(res, 500, 'Server error');
    });
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return sendText(res, 404, 'Not found');
    console.error('Static file request failed:', error);
    return sendText(res, 500, 'Server error');
  }
});

const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid PORT: ${process.env.PORT}`);
}
server.listen(port, '0.0.0.0', () => {
  console.log(`Serving ${webRoot} on http://0.0.0.0:${port}`);
});
