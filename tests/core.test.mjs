// Offline contract tests for the Host core. All network I/O is mocked.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tempHome = fs.mkdtempSync(path.join(os.tmpdir(), 'resource-hub-test-'));
process.env.DSH_HOME = tempHome;
delete process.env.RESOURCEHUB_COOKIE_CSRIN;

const core = await import('../core-v033.js');
const { ALL_SITES, TOP_SITES, getSourceSnapshot, handleSourceAction, refreshSources, searchResources } = core;

assert.equal(TOP_SITES.length, 7, 'only verified reachable sites plus the login-gated site remain');
assert.equal(ALL_SITES.length, 90, '90 total catalog sites');
assert.deepEqual(TOP_SITES.map((site) => site.id), ['csrin', 'lrepacks', 'soft98', 'worldofpcgames', 'repacklab', 'gogrevived', 'onlinefix']);
assert(!ALL_SITES.some((site) => /dodi|rutracker|fitgirl|steamrip|1337x|cracksurl/i.test(site.name + ' ' + site.domain)), 'risk-flagged and verified-unavailable sites are absent from the runtime catalog');

const initial = getSourceSnapshot();
assert.equal(initial.masterEnabled, false, 'master switch defaults to off');
assert.equal(initial.items.length, 7);
assert(initial.items.every((item) => item.status === 'pending'));
const disabledResult = await searchResources({ query: 'Adobe 全家桶破解版', keywords: ['Adobe Creative Cloud'] });
assert.equal(disabledResult.ok, false);
assert.equal(disabledResult.error, 'disabled');
assert.equal(disabledResult.sites_context.length, 90, 'disabled tool still exposes full site context');
assert(!JSON.stringify(disabledResult).match(/dodi|rutracker|fitgirl|steamrip|1337x|cracksurl/i), 'removed sites are not exposed even while paused');

const calls = [];
const htmlFor = (site, term) => {
  if (site === 'worldofpcgames') {
    return `<!doctype html><html><body>
      <nav><a href="https://worldofpcgames.com/category/creative-pc-games/">Creative PC Games</a></nav>
      <article><h2><a href="https://worldofpcgames.com/adobe-photoshop-2024-free-download/">Adobe Photoshop 2024 Free Download</a></h2></article>
      <article><h2><a href="https://worldofpcgames.com/adobe-creative-cloud-2025-free-download/">Adobe Creative Cloud 2025 Free Download</a></h2></article>
      <a href="https://worldofpcgames.com/tag/adobe/">Adobe tag</a>
    </body></html>`;
  }
  return `<!doctype html><html><body>
    <article><h2><a href="https://repacklab.com/adobe-creative-cloud-collection-2024-pre-activated/">Adobe Creative Cloud Collection 2024 Pre-Activated</a></h2></article>
    <article><h2><a href="https://repacklab.com/adobe-illustrator-2025-free-download/">Adobe Illustrator 2025 Free Download</a></h2></article>
    <a href="https://repacklab.com/wp-content/uploads/thumb.jpg">Adobe image</a>
  </body></html>`;
};

globalThis.fetch = async (input, options = {}) => {
  const url = String(input);
  calls.push(url);
  const host = new URL(url).hostname.replace(/^www\./, '');
  if (url.endsWith('/status')) return new Response('bad gateway', { status: 503 });
  if (url.includes('/api/v1.0/torrents')) return new Response('{}', { status: 503 });
  if (host === 'cs.rin.ru') return new Response('<title>Security check</title>', { status: 401 });
  if (host === 'worldofpcgames.com' && url.includes('?s=')) return new Response(htmlFor('worldofpcgames'), { status: 200 });
  if (host === 'repacklab.com' && url.includes('?s=')) return new Response(htmlFor('repacklab'), { status: 200 });
  return new Response('<html>reachable</html>', { status: 200 });
};

const enabled = handleSourceAction({ action: 'toggle-master', enabled: true });
assert.equal(enabled.masterEnabled, true);
assert(enabled.items.every((item) => item.status === 'checking'), 'turning on starts real probes');
const checked = await refreshSources();
const stateOf = (id) => checked.items.find((item) => item.id === id);
assert.equal(stateOf('csrin').status, 'login_required', 'CS.RIN.RU prompts for login');
assert.equal(stateOf('csrin').requiresLogin, true);
assert.equal(stateOf('lrepacks').status, 'ready');
assert.equal(stateOf('worldofpcgames').status, 'ready');
assert.equal(stateOf('repacklab').status, 'ready');
assert.equal(typeof stateOf('lrepacks').latencyMs, 'number');

