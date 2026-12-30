// Host-backed API/tool integration test with a fake DSH context and offline network.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';

const tempHome = fs.mkdtempSync(path.join(os.tmpdir(), 'resource-hub-host-test-'));
process.env.DSH_HOME = tempHome;
delete process.env.RESOURCEHUB_COOKIE_CSRIN;
delete process.env.RESOURCEHUB_CSRIN_CREDENTIALS;
delete process.env.RESOURCEHUB_CSRIN_CREDENTIALS_FILE;

const csGuest = '<form method="post" action="./ucp.php?mode=login&amp;sid=x"><input name="username"><input type="password" name="password"></form>';
const csLoggedIn = '<a href="./ucp.php?mode=logout&amp;sid=x">Logout [ tester ]</a>';
const csSearch = `${csLoggedIn}
  <p class="topictitle"><a name="p1"></a>Topic:
    <a href="./viewtopic.php?f=14&amp;t=700&amp;hilit=Adobe&amp;sid=x">Adobe Creative Cloud 2025</a></p>`;
const validCookie = 'csrinru_phpbb3_u=42; csrinru_phpbb3_k=synthetic-test-value; csrinru_phpbb3_sid=x';

globalThis.fetch = async (input, options = {}) => {
  const url = String(input);
  const host = new URL(url).hostname.replace(/^www\./, '');
  if (host !== 'cs.rin.ru') return new Response('<html>reachable</html>', { status: 200 });
  const cookie = String(options.headers?.cookie || '');
  const loggedIn = cookie.includes('csrinru_phpbb3_u=42') && cookie.includes('csrinru_phpbb3_k=synthetic-test-value');
  if (url.includes('/search.php')) return new Response(loggedIn ? csSearch : csGuest, { status: 200 });
  return new Response(loggedIn ? csLoggedIn : csGuest, { status: 200 });
};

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

const host = await import('../index.js');
const cleanups = [];
const tools = new Map();
let route;
let guard;
const ctx = {
  inject(names, run) { run(this); },
  get(name) { return name === 'credentials' ? credentials : undefined; },
  credentials,
  tools: {
    guard(callback) { guard = callback; return () => { guard = null; }; },
    register(definition) { tools.set(definition.name, definition); return () => tools.delete(definition.name); },
  },
  webServer: { register(registration) { route = registration; return () => {}; } },
  effect(fn) {
    const cleanup = fn();
    if (typeof cleanup === 'function') cleanups.push(cleanup);
  },
};
host.apply(ctx);
const tool = tools.get('resourcehub_search');
const list = tools.get('resourcehub_list_sources');
assert(list, 'source availability tool is registered');
assert(tool, 'resourcehub_search tool is registered');
assert(route && route.path === '/resource-hub/api/sources' && route.auth === 'required', 'owner-auth source API is registered');

async function request(method, body, kind = 'owner', client = true) {
  const payload = body === undefined ? [] : [Buffer.from(JSON.stringify(body))];
  const req = Readable.from(payload);
  req.method = method;
  req.headers = client ? { 'x-resourcehub-client': 'dsh-ui/0.6.0' } : {};
  let status;
  let responseBody = '';
  let finished;
  const done = new Promise((resolve) => { finished = resolve; });
  const res = {
    writeHead(code) { status = code; },
    end(text) { responseBody += text || ''; finished(); },
  };
  await route.handler(req, res, { principal: { kind } });
  await done;
  return { status, body: JSON.parse(responseBody) };
}

let result = await request('GET');
assert.equal(result.status, 200);
assert.equal(result.body.masterEnabled, false);
assert.equal(result.body.items.find((item) => item.id === 'csrin').loginConfigured, false);

const paused = JSON.parse(await list.execute({}, {}));
assert.equal(paused.total, 90);
assert.equal(paused.available_count, 0);
assert.equal(paused.counts.paused, 90);
assert.equal(paused.master_enabled, false);
result = await request('POST', { action: 'toggle-master', enabled: true });
assert.equal(result.status, 200);
assert.equal(result.body.masterEnabled, true);
assert(result.body.items.some((item) => item.status === 'checking'));

