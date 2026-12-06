// Builds the offline web app in www/ from src/index.html.
// src/index.html is the same single page as the Claude artifact; this script
// swaps CDN assets for local copies and adds the PWA and Android bits.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, cpSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { buildBible } from './build-bible.mjs';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const out = 'www';
mkdirSync(`${out}/fonts`, { recursive: true });

let html = readFileSync('src/index.html', 'utf8');
// Data lives in src/data/: __DATA_name__ is replaced by name.txt as a string, __JSON_name__ by name.json as an object.
const safe = v => JSON.stringify(v).replace(/<\//g, '<\\/');
html = html.replace(/__DATA_(\w+)__/g, (_, n) => safe(readFileSync(`src/data/${n}.txt`, 'utf8').replace(/\s+$/, '')));
html = html.replace(/__JSON_(\w+)__/g, (_, n) => safe(JSON.parse(readFileSync(`src/data/${n}.json`, 'utf8'))));
const swap = (from, to) => {
  if (!html.includes(from)) throw new Error(`build-web: expected text not found: ${from.slice(0, 60)}`);
  html = html.replace(from, to);
};

swap('<link rel="preconnect" href="https://fonts.googleapis.com">\n', '');
swap(
  '<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">',
  [
    '<link rel="stylesheet" href="fonts/fonts.css">',
    '<link rel="manifest" href="manifest.webmanifest">',
    '<meta name="theme-color" content="#1f4e9c">',
    '<link rel="icon" type="image/png" href="icons/icon-192.png">',
    '<link rel="apple-touch-icon" href="icons/icon-192.png">',
  ].join('\n'),
);
swap('<script src="https://cdnjs.cloudflare.com/ajax/libs/d3/7.9.0/d3.min.js"></script>', '<script src="d3.min.js"></script>');
swap('/*__READER__*/', readFileSync('src/reader.js', 'utf8'));
swap(
  '</body>',
  `<script>
/* App shell: offline cache on the web, external links in the system browser on Android */
(function(){
  var isApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  if (isApp) {
    document.addEventListener('click', function(e){
      var a = e.target.closest && e.target.closest('a[href^="http"]');
      if (a) { e.preventDefault(); window.location.href = a.href; }
    }, true);
  } else if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(function(){});
  }
})();
</script>
<p style="text-align:center;color:var(--mute);font-size:13px;margin:0 0 28px">Version ${pkg.version}</p>
</body>`,
);
writeFileSync(`${out}/index.html`, html);

copyFileSync('node_modules/d3/dist/d3.min.js', `${out}/d3.min.js`);
buildBible(`${out}/bible`);
const fonts = [
  ['Inter', 400, 'inter', 'inter-latin-400-normal.woff2'],
  ['Inter', 500, 'inter', 'inter-latin-500-normal.woff2'],
  ['Inter', 600, 'inter', 'inter-latin-600-normal.woff2'],
  ['Cormorant Garamond', 600, 'cormorant-garamond', 'cormorant-garamond-latin-600-normal.woff2'],
  ['Cormorant Garamond', 700, 'cormorant-garamond', 'cormorant-garamond-latin-700-normal.woff2'],
];
let css = '';
for (const [family, weight, pkgName, file] of fonts) {
  copyFileSync(`node_modules/@fontsource/${pkgName}/files/${file}`, `${out}/fonts/${file}`);
  css += `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};font-display:swap;src:url(${file}) format("woff2")}\n`;
}
writeFileSync(`${out}/fonts/fonts.css`, css);

if (existsSync('assets/icons')) cpSync('assets/icons', `${out}/icons`, { recursive: true });

writeFileSync(`${out}/manifest.webmanifest`, JSON.stringify({
  name: 'Old Testament Genealogy',
  short_name: 'OT Genealogy',
  description: 'Family tree, kings, map, timeline and quiz for the people of the Old Testament.',
  start_url: './',
  scope: './',
  display: 'standalone',
  background_color: '#ffffff',
  theme_color: '#1f4e9c',
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2));

// Cache name changes whenever the page changes, so updates reach installed copies.
const hash = createHash('sha256').update(html).digest('hex').slice(0, 10);
const files = ['./', 'index.html', 'd3.min.js', 'fonts/fonts.css', ...fonts.map(f => `fonts/${f[3]}`),
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];
writeFileSync(`${out}/sw.js`, `const CACHE='otg-${hash}';
const FILES=${JSON.stringify(files)};
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // App files are pre-cached; Bible books are cached the first time they are opened.
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{if(res.ok&&/\/bible\//.test(e.request.url)){const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp))}return res})))});
`);
writeFileSync(`${out}/.nojekyll`, '');
console.log(`Built ${out}/ (v${pkg.version}, cache otg-${hash})`);
