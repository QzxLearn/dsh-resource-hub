// Offline contract tests for the Host core. All network I/O is mocked.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tempHome = fs.mkdtempSync(path.join(os.tmpdir(), 'resource-hub-test-'));
process.env.DSH_HOME = tempHome;
delete process.env.RESOURCEHUB_COOKIE_CSRIN;

const core = await import('../core.js');
const {
  ALL_SITES, TOP_SITES, getSourceSnapshot, handleSourceAction, refreshSources, searchResources,
  hydrateSourceAuth, submitSourceLogin, clearSourceLogin, normalizeCookieInput,
  listSources, loadTailPage, TAIL_SITES,
} = core;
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

const csGuestHtml = `<!doctype html><html><body>
  <form method="post" action="./ucp.php?mode=login&amp;sid=guest">
    <input type="text" name="username"><input type="password" name="password">
  </form>
</body></html>`;
const csLoggedInHtml = `<!doctype html><html><body>
  <a href="./ucp.php?mode=logout&amp;sid=session">Logout [ tester ]</a>
</body></html>`;
const csSearchHtml = `<!doctype html><html><body>
  <a href="./ucp.php?mode=logout&amp;sid=session">Logout [ tester ]</a>
  <p class="topictitle"><a name="p1"></a>&nbsp;Forum: <a href="./viewforum.php?f=24">Junk</a>
    &nbsp;Topic: <a href="./viewtopic.php?f=24&amp;t=161891&amp;hilit=Adobe&amp;sid=session"><span>[</span>Request<span>]</span> Adobe Creative Cloud 2025</a></p>
  <p class="topictitle"><a name="p2"></a>&nbsp;Forum: <a href="./viewforum.php?f=24">Junk</a>
    &nbsp;Topic: <a href="./viewtopic.php?f=24&amp;t=161891&amp;hilit=Adobe&amp;sid=session"><span>[</span>Request<span>]</span> Adobe Creative Cloud 2025</a></p>
  <p class="topictitle"><a name="p3"></a>&nbsp;Forum: <a href="./viewforum.php?f=10">Main</a>
    &nbsp;Topic: <a href="./viewtopic.php?f=10&amp;t=42&amp;sid=session">Super Lemonade Factory</a></p>
  <p class="topictitle"><a name="p4"></a>&nbsp;Forum: <a href="./viewforum.php?f=14">Software</a>
    &nbsp;Topic: <a href="./viewtopic.php?f=14&amp;t=2025&amp;sid=session">Adobe Illustrator 2025</a></p>
</body></html>`;
const validCsCookie = 'csrinru_phpbb3_u=42; csrinru_phpbb3_k=synthetic-test-value; csrinru_phpbb3_sid=example-session';
let csSessionValid = true;
let csSecurityFails = false;
let expireOn = '';
let blockTail = false;
const csrinCookiesSeen = [];

globalThis.fetch = async (input, options = {}) => {
  const url = String(input);
  calls.push(url);
  const host = new URL(url).hostname.replace(/^www\./, '');
  if (host === 'ankergames.net' && blockTail) return new Response('forbidden', { status: 403 });
  if (host === 'elamigos.site') return new Response('down', { status: 503 });
  if (url.endsWith('/status')) return new Response('bad gateway', { status: 503 });
  if (url.includes('/api/v1.0/torrents')) return new Response('{}', { status: 503 });
  if (host === 'cs.rin.ru') {
    const cookie = String(options.headers?.cookie || '');
    csrinCookiesSeen.push(cookie);
    if (expireOn && url.includes(expireOn)) return new Response(csGuestHtml, { status: 401 });
    if (csSecurityFails) {
      return new Response(`<title>CS RIN - Security check</title><script>
        // /securitycheck/forum/
        document.cookie = "securitytoken=testtoken12345; path=/; secure";
        document.cookie = "securitytoken_expiration=1798613776; path=/; secure";
      </script>`, { status: 401 });
    }
    const loggedIn = csSessionValid && cookie.includes('csrinru_phpbb3_u=42') && cookie.includes('csrinru_phpbb3_k=synthetic-test-value');
    if (url.includes('/search.php')) {
      return new Response(loggedIn ? csSearchHtml : csGuestHtml, { status: 200 });
    }
    return new Response(loggedIn ? csLoggedInHtml : csGuestHtml, { status: 200 });
  }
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
assert.equal(stateOf('csrin').loginReason, 'missing');
assert.equal(stateOf('csrin').loginConfigured, false);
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
      { url: 'https://ankergames.net/adobe/', title: 'Adobe Creative Cloud' },
      { url: 'https://unknown-spam.invalid/adobe-crack', title: 'Adobe Creative Cloud crack', snippet: 'not in catalog' },
      { url: 'https://repacklab.com/adobe-web-result/', title: 'Adobe Creative Cloud web result', snippet: 'duplicate via web search should lose to direct adapter' },
    ],
  };
};