const forumArgs = { query: 'CS RIN RU Adobe', keywords: ['Adobe'] };
let concluded = 0;
const concludeTurn = () => { concluded++; };
const signedOut = JSON.parse(await tool.execute(forumArgs, { concludeTurn }));
assert.equal(concluded, 1, 'no client means no further inference');
assert.equal(signedOut.error, 'login_required');
assert.deepEqual(signedOut.action, { type: 'login', id: 'csrin' });
assert(!signedOut.sites_context && !signedOut.top_search_links);
const enabledSources = JSON.parse(await list.execute({ scope: 'enabled' }, {}));
assert.equal(enabledSources.total, 7);
assert.equal(enabledSources.available_count, 6);
assert.deepEqual(enabledSources.enabled.login_required, ['CS.RIN.RU']);
assert.deepEqual(enabledSources.action, signedOut.action);
assert.deepEqual(enabledSources.direct, ['World of PC Games', 'Repacklab']);
assert.equal(JSON.parse(await list.execute({ scope: 'invalid' }, {})).error, 'invalid_arguments');

const rejected = await request('POST', { action: 'login', id: 'csrin', cookie: 'csrinru_phpbb3_u=1; csrinru_phpbb3_k=expired' });
assert.equal(rejected.status, 422);
assert.equal(rejected.body.ok, false);
assert.equal(rejected.body.error.code, 'login_invalid');
assert.equal(records.size, 0, 'rejected login does not reach the credential store');
assert(!JSON.stringify(rejected.body).includes('expired'));

const saved = await request('POST', { action: 'login', id: 'csrin', cookie: validCookie });
assert.equal(saved.status, 200);
assert.equal(saved.body.ok, true);
assert.equal(saved.body.items.find((item) => item.id === 'csrin').status, 'ready');
assert.equal(saved.body.items.find((item) => item.id === 'csrin').loginReason, 'verified');
assert.equal(records.get('resource-hub/csrin').kind, 'grant');
assert.equal(records.get('resource-hub/csrin').payload.cookie, validCookie);
assert(!JSON.stringify(saved.body).includes('synthetic-test-value'));

const afterSave = await request('GET');
assert.equal(afterSave.body.items.find((item) => item.id === 'csrin').loginConfigured, true);
assert.equal(afterSave.body.items.find((item) => item.id === 'csrin').credentialSource, 'store');
assert(!JSON.stringify(afterSave.body).includes('synthetic-test-value'));

const originalFetch = globalThis.fetch;
let unlock;
const slow = new Promise((resolve) => { unlock = resolve; });
let probeCount = 0;
globalThis.fetch = async (...args) => {
  probeCount++;
  if (String(args[0]).includes('ankergames.net')) await slow;
  return originalFetch(...args);
};
const tail = await request('POST', { action: 'load-tail-page', page: 1 });
assert.equal(tail.status, 200);
assert.equal(tail.body.meta.tailTotal, 83);
assert.equal(tail.body.meta.tailPageSize, 10);
assert.equal(tail.body.tailPage.page, 1);
assert.equal(tail.body.tailPage.totalPages, 9);
assert.equal(tail.body.tailPage.items.length, 10);
assert(tail.body.tailPage.items.every((item) => item.status === 'checking' && !item.enabled));
await new Promise((resolve) => setImmediate(resolve));
const partial = await request('POST', { action: 'tail-status', page: 1 });
assert.equal(partial.body.tailPage.items[0].status, 'checking');
assert(partial.body.tailPage.items.slice(1).every((item) => item.status === 'ready'));
await request('POST', { action: 'load-tail-page', page: 1 });
assert.equal(probeCount, 10, 'polling and revisiting a pending page do not restart probes');
unlock();
await new Promise((resolve) => setImmediate(resolve));
const finished = await request('POST', { action: 'tail-status', page: 1 });
assert(finished.body.tailPage.items.every((item) => item.status === 'ready'));
globalThis.fetch = originalFetch;
const badTail = await request('POST', { action: 'load-tail-page', page: 99 });
assert.equal(badTail.status, 400);
assert.equal(badTail.body.error.code, 'bad_request');

