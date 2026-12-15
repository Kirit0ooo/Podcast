// Structural checks for feed.xml and sitemap.xml. Dependency-free.
// Well-formedness is proven separately with `xmllint --noout` (npm run check:xml);
// this script checks the RSS 2.0 / iTunes / sitemap invariants against
// data/episodes.json. It reads our own generated files as text — no XML parser.

const fs = require('fs');

const errors = [];
const check = (cond, msg) => {
  if (!cond) errors.push(msg);
};

// feed.xml stores text XML-escaped; compare against the unescaped value.
const xmlUnescape = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&');

let feed;
let episodes;
let sitemap;
try {
  feed = fs.readFileSync('feed.xml', 'utf8');
  sitemap = fs.readFileSync('sitemap.xml', 'utf8');
  episodes = JSON.parse(fs.readFileSync('data/episodes.json', 'utf8'));
} catch (err) {
  console.error(`Could not read input files: ${err.message}`);
  process.exit(1);
}

// ---------- feed.xml ----------
check(feed.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), 'feed.xml: missing XML declaration');
check(
  /<rss version="2\.0" xmlns:itunes="http:\/\/www\.itunes\.com\/dtds\/podcast-1\.0\.dtd" xmlns:atom="http:\/\/www\.w3\.org\/2005\/Atom">/.test(feed),
  'feed.xml: root must be <rss version="2.0"> with itunes + atom namespaces'
);
const channel = (feed.split('<channel>')[1] || '').split('</channel>')[0];
check(!!channel, 'feed.xml: missing <channel>');
for (const tag of ['title', 'link', 'description', 'language']) {
  check(new RegExp(`<${tag}>[^<]+</${tag}>`).test(channel), `feed.xml: channel missing <${tag}>`);
}
for (const tag of ['author', 'summary', 'explicit', 'image', 'category']) {
  check(channel.includes(`<itunes:${tag}`), `feed.xml: channel missing <itunes:${tag}>`);
}
check(/<atom:link href="[^"]+\/feed\.xml" rel="self" type="application\/rss\+xml"\/>/.test(channel),
  'feed.xml: channel missing <atom:link rel="self" .../feed.xml>');
check(/<itunes:image href="https:\/\/[^"]+"\/>/.test(channel), 'feed.xml: itunes:image href must be absolute https');

const items = (feed.split('<item>').slice(1)).map((s) => s.split('</item>')[0]);
check(items.length > 0, 'feed.xml: no <item> entries');
check(items.length === episodes.length,
  `feed.xml: ${items.length} items but data/episodes.json has ${episodes.length} episodes`);

const PUBDATE = /^[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/;
const seenGuids = new Set();
items.forEach((item, i) => {
  const where = `feed item[${i}]`;
  check(/<title>[^<]+<\/title>/.test(item), `${where}: missing <title>`);
  const guid = /<guid isPermaLink="false">([^<]+)<\/guid>/.exec(item);
  check(!!guid, `${where}: missing <guid isPermaLink="false">`);
  if (guid) {
    const raw = xmlUnescape(guid[1]);
    check(!seenGuids.has(raw), `${where}: duplicate guid`);
    seenGuids.add(raw);
  }
  const pub = /<pubDate>([^<]+)<\/pubDate>/.exec(item);
  check(pub && PUBDATE.test(pub[1]), `${where}: pubDate not RFC 822 GMT`);
  const enc = /<enclosure url="([^"]+)" length="(\d+)" type="([^"]+)"\/>/.exec(item);
  check(!!enc, `${where}: missing/invalid <enclosure url length type>`);
  if (enc) {
    check(enc[1].startsWith('https://'), `${where}: enclosure url not https`);
    check(enc[3].startsWith('audio/'), `${where}: enclosure type not audio/*`);
  }
  check(/<itunes:duration>\d+:[0-5]\d:[0-5]\d<\/itunes:duration>/.test(item), `${where}: missing <itunes:duration>`);
});
for (const ep of episodes) {
  check(seenGuids.has(ep.audioUrl), `episode ${ep.id}: audioUrl missing from feed guids`);
}

// ---------- sitemap.xml ----------
check(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), 'sitemap.xml: missing XML declaration');
check(/<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/.test(sitemap),
  'sitemap.xml: root must be <urlset> with the sitemap namespace');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
check(locs.length > 0, 'sitemap.xml: no <url> entries');
for (const loc of locs) {
  check(loc.startsWith('https://'), `sitemap.xml: loc not absolute https: ${loc}`);
}
const epUrls = locs.filter((l) => l.includes('/episodes/?ep='));
check(epUrls.length === episodes.length,
  `sitemap.xml: ${epUrls.length} episode URLs but data/episodes.json has ${episodes.length} episodes`);
for (const ep of episodes) {
  check(locs.some((l) => l.includes(`ep=${encodeURIComponent(ep.id)}`)), `sitemap.xml: missing URL for episode ${ep.id}`);
}

if (errors.length > 0) {
  console.error(`Feed/sitemap validation failed (${errors.length} problem(s)):`);
  for (const e of errors.slice(0, 30)) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`Feed/sitemap OK (${items.length} feed items, ${locs.length} sitemap URLs)`);
