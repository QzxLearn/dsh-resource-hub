// Dependency-free client smoke test: a tiny hook renderer drives the real
// client code against a fake same-origin Host API (no desktop or network I/O).
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');

const code = fs.readFileSync(path.join(__dirname, '..', 'client.js'), 'utf8');
let captured = null;
const hookSlots = [];
let cursor = 0;
const ReactMock = {
  createElement(type, props, ...children) {
    return {
      type, props: props || {},
      children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false),
    };
  },
  useState(init) {
    const i = cursor++;
    if (!(i in hookSlots)) hookSlots[i] = typeof init === 'function' ? init() : init;
    return [hookSlots[i], (v) => { hookSlots[i] = typeof v === 'function' ? v(hookSlots[i]) : v; }];
  },
  useRef(init) {
    const i = cursor++;
    if (!(i in hookSlots)) hookSlots[i] = { current: init };
    return hookSlots[i];
  },
  useEffect(fn, deps) {
    const i = cursor++;
    const prev = hookSlots[i];
    if (!prev || !deps || deps.some((d, k) => !Object.is(d, prev.deps[k]))) {
      hookSlots[i] = { deps, fn, cleanup: prev && prev.cleanup };
    }
  },
  useSyncExternalStore(subscribe, getSnapshot) { return getSnapshot(); },
};

function expand(node) {
  if (node == null || typeof node === 'boolean') return null;
  if (typeof node === 'string' || typeof node === 'number') return node;
  if (Array.isArray(node)) return node.map(expand);
  if (typeof node.type === 'function') {
    return expand(node.type({ ...node.props, children: node.children.length ? node.children : node.props.children }));
  }
  return { ...node, children: (node.children || []).map(expand) };
}

function render(entry) {
  cursor = 0;
  const tree = expand(entry());
  for (const slot of hookSlots) {
    if (slot && slot.fn) { slot.fn(); slot.fn = null; }
  }
  return tree;
}

function textOf(node) {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node) + ' ';
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (node.type === 'style') return '';
  return (node.children || []).map(textOf).join('');
}

function find(node, predicate, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) { node.forEach((n) => find(n, predicate, out)); return out; }
  if (predicate(node)) out.push(node);
  (node.children || []).forEach((n) => find(n, predicate, out));
  return out;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const tick = () => wait(15);
const jsonResponse = (value, status = 200) => ({
  ok: status >= 200 && status < 300, status,
  json: async () => JSON.parse(JSON.stringify(value)),
});

const finalStatus = {
  csrin: ['login_required', 420],
  // The fake Host simulates mixed results here solely to exercise every UI branch;
  // the real retained catalog's live statuses are verified separately.
  lrepacks: ['offline', null], soft98: ['ready', 300],
  worldofpcgames: ['ready', 220], repacklab: ['ready', 230],
  gogrevived: ['ready', 250], onlinefix: ['ready', 270],
};
const siteNames = {
  csrin: 'CS.RIN.RU', lrepacks: 'LRepacks', soft98: 'Soft98',
  worldofpcgames: 'World of PC Games', repacklab: 'Repacklab',
  gogrevived: 'GOG Revived', onlinefix: 'Online Fix',
};
const host = {
  masterEnabled: false,
  items: Object.entries(siteNames).map(([id, name]) => ({
    id, name, enabled: true, status: 'pending', latencyMs: null, requiresLogin: id === 'csrin',
  })),
  posts: [],
  checks: [],
  snapshot() {
    return {
      ok: true, masterEnabled: this.masterEnabled,
      items: this.items.map((item) => ({ ...item })),
      meta: { mock: false, checking: this.items.some((item) => item.status === 'checking'), catalogTotal: 90, topTotal: 7 },
    };
  },
  startCheck(delay = 30) {
    for (const item of this.items) { item.status = 'checking'; item.latencyMs = null; }
    setTimeout(() => {
      for (const item of this.items) {
        const [status, latencyMs] = finalStatus[item.id];
        item.status = status;
        item.latencyMs = latencyMs;
      }
    }, delay);
  },
};
const calls = [];
async function fakeFetch(url, options = {}) {
  calls.push({ url, method: options.method || 'GET', headers: options.headers || {}, body: options.body });
  assert.equal(url, '/resource-hub/api/sources');
  assert.equal(options.headers['X-ResourceHub-Client'], 'dsh-ui/0.3.3');
  if ((options.method || 'GET') === 'GET') {
    host.checks.push(Date.now());
    return jsonResponse(host.snapshot());
  }
  const body = JSON.parse(options.body);
  host.posts.push(body);
  if (body.action === 'toggle-master') {
    assert.equal(body.enabled, !host.masterEnabled);
    host.masterEnabled = body.enabled;
    if (host.masterEnabled) host.startCheck(); else host.items.forEach((item) => { item.status = 'pending'; });
  } else if (body.action === 'toggle-source') {
    const item = host.items.find((entry) => entry.id === body.id);
    assert(item);
    item.enabled = body.enabled;
  } else if (body.action === 'refresh') {
    assert.equal(host.masterEnabled, true);
    host.startCheck();
  } else {
    assert.fail('unexpected action ' + body.action);
  }
  return jsonResponse(host.snapshot());
}