const toolResult = JSON.parse(await tool.execute({ query: 'Adobe Creative Cloud', keywords: ['Adobe Creative Cloud'], limit: 10 }, {}));
assert.equal(toolResult.ok, true);
const csItem = toolResult.items.find((item) => item.source_id === 'csrin');
assert(csItem, 'tool searches the logged-in source');
assert.equal(csItem.title, 'Adobe Creative Cloud 2025');
assert.equal(csItem.url, 'https://cs.rin.ru/forum/viewtopic.php?t=700');
assert(csItem.url.includes('t=700') && !csItem.url.includes('sid='));
assert(!JSON.stringify(toolResult).includes('synthetic-test-value'), 'tool output never leaks the stored cookie');

const cleared = await request('POST', { action: 'logout', id: 'csrin' });
assert.equal(cleared.status, 200);
assert.equal(cleared.body.items.find((item) => item.id === 'csrin').status, 'login_required');
assert.equal(records.size, 0);

// The desktop client retains the session. Only verification results and
// sanitized topic identifiers cross the owner API.
const channel = { id: 'csrin', connection: crypto.randomUUID() };
const sidebar = (action, fields = {}) => request('POST', { ...channel, action: 'sidebar-' + action, ...fields });
assert.equal((await sidebar('connect', { status: 'guest' })).status, 422);
const connected = await sidebar('connect', { status: 'ready', latencyMs: 40 });
assert.equal(connected.body.items[0].credentialSource, 'dsh');
assert.equal(connected.body.items[0].status, 'ready');
assert.equal(records.size, 0);
assert.equal((await sidebar('poll', { connection: crypto.randomUUID() })).body.closed, true);
const serve = async (kind, status) => {
  const { body: { request: job } } = await sidebar('poll');
  assert.equal(job.kind, kind);
  if (kind !== 'probe') assert.equal(job.term, 'Adobe');
  await sidebar('result', { key: job.key, status, topics: [
    { id: '71', title: 'Adobe Creative Cloud', excerpt: 'New release. https://untrusted.invalid/?sid=x token=private pw: secret', url: 'https://untrusted.invalid/?sid=x' },
    { id: '72&sid=secret', title: 'Adobe 2025' },
  ] });
};
const [scoped] = await Promise.all([
  tool.execute({ query: 'Adobe', source: 'csrin' }, {}), serve('forum', 'ready'),
]);
assert.deepEqual(JSON.parse(scoped).items, [
  { title: 'Adobe Creative Cloud', url: 'https://cs.rin.ru/forum/viewtopic.php?t=71', excerpt: 'New release.' },
]);
assert(!scoped.includes('private') && !scoped.includes('untrusted'));
const [status] = await Promise.all([list.execute({ scope: 'top', refresh: true }, {}), serve('probe', 'ready')]);
assert(JSON.parse(status).direct.includes('CS.RIN.RU'));
assert(!JSON.parse(status).action);
const waiting = serve('forum', 'ready');
const live = JSON.parse(await tool.execute({ query: 'Adobe' }, {}));
await waiting;
assert.equal(live.items.find((item) => item.source_id === 'csrin').url, 'https://cs.rin.ru/forum/viewtopic.php?t=71');
assert(!JSON.stringify(live).includes('sid='));
assert(!live.sites_context && live.items.every((item) => item.source_id === 'csrin'));
await Promise.all([host.refreshSources(['csrin']), serve('probe', 'ready')]);
assert.equal(host.getSourceSnapshot().items[0].status, 'ready');
await Promise.all([host.refreshSources(['csrin']), serve('probe', 'guest')]);
assert.equal(host.getSourceSnapshot().items[0].status, 'login_required');
assert((await sidebar('poll')).body.closed);
assert.equal(JSON.parse(await tool.execute(forumArgs, {})).error, 'login_required');
await sidebar('connect', { status: 'ready' });
const [unavailable] = await Promise.all([tool.execute({ query: 'Adobe' }, {}), serve('forum', 'unavailable')]);
assert.equal(JSON.parse(unavailable).fallback_reason, 'forum_unavailable');
assert(!JSON.parse(unavailable).action && !JSON.parse(unavailable).sites_context);
const [expired] = await Promise.all([tool.execute({ query: 'Adobe' }, { concludeTurn }), serve('forum', 'guest')]);
assert.equal(JSON.parse(expired).error, 'login_required');
assert.equal(concluded, 2);
assert.equal(host.getSourceSnapshot().items[0].status, 'login_required');

