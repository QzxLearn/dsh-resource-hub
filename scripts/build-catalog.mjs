// Rebuild data/catalog.json from the downloaded GitHub wiki snapshots.
// Run: node scripts/build-catalog.mjs (from the plugin directory).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const rawDir = path.join(root, 'data', 'sources');

const EXCLUDED_HOSTS = new Set([
  'reddit.com', 'redd.it', 'old.reddit.com', 'github.com', 'gitlab.com', 'discord.gg', 'discord.com',
  't.me', 'telegram.me', 'greasyfork.org', 'rentry.co', 'rentry.org', 'matrix.to', 'patreon.com',
  'youtube.com', 'youtu.be', 'twitter.com', 'x.com', 'wikipedia.org', 'www.reddit.com',
]);
const EXCLUDED_NAME = /uBlock|AlternativeTo|VirusTotal|Adobe Alternatives|Editing Software|Game Download Clients|Open Directory Downloader|redirect bypassers|^Status$|^VPN$|r\/|Discord|Telegram|Subreddit|Launcher$|^Tools?$|^Indexers?$|Nicotine|eMule|RetroShare|ZXPInstaller|Uwe Sieber|EyeDex|DemoZoo|CD\.TextFiles|Defacto2|Internet Archive|Archive\.org|Download CSE|HizSearch|Virgil|new\(releases\)|Wotaku|Is It Really FOSS/i;
// User-requested safety blocklist: never emit these into the runtime catalog,
// conversation context, or search links.
const BLOCKED_DOMAINS = new Set([
  'dodi-repacks.site', 'dodi-repacks.com', 'dodi-repacks.download',
  'rutracker.org', 'rutracker.net', 'fitgirl-repacks.site', 'steamrip.com', '1337x.to', 'x1337x.cc', 'x1337x.ws', 'x1337x.eu', 'cracksurl.com',
]);
const BLOCKED_NAME = /dodi\s*(re-?packs?)?|ru\s*tracker|fit\s*girl|steam\s*rip|1337x|cracks\s*url/i;

const FILES = {
  'fmhy-gaming.md': 'https://raw.githubusercontent.com/fmhy/edit/main/docs/gaming.md',
  'fmhy-downloading.md': 'https://raw.githubusercontent.com/fmhy/edit/main/docs/downloading.md',
  'privateers-download.md': 'https://raw.githubusercontent.com/privateersclub/wiki/master/docs/download.md',
  'privateers-software.md': 'https://raw.githubusercontent.com/privateersclub/wiki/master/docs/software.md',
  'privateers-useful.md': 'https://raw.githubusercontent.com/privateersclub/wiki/master/docs/useful.md',
  'fmhy-non-english.md': 'https://raw.githubusercontent.com/fmhy/edit/main/docs/non-english.md',
  'omegathread.md': 'https://raw.githubusercontent.com/dwongdev/THE-OMEGATHREAD/main/README.md',
  'pirat-banzox.md': 'https://raw.githubusercontent.com/banzoxOG/pirat/main/README.md',
  'fmhy-torrenting.md': 'https://raw.githubusercontent.com/fmhy/edit/main/docs/torrenting.md',
};

// Curated order for the status panel and direct-query adapters. The long tail
// stays available as compact site-search links and as model context.
const TOP = [
  { domain: 'cs.rin.ru', id: 'csrin', name: 'CS.RIN.RU', icon: 'chat', kind: 'forum', requiresLogin: true, categories: ['games', 'forum', 'patches'], role: '游戏补丁、资源帖与版本讨论', roleEn: 'Game patches, resource topics and version discussion', searchUrl: 'https://cs.rin.ru/forum/search.php?keywords={q}', adapter: 'csrin' },
  { domain: 'lrepacks.net', id: 'lrepacks', name: 'LRepacks', icon: 'window', kind: 'software', categories: ['software', 'repacks'], role: '软件 RePack 与便携版', roleEn: 'Software RePacks and portable builds', searchUrl: 'https://lrepacks.net/?do=search&subaction=search&story={q}' },
  { domain: 'soft98.ir', id: 'soft98', name: 'Soft98', icon: 'window', kind: 'software', categories: ['software', 'ddl'], role: '波斯语软件下载站，软件覆盖面广', roleEn: 'Persian software download site with broad coverage', searchUrl: 'https://soft98.ir/?s={q}' },
  { domain: 'worldofpcgames.com', id: 'worldofpcgames', name: 'World of PC Games', icon: 'stack', kind: 'direct', categories: ['games', 'software', 'ddl'], role: 'PC 游戏与软件资源；可直接抓取搜索页', roleEn: 'PC games and software; search page is directly readable', searchUrl: 'https://worldofpcgames.com/?s={q}', adapter: 'worldofpcgames' },
  { domain: 'repacklab.com', id: 'repacklab', name: 'Repacklab', icon: 'stack', kind: 'repack', categories: ['games', 'software', 'repacks'], role: '预激活重打包，游戏与软件；可直接抓取搜索页', roleEn: 'Pre-activated repacks for games and software; search page is directly readable', searchUrl: 'https://repacklab.com/?s={q}', adapter: 'repacklab' },
  { domain: 'gog-rev.com', id: 'gogrevived', name: 'GOG Revived', icon: 'stack', kind: 'direct', categories: ['games', 'ddl'], role: 'GOG 游戏离线包与更新', roleEn: 'GOG game offline installers and updates', searchUrl: 'https://gog-rev.com/?s={q}' },
  { domain: 'online-fix.me', id: 'onlinefix', name: 'Online Fix', icon: 'stack', kind: 'fix', categories: ['games', 'multiplayer'], role: '联机游戏修复与整合资源', roleEn: 'Multiplayer fixes and bundled game releases', searchUrl: 'https://online-fix.me/index.php?do=search&subaction=search&story={q}' },
];