(async () => {
  let sandbox = {
    window: { __ModuleLoader__: { load(def) { captured = def; } } },
    console, setTimeout, clearTimeout, fetch: fakeFetch,
  };
  vm.runInNewContext(code, sandbox);
  const client = captured.factory((name) => {
    if (name === 'react') return ReactMock;
    throw new Error('unexpected module ' + name);
  });
  const reg = {};
  const ctx = {
    locale: {
      register() { return () => {}; }, bind() { return (key) => key; }, subscribe() { return () => {}; },
    },
    effect(fn) { fn(); },
    slots: { inject(key, cb) { reg[key] = cb(); }, register(opts, renderFn) { return { opts, renderFn }; } },
  };
  client.apply(ctx);
  await tick();
  assert(calls.length >= 1 && calls[0].method === 'GET', 'client loads Host status on startup');

  let side = render(() => reg['sidebar.panellist'].renderFn({ size: 16 }));
  let title = find(side, (n) => n && n.type === 'title')[0];
  assert(textOf(title).includes('statePaused'), 'sidebar tooltip reflects paused master before any probe');
  let dot = find(side, (n) => n && n.props && n.props.cx === 19.2)[0];
  assert(String(dot.props.fill).includes('idle'), 'paused aggregate dot is idle');

  let tree = render(() => reg.main.renderFn());
  let text = textOf(tree);
  for (const expected of [
    'ResourceHub', 'probeStatusPill', 'masterTitle', 'sourcesTitle', 'CS.RIN.RU',
    'LRepacks', 'Soft98',
    'World of PC Games', 'Repacklab', 'GOG Revived', 'Online Fix', 'sourceRepacklabRole', 'usageNote', 'catalogLabel',
  ]) assert(text.includes(expected), 'initial view includes ' + expected);
  assert(!text.includes('undefined') && !text.includes('mockStatusPill'), 'no undefined or mock UI text');
  let switches = find(tree, (n) => n.props && n.props.role === 'switch');
  assert.equal(switches.length, 8, 'master + 7 retained source switches');
  let master = switches.find((n) => n.props['aria-label'] === 'masterSwitchLabel');
  assert.equal(master.props['aria-checked'], false);
  assert(switches.filter((n) => n !== master).every((n) => n.props.disabled === true && n.props['aria-checked'] === false), 'sources are paused while master is off');

  // Turn the master on: Host answers checking, then the client poll resolves live states.
  await master.props.onClick();
  assert.deepEqual(host.posts.at(-1), { action: 'toggle-master', enabled: true });
  tree = render(() => reg.main.renderFn());
  text = textOf(tree);
  assert(text.includes('stateChecking 7'), 'checking state is shown immediately');
  assert.equal(find(tree, (n) => n.props && n.props.role === 'progressbar').length, 1, 'checking shows progress bar');
  assert.equal(find(tree, (n) => n.props && n.props.role === 'switch').find((n) => n.props['aria-label'] === 'masterSwitchLabel').props.disabled, false, 'master stays usable while checking');
  await wait(730); // polling interval is 650 ms
  tree = render(() => reg.main.renderFn());
  text = textOf(tree);
  for (const expected of [
    'stateReady 5', 'stateLogin 1', 'stateOffline 1',
    'detailLogin', 'detailOffline',
    '420 ms', 'sourceRepacklabRole',
  ]) assert(text.includes(expected), 'resolved live view includes ' + expected);
  assert(!text.includes('stateChecking'), 'checking cleared after resolved poll');
  switches = find(tree, (n) => n.props && n.props.role === 'switch');
  let repack = switches.find((n) => String(n.props['aria-label']).includes('Repacklab'));
  assert.equal(repack.props['aria-checked'], true);
  assert.equal(repack.props.disabled, false);

  // Disabling one source posts the Host action and immediately reflects disabled state.
  await repack.props.onClick();
  assert.deepEqual(host.posts.at(-1), { action: 'toggle-source', id: 'repacklab', enabled: false });
  tree = render(() => reg.main.renderFn());
  text = textOf(tree);
  repack = find(tree, (n) => n.props && n.props.role === 'switch').find((n) => String(n.props['aria-label']).includes('Repacklab'));
  assert.equal(repack.props['aria-checked'], false);
  assert(text.includes('detailDisabled') && text.includes('stateReady 4'), 'disabled source is excluded from active counts');
  assert.equal(host.items.find((item) => item.id === 'repacklab').enabled, false);

  // Sidebar dot turns amber for mixed live states; manual refresh works too.
  side = render(() => reg['sidebar.panellist'].renderFn({ size: 16 }));
  dot = find(side, (n) => n && n.props && n.props.cx === 19.2)[0];
  title = find(side, (n) => n && n.type === 'title')[0];
  assert(String(dot.props.fill).includes('warn'), 'mixed live status aggregate dot is amber');
  assert(textOf(title).includes('stateReady 4/6'), 'sidebar tooltip counts enabled usable sites');
  const refresh = find(tree, (n) => n.props && String(n.props.className || '').includes('rh-refreshBtn'))[0];
  await refresh.props.onClick();
  assert.deepEqual(host.posts.at(-1), { action: 'refresh' });
  assert.equal(find(render(() => reg.main.renderFn()), (n) => n.props && n.props.role === 'progressbar').length, 1, 'manual refresh shows progress');
  await wait(730);
  tree = render(() => reg.main.renderFn());
  assert(textOf(tree).includes('stateReady 4'), 'manual refresh resolves again');

  // Master off pauses everything and clears active checks.
  master = find(tree, (n) => n.props && n.props.role === 'switch').find((n) => n.props['aria-label'] === 'masterSwitchLabel');
  await master.props.onClick();
  assert.deepEqual(host.posts.at(-1), { action: 'toggle-master', enabled: false });
  tree = render(() => reg.main.renderFn());
  text = textOf(tree);
  assert(text.includes('detailPaused') && !text.includes('stateChecking'), 'paused view overrides live statuses');
  side = render(() => reg['sidebar.panellist'].renderFn({ size: 16 }));
  dot = find(side, (n) => n && n.props && n.props.cx === 19.2)[0];
  assert(String(dot.props.fill).includes('idle'), 'paused dot returns to idle');
  assert(calls.some((call) => call.method === 'POST' && JSON.parse(call.body).action === 'refresh'), 'refresh went through Host API');

  console.log('client smoke OK: Host-backed load, live probing/polling, login/blocked/offline display, source toggle, refresh, pause, sidebar badge');
  process.exit(0);
})().catch((error) => { console.error(error); process.exit(1); });