// A live desktop session holds the original call until verification. No tool
// results or queries are exposed over the local sign-in notification channel.
const sessionId = 'active-conversation';
const exec = { agent: { session: { id: sessionId } }, concludeTurn, toolStep: {} };
async function watch(seen, phase = null) {
  const { body } = await request('POST', { action: 'sidebar-login-watch', sessionId, seen, phase });
  assert.deepEqual(Object.keys(body).sort(), ['ok', 'phase', 'requestId']);
  return !body.requestId && !seen && body.phase ? watch(seen, body.phase) : body;
}
const prompt = watch();
let settled = false;
const pending = tool.execute({ query: 'Adobe' }, exec).then((value) => { settled = true; return JSON.parse(value); });
const { requestId } = await prompt;
assert(requestId);
assert(!settled);
assert.equal((await sidebar('connect', { requestId, status: 'guest' })).status, 422);
await request('POST', { action: 'sidebar-login-cancel', requestId: crypto.randomUUID() });
assert(!settled);
const verified = watch(requestId, 'checking');
await sidebar('connect', { requestId, status: 'ready' });
assert.equal((await verified).requestId, null);
await serve('forum', 'ready');
assert.equal((await pending).items[0].source_id, 'csrin');
assert.equal(concluded, 2, 'normal execution continues after login');
assert.equal(guard(exec), undefined);

const nextPrompt = watch();
const retry = tool.execute({ query: 'Adobe' }, exec);
await serve('forum', 'guest');
const next = await nextPrompt;
assert(next.requestId && next.requestId !== requestId);
await request('POST', { action: 'sidebar-login-cancel', requestId: next.requestId });
assert.equal(JSON.parse(await retry).error, 'login_required');
assert.equal(concluded, 3, 'dismissal ends the turn');
assert(guard({ ...exec, name: 'web_search' }), 'queued tools in the cancelled step cannot run');
assert.equal(guard({ ...exec, toolStep: {} }), undefined, 'later steps are unaffected');
const controller = new AbortController();
const cancelled = tool.execute(forumArgs, { ...exec, signal: controller.signal });
const active = await watch();
controller.abort();
await assert.rejects(cancelled, { name: 'AbortError' });
assert.equal((await watch(active.requestId)).requestId, null);

const local = (op, fields) => request('POST', { action: 'sidebar-account-' + op, ...fields });
const file = path.join(tempHome, 'resource-hub', 'csrin.credentials.json');
assert.deepEqual((await local('info')).body, { ok: true, file, saved: false });
assert.equal((await request('POST', { action: 'sidebar-account-read' }, 'guest')).status, 403);
assert.equal((await request('POST', { action: 'sidebar-account-read' }, 'owner', false)).status, 403);
assert.equal((await local('save', { record: { username: 'secret', password: 'secret' } })).status, 503);
assert(!fs.existsSync(file));
const record = { version: 1, iv: crypto.getRandomValues(Buffer.alloc(12)).toString('base64'),
  data: crypto.getRandomValues(Buffer.alloc(60)).toString('base64') };
