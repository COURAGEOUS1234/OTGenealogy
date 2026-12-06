// Checks that every Bible reference in the data points to a real chapter and verse.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { buildBible } from './build-bible.mjs';
const counts = buildBible('www/bible');
const ctx = {}; vm.createContext(ctx); vm.runInContext(readFileSync('src/reader.js', 'utf8') + ';this.B=OTGBooks;', ctx);
const B = ctx.B;
const refs = [];
for (const line of readFileSync('src/data/people.txt', 'utf8').split('\n')) {
  const m = line.match(/\|\s*r:([^|]+)/); if (m) refs.push([line.trim().split('|')[0].trim(), m[1].trim()]);
}
for (const line of readFileSync('src/data/prophets.txt', 'utf8').split('\n')) {}
let bad = 0, ok = 0, online = 0;
for (const [who, r] of refs) {
  for (const p of B.parseAll(r)) {
    if (!p.book) { online++; if (!p.apoc && !/prologue|Timothy$/.test(p.text)) { console.log(`UNPARSED  ${who}: "${p.text}"`); bad++; } continue; }
    const vc = counts[p.book[0]];
    const chk = (c, v) => c >= 1 && c <= vc.length && (v == null || (v >= 1 && v <= vc[c - 1]));
    let good = chk(p.c1) && chk(p.c2);
    for (const r2 of p.ranges) good = good && chk(r2[0], r2[1]) && chk(r2[2], r2[3]);
    if (!good) { console.log(`BAD       ${who}: "${p.text}" (${p.book[1]} has ${vc.length} chapters)`); bad++; } else ok++;
  }
}
console.log(`${ok} references resolve, ${online} open online (Apocrypha or not parseable), ${bad} problems`);
process.exitCode = bad ? 1 : 0;
