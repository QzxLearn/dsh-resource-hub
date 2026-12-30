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
    loginConfigured: false, credentialSource: null, loginReason: null,
    url: id === 'csrin' ? 'https://cs.rin.ru/forum' : 'https://' + id + '.example',
    loginUrl: id === 'csrin' ? 'https://cs.rin.ru/forum/ucp.php?mode=login' : 'https://' + id + '.example',
  })),
  posts: [],
  checks: [],
  connected: false,
  tailEnabled: new Set(),
  pending: true,
  tailRequests: [],
  snapshot() {
    return {
      ok: true, masterEnabled: this.masterEnabled,
      items: this.items.map((item) => ({ ...item })),
      meta: {
        mock: false, checking: this.items.some((item) => item.status === 'checking'),
        catalogTotal: 90, topTotal: 7, tailTotal: 83, tailPageSize: 10,
      },
    };
  },
  tailSnapshot(page) {
    const start = (page - 1) * 10;
    const count = Math.min(10, 83 - start);
    const items = Array.from({ length: count }, (_, index) => {
      const number = start + index + 1;
      return {
        id: 'tail-' + number,
        name: 'Tail Site ' + number,
        domain: 'tail' + number + '.example',
        icon: 'book', kind: 'direct', categories: ['games'],
        requiresLogin: false, role: 'Long-tail site ' + number,
        loginUrl: 'https://tail' + number + '.example/',
        enabled: this.tailEnabled.has('tail-' + number),
        status: this.pending && page === 1 ? 'checking' : page === 2 && index === 0 ? 'offline' : 'ready',
        latencyMs: page === 2 && index === 0 ? null : 100 + number,
        checkedAt: new Date().toISOString(),
        detail: null, loginConfigured: false, credentialSource: null,
        environmentConfigured: false, loginReason: null,
      };
    });
    return {
      ...this.snapshot(),
      tailPage: { page, pageSize: 10, total: 83, totalPages: 9, items },
    };
  },
  startCheck(delay = 30) {
    for (const item of this.items) { item.status = 'checking'; item.latencyMs = null; }
    setTimeout(() => {
      for (const item of this.items) {
        if (item.id === 'csrin' && item.loginConfigured) {
          item.status = 'ready';
          item.latencyMs = 310;
          item.loginReason = 'verified';
        } else {
          const [status, latencyMs] = finalStatus[item.id];
          item.status = status;
          item.latencyMs = latencyMs;
          if (item.id === 'csrin') item.loginReason = status === 'login_required' ? 'missing' : null;
        }
      }
    }, delay);
  },
};
const calls = [];
async function fakeFetch(url, options = {}) {
  calls.push({ url, method: options.method || 'GET', headers: options.headers || {}, body: options.body });
  assert.equal(url, '/resource-hub/api/sources');
  assert.equal(options.headers['X-ResourceHub-Client'], 'dsh-ui/0.6.0');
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
    if (body.id.startsWith('tail-')) {
      if (body.enabled) host.tailEnabled.add(body.id); else host.tailEnabled.delete(body.id);
      return jsonResponse(host.tailSnapshot(1));
    }
    const item = host.items.find((entry) => entry.id === body.id);
    assert(item);
    item.enabled = body.enabled;
  } else if (body.action === 'refresh') {
    assert.equal(host.masterEnabled, true);
    host.startCheck();
  } else if (body.action === 'load-tail-page') {
    host.tailRequests.push({ page: body.page, force: body.force === true });
    return jsonResponse(host.tailSnapshot(body.page));
  } else if (body.action === 'tail-status') {
    return jsonResponse(host.tailSnapshot(body.page));
  } else if (body.action === 'sidebar-login-watch') {
    assert.equal(body.sessionId, 'chat');
    return new Promise((resolve) => {
      host.prompt = (requestId) => resolve(jsonResponse({ ok: true, phase: 'checking', requestId }));
    });
  } else if (body.action === 'sidebar-login-cancel') {
    host.cancelled = body.requestId;
    return jsonResponse({ ok: true });
  } else if (body.action === 'sidebar-account-info' || body.action === 'sidebar-account-save') {
    if (body.record) host.record = body.record;
    return jsonResponse({ ok: true, file: 'local/csrin.credentials.json', saved: !!host.record });
  } else if (body.action === 'sidebar-account-read') {
    return jsonResponse({ ok: true, record: host.record });
  } else if (body.action === 'sidebar-connect') {
    assert.equal(body.status, 'ready');
    assert.equal(body.cookie, undefined);
    host.connected = true;
    Object.assign(host.items[0], {
      status: 'ready', loginConfigured: true, credentialSource: 'dsh', loginReason: 'verified',
    });
  } else if (body.action === 'sidebar-poll') {
    if (!host.requestedTopic) {
      host.requestedTopic = true;
      return jsonResponse({ request: { key: 'test', kind: 'forum', term: 'Stardew Valley' } });
    }
    return new Promise(() => {});
  } else if (body.action === 'sidebar-result') {
    host.topicReply = body;
  } else {
    assert.fail('unexpected action ' + body.action);
  }
  return jsonResponse(host.snapshot());
}

