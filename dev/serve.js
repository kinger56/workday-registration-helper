// Development only: serves the repo for dev/demo.html and lets a real Workday tab in a
// browser that can't load the unpacked extension (e.g. an embedded test browser) pull
// the whole extension in one request:
//
//   eval(await (await fetch('http://localhost:8766/dev/bundle.js')).text())
//
// The bundle is the manifest's content scripts with a chrome.storage shim that keeps
// data in that page's localStorage under "srhDev:". Binds to 127.0.0.1 only.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.argv[2]) || 8766;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.md': 'text/plain' };

const SHIM = `(function(){if(window.chrome&&window.chrome.storage&&window.chrome.storage.local&&window.chrome.storage.local.__srhDev)return;
  const P='srhDev:';window.chrome=window.chrome||{};window.chrome.runtime={id:'demo'};
  window.chrome.storage={local:{__srhDev:true,
    async get(k){const v=localStorage.getItem(P+k);return v?{[k]:JSON.parse(v)}:{};},
    async set(o){for(const[k,v]of Object.entries(o))localStorage.setItem(P+k,JSON.stringify(v));},
    async remove(k){for(const x of [].concat(k))localStorage.removeItem(P+x);}}};})();`;

function bundle() {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  const files = manifest.content_scripts[0].js;
  return [SHIM, ...files.map((f) => `// ---- ${f}\n` + fs.readFileSync(path.join(ROOT, f), 'utf8'))].join('\n;\n')
    + `\n;console.log('[srh dev] loaded ${files.length} files');`;
}

http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Headers': '*' }); return res.end(); }
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  try {
    if (url === '/dev/bundle.js') { res.writeHead(200, { 'Content-Type': TYPES['.js'] }); return res.end(bundle()); }
    let file = path.join(ROOT, url);
    if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    if (fs.statSync(file).isDirectory()) {
      const index = path.join(file, 'index.html');
      if (fs.existsSync(index)) file = index;
      else {
        const names = fs.readdirSync(file).map((n) => `<li><a href="${n}${fs.statSync(path.join(file, n)).isDirectory() ? '/' : ''}">${n}</a></li>`);
        res.writeHead(200, { 'Content-Type': 'text/html' });
        return res.end(`<h1>Directory listing for ${url}</h1><ul>${names.join('')}</ul>`);
      }
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`dev server on http://localhost:${PORT}`));