const guestCalls = calls.length;
let guestWeb = 0;
for (const source of [undefined, 'auto', 'csrin']) {
  const guest = await searchResources({ query: 'Adobe Creative Cloud', source }, {
    webSearch: () => { guestWeb++; },
  });
  assert.equal(guest.ok, false);
  assert.equal(guest.error, 'login_required');
  assert.deepEqual(guest.action, { type: 'login', id: 'csrin' });
  assert.deepEqual(guest.items, []);
  assert(!guest.fallback_reason && !guest.sites_context && !guest.top_search_links && !guest.keywords);
}
assert.equal(calls.length, guestCalls, 'no network or alternate sources without a session');
assert.equal(guestWeb, 0);
assert.equal(csrinCookiesSeen.length, 0, 'no anonymous forum probes');

// Fallback is still useful when the user has switched the forum off.
handleSourceAction({ action: 'toggle-source', id: 'csrin', enabled: false });
const result = await searchResources({
  query: '帮我搜一下 Adobe 全家桶破解版',
  keywords: ['Adobe Creative Cloud', 'Adobe Creative Cloud 2025'],
  limit: 10,
}, { webSearch });
assert.equal(result.ok, true);
assert.equal(result.fallback_reason, 'source_disabled');
assert(!result.action);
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
assert.deepEqual(result.more_search_links, []);
assert(result.sites_context.filter((site) => site.tier === 'more').every((site) => !site.enabled && !site.search_url));
assert(!result.items.some((item) => item.source_id === TAIL_SITES[0].id));
const tailId = TAIL_SITES[0].id;
const updated = handleSourceAction({ action: 'toggle-source', id: tailId, enabled: true });
assert(updated.tailPage.items[0].enabled);
assert(updated.tailPage.items.slice(1).every((site) => !site.enabled));
const withTail = await searchResources({ query: 'Adobe Creative Cloud' }, { webSearch });
assert.deepEqual(withTail.more_search_links.map((site) => site.domain), [TAIL_SITES[0].domain]);
assert(withTail.items.some((item) => item.source_id === tailId));
const reload = await import('../core.js?reload');
const persistedPage = reload.handleSourceAction({ action: 'tail-status', page: 1 });
assert(persistedPage.tailPage.items[0].enabled && !persistedPage.tailPage.items[1].enabled);
handleSourceAction({ action: 'toggle-source', id: tailId, enabled: false });
assert.deepEqual(result.sources.counts, { ready: 6, login_required: 0, offline: 0, blocked: 0, checking: 0, pending: 0, disabled: 1 });
assert(!JSON.stringify(result).match(/dodi|rutracker|fitgirl|steamrip|1337x|cracksurl/i), 'runtime search result never mentions removed sites');
const csrinLink = result.top_search_links.find((entry) => entry.domain === 'cs.rin.ru');
assert.equal(csrinLink, undefined);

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
handleSourceAction({ action: 'toggle-source', id: 'csrin', enabled: true });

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

// ---------------------------------------------------------------------------
// Login verification -> stored credential -> authenticated source is usable.
// ---------------------------------------------------------------------------
const records = new Map();
const credentials = {
  async readRecord(key) { return records.get(key); },
  async modifyRecord(key, mutate) {
    const next = await mutate(records.get(key));
    if (next !== undefined) records.set(key, next);
    return records.get(key);
  },
  async deleteRecord(key) { records.delete(key); },
};