function cleanText(value) {
  return value
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/[\u200B-\u200D\u2060\uFE0F]/g, '')
    .replace(/[⭐🌟🌐↪️▷►]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function decodeEntities(value) {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;|&#x27;/gi, "'")
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'site';
}

function searchUrlFor(domain, url) {
  if (domain === 'cs.rin.ru') return 'https://cs.rin.ru/forum/search.php?keywords={q}';
  if (domain === 'lrepacks.net') return 'https://lrepacks.net/?do=search&subaction=search&story={q}';
  if (domain === 'online-fix.me') return 'https://online-fix.me/index.php?do=search&subaction=search&story={q}';
  if (domain === 'rutor.info' || domain === 'rutor.is') return `https://${domain}/search/{q}`;
  if (domain === 'archive.org') return 'https://archive.org/search?query={q}';
  if (domain.endsWith('blogspot.com')) return `https://${domain}/search?q={q}`;
  if (domain.endsWith('.onion')) return '';
  return `${new URL(url).origin}/?s={q}`;
}

/** Parse lines under selected headings of the downloaded Markdown snapshots. */
function extract(file, choose) {
  const source = fs.readFileSync(path.join(rawDir, file), 'utf8');
  const out = [];
  let h1 = '';
  let h2 = '';
  let active = null;
  for (const line of source.split(/\r?\n/)) {
    const heading = line.match(/^(#{1,3})\s+(.+?)\s*$/);
    if (heading) {
      const level = heading[1].length;
      const clean = cleanText(heading[2]);
      if (level === 1) { h1 = clean; h2 = ''; } else if (level === 2) { h2 = clean; }
      active = choose(h1, h2);
      continue;
    }
    if (!active) continue;
    const bullet = line.match(/^\s*[-*]\s+(.+)$/);
    if (!bullet) continue;
    const content = bullet[1];
    const link = content.match(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/);
    if (!link) continue;
    const name = cleanText(link[1]).replace(/^[*\s]+/, '');
    if (!name || name.length > 80 || EXCLUDED_NAME.test(name) || BLOCKED_NAME.test(name)) continue;
    let url;
    try { url = new URL(link[2]); } catch { continue; }
    if (!/^https?:$/.test(url.protocol)) continue;
    const domain = url.hostname.toLowerCase().replace(/^www\./, '');
    if (EXCLUDED_HOSTS.has(domain) || BLOCKED_DOMAINS.has(domain) || domain.endsWith('.onion')) continue;
    if (/\/r\/|reddit\.com|discord\.|t\.me\//i.test(link[2])) continue;
    const rest = content.slice((link.index || 0) + link[0].length);
    const description = cleanText(rest.replace(/^[\s:–—-]+/, '')).slice(0, 180);
    const starred = /⭐|🌟|:star2:/.test(content);
    out.push({
      name, url: link[2].replace(/\/+$/, ''), domain, description, starred,
      categories: [...active.categories], kind: active.kind, file, line: line.trim(),
    });
  }
  return out;
}

const records = [];
records.push(...extract('fmhy-gaming.md', (h1, h2) => {
  if (h2.includes('Game Repacks')) return { categories: ['games', 'repacks'], kind: 'repack' };
  if (h1 === '► Download Games' || h1 === 'Download Games') return { categories: ['games', 'ddl'], kind: 'direct' };
  return null;
}));
records.push(...extract('fmhy-downloading.md', (h1, h2) => {
  if (h1.includes('Software Sites')) {
    if (h2) return null; // FOSS / freeware / OS-specific sections are not crack-resource indexes
    return { categories: ['software', 'ddl'], kind: 'software' };
  }
  if (h1.includes('Download Sites')) {
    if (h2) return null;
    return { categories: ['general', 'ddl'], kind: 'direct' };
  }
  return null;
}));
records.push(...extract('privateers-download.md', (h1, h2) => {
  if (h2.includes('Direct Download Sites')) return { categories: ['games', 'ddl'], kind: 'direct' };
  if (h2.includes('Torrent Sites')) return { categories: ['games', 'torrents'], kind: 'torrent' };
  if (h2.includes('Repacks')) return { categories: ['games', 'repacks'], kind: 'repack' };
  return null;
}));
const byDomain = new Map();
for (const rec of records) {
  const existing = byDomain.get(rec.domain);
  if (!existing) {
    byDomain.set(rec.domain, {
      domain: rec.domain, name: rec.name, url: rec.url, description: rec.description,
      categories: [...new Set(rec.categories)], kinds: [rec.kind], starred: rec.starred,
      mentions: 1, sources: [rec.file],
      requiresLogin: /requires? (sign[- ]?up|account|login)|sign[- ]?up required|account required|login required|registration/i.test(rec.line) || rec.domain === 'cs.rin.ru',
    });
  } else {
    existing.mentions += 1;
    if (rec.starred) existing.starred = true;
    if (!existing.categories.includes(rec.categories[0])) existing.categories.push(...rec.categories);
    existing.categories = [...new Set(existing.categories)];
    if (!existing.kinds.includes(rec.kind)) existing.kinds.push(rec.kind);
    if (!existing.sources.includes(rec.file)) existing.sources.push(rec.file);
    if (rec.description.length > (existing.description || '').length) existing.description = rec.description;
    if (rec.starred && rec.name.length <= existing.name.length) existing.name = rec.name;
    existing.requiresLogin = existing.requiresLogin || /requires? (sign[- ]?up|account|login)|sign[- ]?up required|account required|login required|registration/i.test(rec.line);
  }
}

const topDomains = new Set(TOP.map((top) => top.domain));
const blockedDomains = new Set(BLOCKED_DOMAINS);
const topSites = TOP.map((top, index) => {
  const fromDocs = byDomain.get(top.domain);
  return {
    id: top.id, name: top.name, domain: top.domain,
    url: fromDocs?.url || `https://${top.domain}`,
    tier: 'top', priority: index + 1, icon: top.icon, kind: top.kind,
    categories: top.categories, requiresLogin: Boolean(top.requiresLogin),
    starred: Boolean(fromDocs?.starred), role: top.role, roleEn: top.roleEn,
    searchUrl: top.searchUrl, searchable: true, adapter: top.adapter || null,
    description: fromDocs?.description || '', sources: fromDocs?.sources || [],
  };
});

const tail = [...byDomain.values()]
  .filter((site) => !topDomains.has(site.domain) && !blockedDomains.has(site.domain) && !BLOCKED_NAME.test(site.name))
  .sort((a, b) => Number(b.starred) - Number(a.starred) || b.mentions - a.mentions || a.name.localeCompare(b.name));

const tailSites = tail.map((site, index) => ({
  id: slug(site.name) + '-' + slug(site.domain).slice(0, 18),
  name: site.name, domain: site.domain, url: site.url,
  tier: 'more', priority: 100 + index, icon: site.kinds[0] === 'torrent' ? 'search' : site.kinds[0] === 'software' ? 'window' : site.kinds[0] === 'search' ? 'search' : 'book',
  kind: site.kinds[0], categories: site.categories, requiresLogin: Boolean(site.requiresLogin),
  starred: Boolean(site.starred), role: site.description || '资源站（由聚合目录收录）', roleEn: '',
  searchUrl: searchUrlFor(site.domain, site.url), searchable: Boolean(searchUrlFor(site.domain, site.url)),
  adapter: null, description: site.description || '', sources: site.sources,
}));

// Guard against duplicate ids in the generated tail.
const seenIds = new Set();
for (const site of [...topSites, ...tailSites]) {
  let id = site.id;
  let n = 2;
  while (seenIds.has(id)) id = `${site.id}-${n++}`;
  site.id = id;
  seenIds.add(id);
}

const manifest = Object.entries(FILES).map(([name, url]) => {
  const bytes = fs.readFileSync(path.join(rawDir, name));
  return { file: name, url, bytes: bytes.length, sha256: crypto.createHash('sha256').update(bytes).digest('hex') };
});

const catalog = {
  version: 1,
  generatedAt: new Date().toISOString(),
  provenance: {
    primary: ['fmhy/edit docs/gaming.md + downloading.md', 'privateersclub/wiki docs/download.md'],
    crossChecked: ['dwongdev/THE-OMEGATHREAD README.md', 'banzoxOG/pirat README.md', 'privateersclub/wiki docs/software.md + useful.md', 'fmhy/edit docs/non-english.md'],
    snapshots: manifest,
    blockedCount: BLOCKED_DOMAINS.size,
  },
  counts: { top: topSites.length, more: tailSites.length, total: topSites.length + tailSites.length },
  top: topSites,
  more: tailSites,
};

fs.writeFileSync(path.join(root, 'data', 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(catalog.counts));
console.log('top:', topSites.map((s) => `${s.priority}.${s.name}`).join(' | '));
console.log('more sample:', tailSites.slice(0, 12).map((s) => s.name).join(' | '));