const gogSnippet = 'GOG Revived Adobe Creative Cloud Collection 2025';
const webSearch = async (query, signal) => {
  assert(!signal?.aborted);
  assert.match(query, /Adobe Creative Cloud/);
  return {
    sources: [
      { url: 'https://gog-rev.com/adobe-creative-cloud-2025/', title: gogSnippet, snippet: 'A web-search citation for an enabled top site without a direct adapter.' },
      { url: 'https://unknown-spam.invalid/adobe-crack', title: 'Adobe Creative Cloud crack', snippet: 'not in catalog' },
      { url: 'https://repacklab.com/adobe-web-result/', title: 'Adobe Creative Cloud web result', snippet: 'duplicate via web search should lose to direct adapter' },
    ],
  };
};

const result = await searchResources({
  query: '帮我搜一下 Adobe 全家桶破解版',
  keywords: ['Adobe Creative Cloud', 'Adobe Creative Cloud 2025'],
  limit: 10,
}, { webSearch });
assert.equal(result.ok, true);
assert.equal(result.keywords[0], 'Adobe Creative Cloud');
assert(result.items.length >= 4, 'direct adapters and filtered web results contributed');
assert.equal(result.items[0].source_id, 'worldofpcgames', 'the exact suite page outranks looser brand matches');
assert.equal(result.items[0].via, 'direct');
assert.match(result.items[0].title, /Adobe Creative Cloud 2025/);
const gogItem = result.items.find((item) => item.source_id === 'gogrevived');
assert(gogItem && gogItem.via === 'web_search', 'catalog-matched web result is included');
assert.equal(gogItem.url, 'https://gog-rev.com/adobe-creative-cloud-2025/');
assert(!result.items.some((item) => item.url.includes('unknown-spam.invalid')), 'unknown domains are ignored');
const repack = result.items.find((item) => item.source_id === 'repacklab' && item.url.includes('pre-activated'));
assert(repack, 'Repacklab Adobe Creative Cloud direct result exists');
assert.equal(repack.via, 'direct', 'direct adapter wins over web duplicate');
assert(result.items.some((item) => item.source_id === 'worldofpcgames' && /Adobe Creative Cloud 2025/.test(item.title)));
assert(!result.items.some((item) => item.url.includes('/category/') || item.url.endsWith('/tag/adobe/')), 'navigation and taxonomy links are filtered');
assert.equal(result.sites_context.length, 90, 'full site directory is passed to the conversation');
assert.equal(result.sites_context.filter((site) => site.tier === 'top').length, 7);
assert.equal(result.sites_context.filter((site) => site.tier === 'more').length, 83);
assert.equal(result.more_search_links.length, 83, 'all long-tail sites are compact search entries');
assert(result.more_search_links.every((entry) => entry.search_url.includes(encodeURIComponent('Adobe Creative Cloud'))));
assert(result.sources.login_required.includes('CS.RIN.RU'));
assert.deepEqual(result.sources.counts, { ready: 6, login_required: 1, offline: 0, blocked: 0, checking: 0, pending: 0, disabled: 0 });
assert(!JSON.stringify(result).match(/dodi|rutracker|fitgirl|steamrip|1337x|cracksurl/i), 'runtime search result never mentions removed sites');
const csrinLink = result.top_search_links.find((entry) => entry.domain === 'cs.rin.ru');
assert.equal(csrinLink.status, 'login_required');
assert.match(csrinLink.search_url, /cs\.rin\.ru\/forum\/search\.php\?keywords=Adobe%20Creative%20Cloud/);

// Turning one source off removes its direct adapter and web-search domain.
const off = handleSourceAction({ action: 'toggle-source', id: 'repacklab', enabled: false });
assert.equal(off.items.find((item) => item.id === 'repacklab').enabled, false);
const callsBefore = calls.filter((url) => url.includes('repacklab.com')).length;
const second = await searchResources({
  query: 'Adobe 全家桶破解版', keywords: ['Adobe Creative Cloud'], limit: 10,
}, { webSearch });
const callsAfter = calls.filter((url) => url.includes('repacklab.com')).length;
assert.equal(callsAfter, callsBefore, 'disabled source is not fetched');
assert(!second.items.some((item) => item.source_id === 'repacklab'), 'disabled source contributes no results, even via web search');
assert(!second.sites_context.find((site) => site.id === 'repacklab').enabled);

// Toggle off persists and search refuses to run.
const paused = handleSourceAction({ action: 'toggle-master', enabled: false });
assert.equal(paused.masterEnabled, false);
assert(paused.items.every((item) => item.status !== 'checking'), 'pausing cancels active probes');
const refused = await searchResources({ query: 'Adobe' });
assert.equal(refused.ok, false);
assert.equal(refused.error, 'disabled');
const saved = JSON.parse(fs.readFileSync(path.join(tempHome, 'resource-hub', 'state.json'), 'utf8'));
assert.equal(saved.masterEnabled, false);
assert.equal(saved.enabled.repacklab, false);

fs.rmSync(tempHome, { recursive: true, force: true });
console.log('core tests OK: catalog, real-probe wiring, direct adapters, web filter, switches, persistence, full context');