assert.throws(() => normalizeCookieInput('csrinru_phpbb3_u=42\r\nInjected: yes'), 'header injection is rejected');
assert.equal(normalizeCookieInput(`Cookie: ${validCsCookie}`), validCsCookie, 'a copied Cookie header prefix is accepted');
const malformedLogin = await submitSourceLogin('csrin', 'not-a-cookie', { credentials });
assert.equal(malformedLogin.error.code, 'invalid_cookie_input');
csSecurityFails = true;
const beforeChallenge = calls.length;
const challengeFailed = await submitSourceLogin('csrin', validCsCookie, { credentials });
assert.equal(challengeFailed.error.code, 'login_challenge_failed', 'a failed security check is not misreported as an expired cookie');
assert.equal(calls.length, beforeChallenge + 1, 'a challenge is left to the user');
csSecurityFails = false;
const badLogin = await submitSourceLogin('csrin', 'csrinru_phpbb3_u=1; csrinru_phpbb3_k=expired', { credentials });
assert.equal(badLogin.ok, false);
assert.equal(badLogin.error.code, 'login_invalid');
assert.equal(records.size, 0, 'an unverified cookie is never persisted');
assert(!JSON.stringify(badLogin).includes('expired'), 'rejected secret is absent from the response');
const publicLogin = await submitSourceLogin('lrepacks', validCsCookie, { credentials });
assert.equal(publicLogin.error.code, 'bad_request', 'public sites do not accept login sessions here');

handleSourceAction({ action: 'toggle-master', enabled: true }, { credentials });
await refreshSources(undefined, { credentials });
const beforeLogin = await hydrateSourceAuth(credentials);
assert.equal(beforeLogin.items.find((item) => item.id === 'csrin').status, 'login_required');
assert.equal(beforeLogin.items.find((item) => item.id === 'csrin').loginConfigured, false);

const savedLogin = await submitSourceLogin('csrin', `Cookie: ${validCsCookie}`, { credentials });
assert.equal(savedLogin.ok, true);
assert.equal(savedLogin.login.ok, true);
const csSaved = savedLogin.items.find((item) => item.id === 'csrin');
assert.equal(csSaved.status, 'ready', 'verified login makes the login-gated source usable');
assert.equal(csSaved.loginReason, 'verified');
assert.equal(csSaved.loginConfigured, true);
assert.equal(csSaved.credentialSource, 'store');
assert.equal(records.get('resource-hub/csrin').kind, 'grant');
assert.equal(records.get('resource-hub/csrin').payload.cookie, validCsCookie);
assert(!JSON.stringify(savedLogin).includes('synthetic-test-value'), 'snapshots never expose the stored cookie');
assert(!JSON.stringify(getSourceSnapshot()).includes('synthetic-test-value'), 'later snapshots never expose the stored cookie');

const storedRefresh = await refreshSources(undefined, { credentials });
assert.equal(storedRefresh.items.find((item) => item.id === 'csrin').status, 'ready');
assert(csrinCookiesSeen.at(-1).includes('csrinru_phpbb3_k=synthetic-test-value'), 'stored credential is used by real probes');

const callsBeforeForum = calls.length;
let fallbackCalls = 0;
const csSearch = await searchResources({
  query: '帮我搜一下 Adobe Creative Cloud 破解版', keywords: ['Adobe Creative Cloud'], limit: 10,
}, { credentials, webSearch: (...args) => { fallbackCalls++; return webSearch(...args); } });
assert.equal(fallbackCalls, 0, 'a forum hit never goes to the web provider');
assert(calls.slice(callsBeforeForum).every((url) => new URL(url).hostname === 'cs.rin.ru'));
assert.equal(csSearch.source, 'csrin');
const csItems = csSearch.items.filter((item) => item.source_id === 'csrin');
assert.equal(csItems.length, 2, 'authenticated CS.RIN.RU search returns unique relevant topics');
assert.equal(csItems[0].via, 'direct');
assert.equal(csItems[0].url, 'https://cs.rin.ru/forum/viewtopic.php?t=161891');
assert.equal(csItems[0].title, '[Request] Adobe Creative Cloud 2025');
assert(csItems.every((item) => !/[?&](?:sid|hilit)=/.test(item.url)), 'session ids and highlight params are stripped from result links');
assert(!csItems.some((item) => /Super Lemonade Factory/.test(item.title)), 'unrelated forum topics are filtered by relevance');
assert(csSearch.sources.adapters.some((entry) => entry.id === 'csrin' && entry.ok && entry.count === 2));

