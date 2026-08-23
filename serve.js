/**
 * EcoGuard Golden Corridor — Simple Static File Server
 * Node.js built-in http module, no dependencies required.
 * Serves the frontend/ directory on http://localhost:3000
 */
const http = require('http');
const fs   = require('fs');
const path = require('path');

const PORT    = 3000;
const ROOTDIR = path.join(__dirname, 'frontend');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css' : 'text/css; charset=utf-8',
  '.js'  : 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png' : 'image/png',
  '.jpg' : 'image/jpeg',
  '.svg' : 'image/svg+xml',
  '.ico' : 'image/x-icon',
};

const server = http.createServer((req, res) => {
  // Normalize URL
  let urlPath = req.url.split('?')[0];
  if (urlPath === '/' || urlPath === '') urlPath = '/index.html';

  const filePath = path.join(ROOTDIR, urlPath);

  // Security: prevent path traversal outside ROOTDIR
  if (!filePath.startsWith(ROOTDIR)) {
    res.writeHead(403); res.end('Forbidden'); return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      // Try index.html fallback for SPA routing
      fs.readFile(path.join(ROOTDIR, 'index.html'), (err2, data2) => {
        if (err2) { res.writeHead(404); res.end('Not Found'); return; }
        res.writeHead(200, { 'Content-Type': MIME['.html'] });
        res.end(data2);
      });
      return;
    }
    const ext  = path.extname(filePath).toLowerCase();
    const mime = MIME[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': mime,
      'Cache-Control': 'no-cache',
    });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log('');
  console.log('  ╔══════════════════════════════════════════════════╗');
  console.log('  ║  🌿  EcoGuard Golden Corridor                    ║');
  console.log('  ║  Smart Industrial Pollution Monitoring           ║');
  console.log('  ╠══════════════════════════════════════════════════╣');
  console.log(`  ║  Frontend:  http://localhost:${PORT}                  ║`);
  console.log('  ║  Status:    RUNNING ✅                           ║');
  console.log('  ╚══════════════════════════════════════════════════╝');
  console.log('');
  console.log('  Press Ctrl+C to stop the server.');
  console.log('');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`  ❌  Port ${PORT} is already in use. Try a different port.`);
  } else {
    console.error('  ❌  Server error:', err.message);
  }
  process.exit(1);
});