assert.equal((await local('save', { record: { ...record, password: 'ignored' }, file: 'invalid' })).body.saved, true);
assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), record);
assert.deepEqual((await local('read')).body.record, record);
assert(!(await local('info')).body.record);
assert(!JSON.stringify(host.getSourceSnapshot()).includes('csrin.credentials'));
assert(!JSON.stringify(signedOut).includes(tempHome));
await local('remove');
assert(!fs.existsSync(file));
const alternate = path.join(tempHome, 'another', 'custom.credentials.json');
process.env.RESOURCEHUB_CSRIN_CREDENTIALS_FILE = alternate;
assert.equal((await local('save', { record })).body.file, alternate);
assert(fs.existsSync(alternate) && !fs.existsSync(file));
const supplied = { ...record, iv: crypto.getRandomValues(Buffer.alloc(12)).toString('base64') };
process.env.RESOURCEHUB_CSRIN_CREDENTIALS = JSON.stringify(supplied);
assert.deepEqual((await local('info')).body, { ok: true, saved: true, environment: true });
assert.deepEqual((await local('read')).body.record, supplied);
for (const op of ['save', 'remove']) {
  assert.equal((await local(op, { record })).body.error.code, 'credential_read_only');
}
const guarded = JSON.stringify([(await request('GET')).body, await list.execute({ scope: 'enabled' }, {}),
  await tool.execute(forumArgs, {})]);
assert(!guarded.includes(supplied.data) && !guarded.includes(supplied.iv) && !guarded.includes('custom.credentials'));
process.env.RESOURCEHUB_CSRIN_CREDENTIALS = JSON.stringify({ password: 'do-not-echo' });
const invalidEnv = await local('read');
assert.equal(invalidEnv.status, 503);
assert(!JSON.stringify(invalidEnv).includes('do-not-echo'));
delete process.env.RESOURCEHUB_CSRIN_CREDENTIALS;
assert.deepEqual((await local('read')).body.record, record);
await local('remove');
assert(!fs.existsSync(alternate));
for (const invalid of ['relative.credentials.json', path.join(tempHome, 'resource-hub', 'state.json')]) {
  process.env.RESOURCEHUB_CSRIN_CREDENTIALS_FILE = invalid;
  assert.equal((await local('remove')).status, 503);
  assert.equal((await local('save', { record })).status, 503);
}
delete process.env.RESOURCEHUB_CSRIN_CREDENTIALS_FILE;
let inFlight = 0, peak = 0, checks = 0;
globalThis.fetch = async (...args) => {
  peak = Math.max(peak, ++inFlight);
  checks++;
  await new Promise((resolve) => setImmediate(resolve));
  try { return await originalFetch(...args); } finally { inFlight--; }
};
const all = JSON.parse(await list.execute({}, {}));
const labels = [...Object.values(all.enabled), ...Object.values(all.disabled)].flat();
assert.equal(all.total, 90);
assert.equal(new Set(labels).size, 90, 'same-named sites are identified by domain');
assert.equal(all.enabled_count, 7);
assert.equal(all.disabled_count, 83);
assert.equal(all.available_count, all.enabled.ready.length);
assert.equal(all.counts.ready, all.available_count + all.disabled.ready.length);
assert(peak > 1 && peak <= 8, 'all-site checks use bounded concurrency');
assert.equal(checks, 73, 'already checked directory and common sites are reused');
assert(!JSON.stringify(all).includes('synthetic-test-value'));
const cached = JSON.parse(await list.execute({ scope: 'all' }, {}));
assert.equal(checks, 73);
assert.deepEqual(cached, all);
assert.equal((await request('POST', { action: 'tail-status', page: 2 })).body.tailPage.items[1].enabled, false);
const abort = new AbortController();
abort.abort();
await assert.rejects(list.execute({ refresh: true }, { signal: abort.signal }), { name: 'AbortError' });
assert.equal(checks, 73);
globalThis.fetch = originalFetch;
const stop = new AbortController();
let started = 0;
globalThis.fetch = async (_url, { signal }) => {
  started++;
  return new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true }));
};
const stopping = list.execute({ refresh: true }, { signal: stop.signal });
await new Promise((r) => setImmediate(r));
assert.equal(started, 8);
await request('POST', { action: 'toggle-master', enabled: false });
const stopped = JSON.parse(await stopping);
assert.equal(stopped.counts.paused, 90);
assert.equal(started, 8, 'turning off master stops queued checks');
globalThis.fetch = originalFetch;
for (const cleanup of cleanups.reverse()) cleanup();
fs.rmSync(tempHome, { recursive: true, force: true });
assert.equal(tools.size, 0);
console.log('host integration OK: forum priority, fallback, login, all-source availability, cache, bounded checks and cancellation');