(async () => {
  const tabs = [];
  let pageReady = false;
  let currentPanel = 'resource-hub';
  let siteChecks = 0;
  let submissions = 0;
  let needsCaptcha = false;
  const form = {
    method: 'post', action: host.items[0].loginUrl,
    querySelector(selector) { return selector.includes('username') ? user : selector.includes('password') ? pass : submit; },
    requestSubmit(button) {
      assert.equal(button, submit);
      assert.equal(user.value, 'test-user');
      assert.equal(pass.value, 'synthetic-password');
      submissions++;
      pageReady = true;
    },
  };
  const user = { form, value: '' }, pass = { form, value: '' }, submit = { form, hasAttribute: () => false };
  const page = { querySelector(selector) {
    if (selector.startsWith('form#login')) return form;
    if (selector.includes('captcha')) return needsCaptcha;
    return pageReady && selector.includes('mode=logout');
  } };
  const searchLinks = [
    './viewtopic.php?t=123&sid=redacted', './viewtopic.php?t=123',
    'https://other.invalid/forum/viewtopic.php?t=4', './viewtopic.php?t=bad',
  ].map((href) => ({ getAttribute: () => href, textContent: 'Stardew Valley' }));
  const discussion = { querySelector: () => null, querySelectorAll: () => [],
    textContent: 'This is an actual forum post about the game. https://other.invalid/download' };
  const view = {
    isConnected: true, getURL: () => 'https://cs.rin.ru/forum/', getAttribute: () => 'approved',
    executeJavaScript: (script) => vm.runInNewContext(script, {
      document: page, location: new URL(view.getURL()), URL, AbortSignal,
      DOMParser: class { parseFromString(path) {
        if (path === '/forum/search.php') return { ...page, querySelectorAll: () => searchLinks };
        if (path === '/forum/viewtopic.php') return { ...page, querySelectorAll: () => [discussion] };
        return page;
      } },
      fetch: async (url, options) => {
        const target = new URL(url);
        assert.equal(target.origin, 'https://cs.rin.ru');
        assert.equal(options.credentials, 'same-origin');
        assert.equal(options.mode, 'same-origin');
        if (target.pathname === '/forum/') siteChecks++;
        else if (target.pathname === '/forum/search.php') assert.equal(target.searchParams.get('keywords'), 'Stardew Valley');
        else assert.equal(url, 'https://cs.rin.ru/forum/viewtopic.php?t=123');
        return { ok: true, text: async () => target.pathname };
      },
    }),
  };
  let sandbox = {
    window: { requestAnimationFrame: (cb) => setTimeout(cb, 1), __ModuleLoader__: { load(def) { captured = def; } }, dshDesktop: { browser: {} }, CSS: { escape: String } },
    document: { querySelector(selector) {
      assert.equal(selector, '[data-sidebar-right-session="chat"] [data-sidebar-right-tab="' + tabs.at(-1).id + '"] webview[data-sidebar-browser-frame]');
      return view;
    } },
    crypto, URL, AbortController, console, setTimeout, clearTimeout, fetch: fakeFetch, TextEncoder, TextDecoder, btoa, atob,
  };
  vm.runInNewContext(code, sandbox);
  const client = captured.factory((name) => {
    if (name === 'react') return ReactMock;
    throw new Error('unexpected module ' + name);
  });
  const reg = {};
  const services = {
    layout: { selectPanel(id) { currentPanel = id; }, panelInfo: { getSnapshot: () => ({ activePanelId: currentPanel }) } },
    sidebarRight: {
      mounted: { getSnapshot: () => currentPanel === null ? 'chat' : undefined },
      active: () => tabs.at(-1),
      openTab(kind, { params }) { tabs.push({ kind, id: 'tab' + (tabs.length + 1), url: params.url }); },
    },
  };
  const ctx = {
    get: (name) => services[name],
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

  await find(tree, (n) => n.props?.['aria-label'] === 'masterSwitchLabel')[0].props.onClick();
  await wait(730);
  const loginButtons = () => find(render(() => reg.main.renderFn()), (n) => n.props?.className === 'rh-loginBtn');
  assert.equal(loginButtons().length, 1, 'one sign-in action for CS.RIN.RU');
  assert.equal(find(render(() => reg.main.renderFn()), (n) => n.type === 'a' || n.type === 'form').length, 0);
  const loginResult = { source: 'csrin', error: 'login_required', action: { type: 'login', id: 'csrin' } };
  const reply = (name = 'resourcehub_search', results = [loginResult]) => render(() =>
    reg['conversation.chat.turnTail'].renderFn({
      turn: { turn: 3, end: {} },
      useChat: select => select({
        locations: { getTurn(turn) { assert.equal(turn, 3); return Object.keys(results); } },
        nodes: { get: key => ({ kind: 'tool-call', data: { root: {
          kind: 'tool-result', name, content: [{ type: 'text', text: JSON.stringify(results[key]) }],
        } } }) },
      }),
    }));
  const replyButtons = () => find(reply(), (n) => n.type === 'button');
  assert.equal(reply('other_tool'), null);
  assert(textOf(reply('resourcehub_list_sources', [{ action: loginResult.action }])).includes('forumLogin'));
  assert.equal(reply('resourcehub_list_sources', [{ ok: true }]), null);
  assert(textOf(reply('resourcehub_search', [{ action: loginResult.action, fallback_reason: 'login_required' }])).includes('forumLogin'));
  assert.equal(reply('resourcehub_search', [{ source: 'csrin', ok: true }]), null);
  assert.equal(reply('resourcehub_search', [loginResult, { source: 'csrin', ok: true }]), null);
  assert.equal(reply('resourcehub_search', [{ ...loginResult, action: { type: 'login', id: 'other' } }]), null);
  assert.equal(replyButtons().length, 1);
  assert(textOf(replyButtons()[0]).includes('forumLogin'));
  const signIn = loginButtons()[0].props.onClick;
  void signIn();
  assert.equal(loginButtons()[0].props.disabled, true, 'click disables sign-in immediately');
  assert.equal(replyButtons()[0].props.disabled, true);
  replyButtons()[0].props.onClick();
  await wait(90);
  assert.deepEqual(tabs, [{ kind: 'browser', id: 'tab1', url: 'https://cs.rin.ru/forum/ucp.php?mode=login' }]);
  assert.equal(currentPanel, null);
  assert(textOf(loginButtons()[0]).includes('loginWaiting'));
  assert.equal(host.connected, false, 'guest page cannot mark the source ready');
  pageReady = true;
  await wait(1100);
  tree = render(() => reg.main.renderFn());
  assert.equal(siteChecks, 1, 'confirm login with a same-origin request');
  assert.equal(host.connected, true);
  assert.equal(host.topicReply.status, 'ready');
  assert.deepEqual(host.topicReply.topics, [
    { id: '123', title: 'Stardew Valley', excerpt: 'This is an actual forum post about the game.' },
  ]);
  assert.equal(currentPanel, 'resource-hub');
  assert.equal(loginButtons().length, 0, 'verified sign-in removes the action');
  assert(textOf(tree).includes('detailLoginVerified'));
  assert.equal(replyButtons().length, 0);
  assert(textOf(reply()).includes('forumVerified'));
  assert(!host.posts.some((post) => 'cookie' in post || post.action === 'browser-login'));

  // Long-tail sites: expandable, 10 per page, lazily loaded and cached by page.
  assert.equal(host.tailRequests.length, 0, 'collapsed tail sites are not probed at startup');
  let tailToggle = find(tree, (n) => n.props && n.props.className === 'rh-tailToggle')[0];
  assert(tailToggle, 'long-tail expansion control is present');
  assert.equal(tailToggle.props['aria-expanded'], false);
  assert(!textOf(tree).includes('Tail Site 1'), 'long-tail rows stay hidden while collapsed');
  await tailToggle.props.onClick();
  await tick();
  tree = render(() => reg.main.renderFn());
  assert.deepEqual(host.tailRequests, [{ page: 1, force: false }], 'expanding loads only the first page');
  let tailRows = find(tree, (n) => n.props && String(n.props.className).includes('rh-tailRow'));
  assert.equal(tailRows.length, 10, 'long-tail page size is ten');
  text = textOf(tree);
  assert(text.includes('Tail Site 1') && text.includes('Tail Site 10') && !text.includes('Tail Site 11'));
  assert.equal(find(tree, (n) => n.props && n.props.className === 'rh-tailToggle')[0].props['aria-expanded'], true);

  assert(tailRows.every((row) => row.props['data-status'] === 'checking'), 'all rows render before probe completion');
  const tailSwitches = () => find(render(() => reg.main.renderFn()), (n) =>
    n.props?.role === 'switch' && n.props['aria-label'].includes('Tail Site'));
  assert.equal(tailSwitches().length, 10);
  assert(tailSwitches().every((button) => button.props['aria-checked'] === false));
  host.pending = false;
  await wait(720);
  tree = render(() => reg.main.renderFn());
  assert(host.posts.some((post) => post.action === 'tail-status'), 'tail-only checks drive the poll');
  assert(find(tree, (n) => n.props?.['data-source'] === 'tail-1')[0].props['data-status'] === 'ready');
  await tailSwitches()[0].props.onClick();
  assert.deepEqual(host.posts.at(-1), { action: 'toggle-source', id: 'tail-1', enabled: true });
  assert.equal(tailSwitches()[0].props['aria-checked'], true);

  let pageButtons = find(tree, (n) => n.props && String(n.props.className).includes('rh-pageBtn'));
  let pageTwo = pageButtons.find((n) => String(textOf(n)).trim() === '2');
  assert(pageTwo, 'pagination exposes page 2');
  await pageTwo.props.onClick();
  await tick();
  tree = render(() => reg.main.renderFn());
  assert.deepEqual(host.tailRequests.at(-1), { page: 2, force: false }, 'next page is loaded on demand');
  tailRows = find(tree, (n) => n.props && String(n.props.className).includes('rh-tailRow'));
  assert.equal(tailRows.length, 10);
  assert(textOf(tree).includes('Tail Site 11') && textOf(tree).includes('stateOffline 1'), 'loaded page shows its retained statuses');
  const requestsAfterPage2 = host.tailRequests.length;

  pageButtons = find(tree, (n) => n.props && String(n.props.className).includes('rh-pageBtn'));
  let pageOne = pageButtons.find((n) => String(textOf(n)).trim() === '1');
  await pageOne.props.onClick();
  tree = render(() => reg.main.renderFn());
  assert.equal(host.tailRequests.length, requestsAfterPage2, 'returning to page 1 uses cached state');
  assert(textOf(tree).includes('Tail Site 1') && textOf(tree).includes('detailReady'));
  assert(tailSwitches()[0].props['aria-checked']);

  tailToggle = find(tree, (n) => n.props && n.props.className === 'rh-tailToggle')[0];
  await tailToggle.props.onClick();
  tree = render(() => reg.main.renderFn());
  assert(!textOf(tree).includes('Tail Site 1'), 'collapsing hides loaded rows');
  await find(tree, (n) => n.props && n.props.className === 'rh-tailToggle')[0].props.onClick();
  tree = render(() => reg.main.renderFn());
  assert.equal(host.tailRequests.length, requestsAfterPage2, 'reopening keeps loaded page cache without refetch');
  assert(textOf(tree).includes('Tail Site 1'), 'cached long-tail rows reappear immediately');

  // Exercise the live dock separately from the completed turn and panel.
  hookSlots.length = 0;
  let storedKey;
  sandbox.indexedDB = { open() {
    const open = { result: { close() {}, transaction() {
      const tx = { objectStore: () => ({
        get() {
          const read = { result: storedKey };
          queueMicrotask(() => { read.onsuccess(); tx.oncomplete(); });
          return read;
        },
        add(key) { storedKey = key; },
      }) };
      return tx;
    } } };
    queueMicrotask(() => open.onsuccess());
    return open;
  } };
  const dockSlot = reg['conversation.input.dock'];
  const dock = () => render(() => dockSlot.renderFn(dockSlot.opts.inject('chat')));
  view.getURL = () => host.items[0].loginUrl;
  currentPanel = null;
  pageReady = false;
  host.connected = false;
  dock();
  host.prompt('first');
  await tick();
  const first = dock();
  assert(textOf(first).includes('forumPaused'));
  assert(textOf(first).includes('local/csrin.credentials.json'));
  assert.equal(tabs.length, 2, 'no saved login opens the sidebar automatically');
  const edit = find(first, (node) => node.type === 'form')[0];
  const fields = { username: { value: 'test-user' }, password: { value: 'synthetic-password' } };
  edit.props.onSubmit({ currentTarget: { elements: fields }, preventDefault() {}, stopPropagation() {} });
  await wait(70);
  assert.equal(storedKey.extractable, false);
  assert.equal(storedKey.algorithm.name, 'AES-GCM');
  assert.equal(pass.value, 'synthetic-password');
  assert.equal(submissions, 0, 'manual setup only fills the form');
  assert(!JSON.stringify(calls).match(/test-user|synthetic-password/));
  assert(!textOf(dock()).includes('synthetic-password'));
  find(dock(), (n) => n.type === 'button' && textOf(n).includes('cancelLogin'))[0].props.onClick();
  await wait(980);
  assert.equal(host.cancelled, 'first');

  services.workspaces = { list: { getSnapshot: () => ({ phase: 'ready', items: [] }) } };
  sandbox.window.dshDesktop.browser = {
    acquire: async () => ({ partition: 'approved', lease: 'allowed' }), release: async () => {},
  };
  sandbox.document.createElement = () => ({
    ...view, setAttribute() {}, remove() {}, loadURL: async () => {},
    addEventListener(_, ready) { this.ready = ready; },
  });
  sandbox.document.body = { append: (guest) => guest.ready() };
  user.value = pass.value = '';
  host.prompt('saved');
  await wait(550);
  assert.equal(submissions, 1);
  assert.equal(tabs.length, 2, 'saved login succeeds without another visible tab');
  assert.equal(host.posts.filter((p) => p.action === 'sidebar-connect').at(-1).requestId, 'saved');
  pageReady = false;
  needsCaptcha = true;
  user.value = pass.value = '';
  host.prompt('manual');
  await wait(80);
  assert.equal(submissions, 1, 'captcha prevents automatic submission');
  assert.equal(tabs.length, 3);
  assert(textOf(dock()).includes('loginTryManual'));
  assert(textOf(dock()).includes('local/csrin.credentials.json'));
  assert(!JSON.stringify(calls).match(/test-user|synthetic-password/));
  console.log('client smoke OK: sources, desktop login dock, encrypted save, automatic sign-in and manual challenge');
  process.exit(0);
})().catch((error) => { console.error(error); process.exit(1); });
