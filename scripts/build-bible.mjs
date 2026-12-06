// Converts the World English Bible (public domain, npm "world-english-bible") into
// one compact file per book: an array of chapters, each an array of verse texts.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
export function buildBible(outDir) {
  const src = 'node_modules/world-english-bible/json/';
  mkdirSync(outDir, { recursive: true });
  const counts = {};
  for (const f of readdirSync(src)) {
    const id = f.replace('.json', '');
    const chapters = [];
    for (const x of JSON.parse(readFileSync(src + f, 'utf8'))) {
      if (!x.chapterNumber || !x.verseNumber || typeof x.value !== 'string') continue;
      const ch = (chapters[x.chapterNumber - 1] ||= []);
      ch[x.verseNumber - 1] = ((ch[x.verseNumber - 1] || '') + ' ' + x.value).replace(/\s+/g, ' ');
    }
    const clean = chapters.map(ch => Array.from(ch || [], v => (v || '').trim()));
    counts[id] = clean.map(c => c.length);
    writeFileSync(`${outDir}/${id}.json`, JSON.stringify(clean));
  }
  writeFileSync(`${outDir}/index.json`, JSON.stringify(counts));
  return counts;
}
