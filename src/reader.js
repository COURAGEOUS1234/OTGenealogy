/* Bible reference parsing shared by the app and scripts/check-refs.mjs.
   Book ids match the files in www/bible/<id>.json (World English Bible, public domain). */
var OTGBooks = (function () {
  var list = [
    ['genesis', 'Genesis', 'Gen'], ['exodus', 'Exodus', 'Ex Exod'], ['leviticus', 'Leviticus', 'Lev'], ['numbers', 'Numbers', 'Num'],
    ['deuteronomy', 'Deuteronomy', 'Deut'], ['joshua', 'Joshua', 'Josh'], ['judges', 'Judges', 'Judg'], ['ruth', 'Ruth', ''],
    ['1samuel', '1 Samuel', '1 Sam'], ['2samuel', '2 Samuel', '2 Sam'], ['1kings', '1 Kings', '1 Kgs'], ['2kings', '2 Kings', '2 Kgs'],
    ['1chronicles', '1 Chronicles', '1 Chr'], ['2chronicles', '2 Chronicles', '2 Chr'], ['ezra', 'Ezra', ''], ['nehemiah', 'Nehemiah', 'Neh'],
    ['esther', 'Esther', 'Esth'], ['job', 'Job', ''], ['psalms', 'Psalms', 'Ps Psalm'], ['proverbs', 'Proverbs', 'Prov'],
    ['ecclesiastes', 'Ecclesiastes', 'Eccl'], ['songofsolomon', 'Song of Songs', 'Song'], ['isaiah', 'Isaiah', 'Isa'], ['jeremiah', 'Jeremiah', 'Jer'],
    ['lamentations', 'Lamentations', 'Lam'], ['ezekiel', 'Ezekiel', 'Ezek'], ['daniel', 'Daniel', 'Dan'], ['hosea', 'Hosea', 'Hos'],
    ['joel', 'Joel', ''], ['amos', 'Amos', ''], ['obadiah', 'Obadiah', 'Obad'], ['jonah', 'Jonah', ''], ['micah', 'Micah', 'Mic'],
    ['nahum', 'Nahum', 'Nah'], ['habakkuk', 'Habakkuk', 'Hab'], ['zephaniah', 'Zephaniah', 'Zeph'], ['haggai', 'Haggai', 'Hag'],
    ['zechariah', 'Zechariah', 'Zech'], ['malachi', 'Malachi', 'Mal'], ['matthew', 'Matthew', 'Matt'], ['mark', 'Mark', ''],
    ['luke', 'Luke', ''], ['john', 'John', ''], ['acts', 'Acts', ''], ['romans', 'Romans', 'Rom'], ['1corinthians', '1 Corinthians', '1 Cor'],
    ['2corinthians', '2 Corinthians', '2 Cor'], ['galatians', 'Galatians', 'Gal'], ['ephesians', 'Ephesians', 'Eph'], ['philippians', 'Philippians', 'Phil'],
    ['colossians', 'Colossians', 'Col'], ['1thessalonians', '1 Thessalonians', '1 Thess'], ['2thessalonians', '2 Thessalonians', '2 Thess'],
    ['1timothy', '1 Timothy', '1 Tim'], ['2timothy', '2 Timothy', '2 Tim'], ['titus', 'Titus', ''], ['philemon', 'Philemon', 'Phlm'],
    ['hebrews', 'Hebrews', 'Heb'], ['james', 'James', 'Jas'], ['1peter', '1 Peter', '1 Pet'], ['2peter', '2 Peter', '2 Pet'],
    ['1john', '1 John', ''], ['2john', '2 John', ''], ['3john', '3 John', ''], ['jude', 'Jude', ''], ['revelation', 'Revelation', 'Rev']];
  var byName = {};
  list.forEach(function (b) { byName[b[1].toLowerCase()] = b; b[2].split(' ').forEach(function () {}); });
  list.forEach(function (b) {
    var ab = b[2] ? b[2].match(/(?:[1-3] )?[A-Za-z]+/g) : [];
    ab.forEach(function (a) { byName[a.toLowerCase()] = b; });
  });
  // Apocrypha: not in the World English Bible edition bundled here, so these open online.
  var apoc = /^(Tob|Tobit|Jdt|Judith|1 Macc|2 Macc|Sir|Sirach|Sus|Susanna|Wis|Bar)\b/;
  function parse(seg, carry) {
    seg = seg.trim().replace(/[–—]/g, '-');
    var m = seg.match(/^((?:[1-3] )?[A-Za-z]+(?: of [A-Za-z]+)?)\.?\s*(.*)$/);
    var book = null, rest = seg;
    if (m) {
      book = byName[m[1].toLowerCase()];
      if (!book) { var ap = apoc.test(seg); return { book: null, apoc: ap, carry: ap ? 'APOC' : null }; }
      rest = m[2];
    } else if (/[A-Za-z]/.test(seg)) {
      return { book: null, carry: carry };
    } else {
      if (carry === 'APOC') return { book: null, apoc: true, carry: carry };
      book = carry;
      if (!book) return { book: null, carry: null };
    }
    rest = rest.replace(/\s+/g, '');
    if (/^\d+:[\d,\-]+$/.test(rest)) { // one chapter, list of verses or verse ranges
      var ch = +rest.split(':')[0], rs = [];
      rest.split(':')[1].split(',').filter(Boolean).forEach(function (it) { var q = it.split('-'); rs.push([ch, +q[0], ch, +(q[1] || q[0])]); });
      return { book: book, carry: book, c1: ch, c2: ch, ranges: rs };
    }
    var parts = rest.split('-'), a = parts[0], b = parts[1];
    if (b && /[A-Za-z]/.test(b)) b = null; // "17-2 Kgs 2": open the start
    var c1, c2, ranges = [];
    if (!a) { c1 = c2 = 1; return { book: book, carry: book, c1: 1, c2: 1, whole: true, ranges: [] }; }
    if (a.indexOf(':') >= 0) {
      c1 = +a.split(':')[0];
      var vs = a.split(':')[1].split(',').filter(Boolean);
      vs.forEach(function (v, i) {
        var start = +v, end = start;
        if (i === vs.length - 1 && b) {
          if (b.indexOf(':') >= 0) { c2 = +b.split(':')[0]; ranges.push([c1, start, c2, +b.split(':')[1]]); return; }
          end = +b;
        }
        ranges.push([c1, start, c1, end]);
      });
      if (!c2) c2 = c1;
      return { book: book, carry: book, c1: c1, c2: c2, ranges: ranges };
    }
    c1 = +a; c2 = b ? +b : c1;
    return { book: book, carry: book, c1: c1, c2: c2, whole: true, ranges: [] };
  }
  function parseAll(ref) {
    var carry = null, out = [];
    ref.split(';').forEach(function (s) { var p = parse(s, carry); p.text = s.trim(); out.push(p); carry = p.carry || carry; });
    return out;
  }
  function inRange(p, c, v) {
    if (p.whole) return c >= p.c1 && c <= p.c2;
    return p.ranges.some(function (r) {
      var after = c > r[0] || (c === r[0] && v >= r[1]);
      var before = c < r[2] || (c === r[2] && v <= r[3]);
      return after && before;
    });
  }
  return { list: list, byName: byName, parse: parse, parseAll: parseAll, inRange: inRange };
})();