handleSourceAction({ action: 'toggle-source', id: 'csrin', enabled: false });
const beforeDisabledForum = calls.length;
const disabledOnly = await searchResources({ source: 'csrin', query: 'Adobe' }, { credentials });
assert.equal(disabledOnly.error, 'source_disabled');
const noForum = await searchResources({ query: 'Adobe Creative Cloud' }, { credentials });
assert.equal(noForum.fallback_reason, 'source_disabled');
assert(noForum.items.length > 0 && !noForum.action);
assert(!calls.slice(beforeDisabledForum).some((url) => new URL(url).hostname === 'cs.rin.ru'));
handleSourceAction({ action: 'toggle-source', id: 'csrin', enabled: true });

const noMatch = await searchResources({ query: 'NoMatchingTopic', keywords: ['NoMatchingTopic'] }, {
  credentials, webSearch: async () => { fallbackCalls++; return {}; },
});
assert.equal(noMatch.fallback_reason, 'no_match');
assert.equal(fallbackCalls, 1);
const onlyForum = await searchResources({ query: '只查 csrinru NoMatchingTopic', keywords: ['NoMatchingTopic'] }, {
  credentials, webSearch: async () => { fallbackCalls++; return {}; },
});
assert.equal(onlyForum.found_count, 0);
assert.equal(fallbackCalls, 1, 'forum-only queries stay in the forum');

// A session that later expires is no longer silently treated as usable.
for (expireOn of ['search.php', 'viewtopic.php']) {
  const start = calls.length;
  const result = await searchResources({ query: 'Adobe', keywords: ['Adobe', 'Adobe Creative Cloud'] }, {
    credentials, webSearch: () => { fallbackCalls++; },
  });
  assert.equal(result.error, 'login_required');
  assert.equal(calls.slice(start).filter((url) => url.includes(expireOn)).length, 1, 'stop on first guest response');
  assert.equal(fallbackCalls, 1);
}
expireOn = '';
const normalFetch = globalThis.fetch;
globalThis.fetch = async (input) => {
  calls.push(String(input));
  return new Response('unavailable', { status: 503 });
};
const beforeUnconfirmed = calls.length;
const unconfirmed = await searchResources({ query: 'Adobe' }, { credentials, webSearch: () => { fallbackCalls++; } });
assert.equal(unconfirmed.error, 'login_required');
assert.deepEqual(calls.slice(beforeUnconfirmed), [TOP_SITES[0].url]);
assert.equal(fallbackCalls, 1, 'inconclusive identity check never authorizes a wider search');
globalThis.fetch = normalFetch;
csSessionValid = false;
const beforeExpiry = calls.length;
const gated = await searchResources({ query: '优先查 CS.RIN.RU，其他源也可以', keywords: ['Adobe Creative Cloud'] }, { credentials, webSearch });
assert.equal(gated.error, 'login_required');
assert.deepEqual(gated.items, []);
assert.deepEqual(calls.slice(beforeExpiry), [TOP_SITES[0].url], 'stale credentials checked before submitting any query');
const expired = await refreshSources(['csrin'], { credentials });
const expiredCs = expired.items.find((item) => item.id === 'csrin');
assert.equal(expiredCs.status, 'login_required');
assert.equal(expiredCs.loginReason, 'invalid');
assert.equal(expiredCs.loginConfigured, true, 'expired credential remains visible as configured for replacement');
csSessionValid = true;
const relogin = await submitSourceLogin('csrin', validCsCookie, { credentials });
assert.equal(relogin.items.find((item) => item.id === 'csrin').status, 'ready');

const cleared = await clearSourceLogin('csrin', { credentials });
assert.equal(cleared.ok, true);
assert.equal(cleared.login.cleared, true);
assert.equal(cleared.items.find((item) => item.id === 'csrin').status, 'login_required');
assert.equal(cleared.items.find((item) => item.id === 'csrin').loginReason, 'missing');

process.env.RESOURCEHUB_COOKIE_CSRIN = validCsCookie;
const envHydrated = await hydrateSourceAuth(credentials);
assert.equal(envHydrated.items.find((item) => item.id === 'csrin').credentialSource, 'environment');
const envRefresh = await refreshSources(['csrin'], { credentials });
assert.equal(envRefresh.items.find((item) => item.id === 'csrin').status, 'ready');
assert.equal(envRefresh.items.find((item) => item.id === 'csrin').loginReason, 'verified');
delete process.env.RESOURCEHUB_COOKIE_CSRIN;

