'use strict';
// Tiny static web server for the demo portal. Run: node server.js
const http = require('http');
const fs = require('fs');
const path = require('path');

const HOST = process.env.HOST || '127.0.0.1'; // set HOST=0.0.0.0 to let a Kali VM reach it
const PORT = Number(process.env.PORT) || 3000;
const ROOT = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store'
};

http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, HEADERS); return res.end('Method not allowed'); }
  let name;
  try { name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch (e) { res.writeHead(400, HEADERS); return res.end('Bad request'); }
  if (name === '/') name = '/index.html';
  const file = path.normalize(path.join(ROOT, name));
  if (!file.startsWith(ROOT + path.sep) || !TYPES[path.extname(file)]) { res.writeHead(404, HEADERS); return res.end('Not found'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, HEADERS); return res.end('Not found'); }
    res.writeHead(200, Object.assign({ 'Content-Type': TYPES[path.extname(file)] }, HEADERS));
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}).listen(PORT, HOST, () => console.log('Student portal running at http://localhost:' + PORT));