// ---------------------------------------------------------------------------
// Long-tail pages load on demand, keep per-page cache, and never probe all 83.
// ---------------------------------------------------------------------------
assert.equal(TAIL_SITES.length, 83);
assert.equal(getSourceSnapshot().meta.tailTotal, 83);
assert.equal(getSourceSnapshot().meta.tailPageSize, 10);
blockTail = true;
const tailCallsBefore = calls.length;
const tailPage1 = await loadTailPage(1, { credentials, force: true });
assert.equal(tailPage1.tailPage.page, 1);
assert.equal(tailPage1.tailPage.totalPages, 9);
assert.equal(tailPage1.tailPage.items.length, 10);
assert.equal(tailPage1.tailPage.items[0].id, TAIL_SITES[0].id);
assert.equal(tailPage1.tailPage.items[0].status, 'blocked');
assert.equal(tailPage1.tailPage.items[1].status, 'offline');
assert.equal(tailPage1.tailPage.items[2].status, 'ready');
handleSourceAction({ action: 'toggle-source', id: tailId, enabled: true });
handleSourceAction({ action: 'toggle-source', id: 'csrin', enabled: false });
const blockedTail = await searchResources({ query: 'Adobe Creative Cloud' }, { webSearch });
assert(!blockedTail.items.some((item) => item.source_id === tailId));
assert(!blockedTail.more_search_links.some((item) => item.domain === TAIL_SITES[0].domain));
handleSourceAction({ action: 'toggle-source', id: tailId, enabled: false });
assert.equal(tailPage1.tailPage.items[9].id, TAIL_SITES[9].id);
const tailCallsAfterPage1 = calls.length;
assert(tailCallsAfterPage1 > tailCallsBefore, 'first page probes its ten long-tail sites');
const tailPage1Cached = await loadTailPage(1, { credentials });
assert.equal(calls.length, tailCallsAfterPage1, 'revisiting a fresh cached page does not refetch it');
assert.equal(tailPage1Cached.tailPage.items[0].status, 'blocked', 'cached statuses are preserved');

const tailPage2 = await loadTailPage(2, { credentials });
assert.equal(tailPage2.tailPage.items.length, 10);
assert.equal(tailPage2.tailPage.items[0].id, TAIL_SITES[10].id);
assert.equal(tailPage2.tailPage.items[0].requiresLogin, true);
assert.notEqual(tailPage2.tailPage.items[0].status, 'pending');
const tailCallsAfterPage2 = calls.length;
assert(tailCallsAfterPage2 > tailCallsAfterPage1, 'second page is probed independently on demand');
const tailPage1Again = await loadTailPage(1, { credentials });
assert.equal(calls.length, tailCallsAfterPage2, 'switching back uses cached page status');
assert.equal(tailPage1Again.tailPage.items[1].status, 'offline');
await loadTailPage(2, { credentials });
assert.equal(calls.length, tailCallsAfterPage2, 'previously loaded page 2 keeps its status cache');

const forcedTail = await loadTailPage(1, { force: true, credentials });
assert.equal(forcedTail.tailPage.items[0].status, 'blocked');
assert(calls.length > tailCallsAfterPage2, 'explicit refresh can revalidate the current page');
const callsBeforePause = calls.length;
handleSourceAction({ action: 'toggle-master', enabled: false }, { credentials });
const pausedTail = await loadTailPage(2, { credentials });
const inactive = await listSources({ refresh: true }, { credentials });
assert.equal(inactive.master_enabled, false);
assert.equal(inactive.counts.paused, ALL_SITES.length);
assert.equal(inactive.available_count, 0);
assert(!inactive.action);

assert.equal(calls.length, callsBeforePause, 'master off returns cached rows without probing');
assert.equal(pausedTail.masterEnabled, false);
assert.notEqual(pausedTail.tailPage.items[0].status, 'pending', 'loaded statuses survive pausing');
const invalidTail = await loadTailPage(99, { credentials });
assert.equal(invalidTail.error.code, 'bad_request');

fs.rmSync(tempHome, { recursive: true, force: true });
console.log('core tests OK: catalog, real-probe wiring, directory adapters, web filter, switches, persistence, login verification, stored session auth, lazy long-tail page cache, full context');
