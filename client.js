window.__ModuleLoader__.load({
  id: 'dsh-resource-hub',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useEffect, useState, useSyncExternalStore } = React;

    const NS = 'resource-hub.ui';
    const PANEL_ID = 'resource-hub';
    const SIDEBAR_ORDER = 5;

    const zh = {
      nav: '资源搜索',
      brandSubtitle: '资源站连接与登录状态',
      probeStatusPill: '实时探测 · 本机直连',
      masterTitle: '资源搜索总开关',
      masterDesc: '开启后先在下方看各站点能否连接、是否需要登录；再用单站点开关决定对话检索允许查询哪些源。关闭总开关后不检索、不探测。',
      masterOn: '已启用',
      masterOff: '已暂停',
      masterSwitchLabel: '启用资源搜索',
      sourcesTitle: '常用资源站点',
      refresh: '重新检查',
      checkingShort: '检查中…',
      catalogLabel: '目录站点',
      summaryEnabled: '已开启',
      noActiveSources: '未启用任何站点',
      kindForum: '论坛',
      kindIndex: '种子索引',
      kindRepack: '重打包',
      kindDirect: '资源站',
      kindSoftware: '软件站',
      kindFix: '联机补丁',
      sourceCsrinRole: '游戏补丁、资源帖与版本讨论',
      sourceLrepacksRole: '软件 RePack 与便携版',
      sourceSoft98Role: '波斯语软件下载站，软件覆盖面广',
      sourceWorldofpcgamesRole: 'PC 游戏与软件资源，可直接读取搜索页',
      sourceRepacklabRole: '预激活重打包，可直接读取搜索页',
      sourceGogrevivedRole: 'GOG 游戏离线包与更新',
      sourceOnlinefixRole: '联机游戏修复与整合资源',
      stateReady: '可获取',
      stateLogin: '需登录',
      stateOffline: '不可达',
      stateBlocked: '需验证',
      stateDisabled: '已关闭',
      statePaused: '已暂停',
      stateChecking: '检查中…',
      statePending: '待检查',
      detailReady: '已连接，可返回内容',
      detailLogin: '站点可达，但当前没有登录态；先在浏览器登录，或配置该站 Cookie 后点「重新检查」',
      detailOffline: '连接失败、超时或服务不可用，暂时取不到内容',
      detailBlocked: '站点返回人机校验或访问限制，插件无法直接读取；仍可作为搜索入口',
      detailDisabled: '对话检索不会查询这个站点',
      detailPaused: '总开关已关闭，所有站点暂停检索',
      detailChecking: '正在检查连通性与登录态…',
      detailPending: '尚未检查；开启总开关后自动探测',
      toggleLabel: '检索时启用',
      loadError: '无法读取插件状态，请确认插件已启用后重试。',
      usageNote: '在对话里直接说「帮我搜一下 Adobe 全家桶破解版」。DSH 理解需求后调用插件，只读取已开启且可访问的站点，并把真实抓到的资源直接列在当前会话里；长尾站点会作为可点的站内搜索入口一并传入。',
    };

    const en = {
      nav: 'Resource hub',
      brandSubtitle: 'Source connectivity and login status',
      probeStatusPill: 'Live probes · local direct',
      masterTitle: 'Resource search master switch',
      masterDesc: 'Turn it on to check which sites are reachable and whether they need login; use each site switch to decide which sources chat searches may query. When off, nothing is probed or queried.',
      masterOn: 'Enabled',
      masterOff: 'Paused',
      masterSwitchLabel: 'Enable resource search',
      sourcesTitle: 'Common resource sites',
      refresh: 'Check again',
      checkingShort: 'Checking…',
      catalogLabel: 'Catalog sites',
      summaryEnabled: 'Enabled',
      noActiveSources: 'No sites enabled',
      kindForum: 'Forum',
      kindIndex: 'Torrent index',
      kindRepack: 'Repacks',
      kindDirect: 'Resource site',
      kindSoftware: 'Software site',
      kindFix: 'Multiplayer fix',
      sourceCsrinRole: 'Game patches, resource topics and version discussion',
      sourceLrepacksRole: 'Software RePacks and portable builds',
      sourceSoft98Role: 'Persian software download site with broad coverage',
      sourceWorldofpcgamesRole: 'PC games and software; search page is directly readable',
      sourceRepacklabRole: 'Pre-activated repacks; search page is directly readable',
      sourceGogrevivedRole: 'GOG game offline installers and updates',
      sourceOnlinefixRole: 'Multiplayer fixes and bundled game releases',
      stateReady: 'Available',
      stateLogin: 'Login required',
      stateOffline: 'Unreachable',
      stateBlocked: 'Verification required',
      stateDisabled: 'Off',
      statePaused: 'Paused',
      stateChecking: 'Checking…',
      statePending: 'Not checked',
      detailReady: 'Connected and able to return content',
      detailLogin: 'Site reachable, but no login session was detected; sign in in your browser or configure that site cookie, then check again',
      detailOffline: 'Connection failed, timed out or the service is unavailable',
      detailBlocked: 'The site returned a bot check or access limit; it is still available as a search entry',
      detailDisabled: 'Chat searches will not query this site',
      detailPaused: 'Master switch is off; every site is paused',
      detailChecking: 'Checking connectivity and login state…',
      detailPending: 'Not checked yet; turn on the master switch to probe automatically',
      toggleLabel: 'Use in chat searches',
      loadError: 'Could not read plugin status. Confirm the plugin is enabled and retry.',
      usageNote: 'In a conversation, just say “find Adobe Creative Cloud cracked”. DSH understands the request, calls this plugin, reads only enabled and reachable sites, and lists the real resources it found right in the current conversation; long-tail sites are passed along as clickable site-search entries.',
    };

    const CSS = `
.rh-root {
  --rh-primary: var(--dsw-alias-brand-primary);
  --rh-bg: var(--dsw-alias-bg-base);
  --rh-surface: var(--dsw-alias-bg-layer-1);
  --rh-surface2: var(--dsw-alias-bg-layer-2);
  --rh-border: var(--dsw-alias-border-l1);
  --rh-border-strong: var(--dsw-alias-border-l2);
  --rh-text: var(--dsw-alias-label-primary);
  --rh-muted: var(--dsw-alias-label-secondary);
  --rh-success: var(--dsw-alias-state-success-primary);
  --rh-warn: var(--dsw-alias-state-warn-primary);
  --rh-error: var(--dsw-alias-state-error-primary);
  --rh-idle: var(--dsw-alias-state-idle-primary);
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  box-sizing: border-box;
  background: var(--rh-bg);
  color: var(--rh-text);
  font-family: inherit;
  font-size: 14px;
  line-height: 1.5;
  text-align: left;
}
.rh-root *, .rh-root *::before, .rh-root *::after { box-sizing: border-box; }
.rh-root button { font: inherit; color: inherit; }
.rh-root h2, .rh-root h3, .rh-root h4, .rh-root p { margin-top: 0; }
.rh-root svg { display: block; flex: none; }
.rh-root button:focus-visible {
  outline: 2px solid var(--rh-primary);
  outline-offset: 2px;
}
.rh-shell {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: 28px clamp(20px, 4vw, 40px) 56px;
}

/* Header */
.rh-header {
  display: flex; align-items: flex-start; justify-content: space-between;
  gap: 14px 24px; flex-wrap: wrap; margin-bottom: 20px;
}
.rh-brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
.rh-logoBox {
  width: 44px; height: 44px; flex: none; border-radius: 13px;
  display: flex; align-items: center; justify-content: center;
  background: color-mix(in srgb, var(--rh-primary) 9%, var(--rh-surface));
  border: 1px solid color-mix(in srgb, var(--rh-primary) 21%, var(--rh-border));
}
.rh-brandCopy { min-width: 0; }
.rh-brandTitle {
  margin: 0; font-size: 23px; line-height: 1.15; font-weight: 700;
  letter-spacing: -0.02em; color: var(--rh-text);
}
.rh-brandSub { margin-top: 3px; font-size: 12.5px; line-height: 1.45; color: var(--rh-muted); }
.rh-statusPill {
  display: inline-flex; align-items: center; gap: 7px; padding: 7px 11px;
  border: 1px solid var(--rh-border); border-radius: 999px; background: var(--rh-surface);
  color: var(--rh-muted); font-size: 12px; font-weight: 550; line-height: 1.4; white-space: nowrap;
}
.rh-statusDot {
  width: 7px; height: 7px; border-radius: 50%; background: var(--rh-warn); flex: none;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--rh-warn) 16%, transparent);
}

/* Master switch */
.rh-masterCard {
  display: flex; align-items: center; justify-content: space-between; gap: 16px 24px;
  flex-wrap: wrap; padding: 18px 20px; background: var(--rh-surface);
  border: 1px solid var(--rh-border); border-radius: 18px;
  box-shadow: 0 1px 2px color-mix(in srgb, var(--rh-text) 4%, transparent);
}
.rh-masterLeft { display: flex; align-items: center; gap: 12px; min-width: 0; flex: 1 1 360px; }
.rh-masterIcon {
  width: 40px; height: 40px; border-radius: 12px; flex: none;
  display: flex; align-items: center; justify-content: center;
  color: var(--rh-primary); background: color-mix(in srgb, var(--rh-primary) 10%, transparent);
}
.rh-masterCopy { min-width: 0; }
.rh-masterTitle {
  margin: 0 0 3px 0; font-size: 16px; line-height: 1.4; font-weight: 680;
  letter-spacing: -0.01em; color: var(--rh-text);
}
.rh-masterDesc { margin: 0; color: var(--rh-muted); font-size: 12.5px; line-height: 1.65; }
.rh-masterControls { display: flex; align-items: center; gap: 10px; flex: none; }
.rh-masterState { font-size: 12px; font-weight: 600; color: var(--rh-muted); line-height: 1.5; white-space: nowrap; }
.rh-masterCardOn .rh-masterState { color: var(--rh-primary); }

/* Switch */
.rh-switch {
  position: relative; width: 40px; height: 24px; flex: none; padding: 2px;
  border: 1px solid var(--rh-border-strong); border-radius: 999px;
  background: var(--rh-surface2); cursor: pointer;
  transition: background-color .16s ease, border-color .16s ease;
}
.rh-switchThumb {
  display: block; width: 18px; height: 18px; border-radius: 50%;
  background: var(--rh-surface); border: 1px solid var(--rh-border);
  box-shadow: 0 1px 2px color-mix(in srgb, var(--rh-text) 12%, transparent);
  transition: transform .16s ease, background-color .16s ease, border-color .16s ease;
}
.rh-switch[aria-checked="true"] {
  background: color-mix(in srgb, var(--rh-primary) 30%, var(--rh-surface2));
  border-color: color-mix(in srgb, var(--rh-primary) 55%, var(--rh-border));
}
.rh-switch[aria-checked="true"] .rh-switchThumb {
  transform: translateX(16px); background: var(--rh-primary); border-color: var(--rh-primary);
}
.rh-switch:disabled { opacity: .5; cursor: default; }

/* Source list heading */
.rh-listHeader {
  display: flex; align-items: flex-end; justify-content: space-between;
  gap: 10px 16px; flex-wrap: wrap; margin: 22px 2px 10px;
}
.rh-listTitleWrap { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.rh-listTitle { margin: 0; font-size: 15.5px; line-height: 1.4; font-weight: 680; letter-spacing: -0.01em; color: var(--rh-text); }
.rh-listMeta { color: var(--rh-muted); font-size: 11.5px; line-height: 1.5; white-space: nowrap; }
.rh-listControls { display: flex; align-items: center; gap: 9px 12px; flex-wrap: wrap; }
.rh-summaryPills { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.rh-summaryPill {
  display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px;
  border: 1px solid var(--rh-border); border-radius: 999px; background: var(--rh-surface);
  color: var(--rh-muted); font-size: 11.5px; font-weight: 550; line-height: 1.45; white-space: nowrap;
}
.rh-refreshBtn {
  display: inline-flex; align-items: center; gap: 5px; padding: 6px 10px;
  border: 1px solid var(--rh-border); border-radius: 9px; background: var(--rh-surface);
  color: var(--rh-text); font-size: 12px; font-weight: 600; line-height: 1.45; cursor: pointer;
  transition: background-color .15s ease, border-color .15s ease;
}
.rh-refreshBtn:hover:not(:disabled) { border-color: var(--rh-border-strong); background: var(--rh-surface2); }
.rh-refreshBtn:disabled { opacity: .58; cursor: default; }
.rh-checkProgress { height: 2px; border-radius: 999px; background: var(--rh-surface2); overflow: hidden; margin: 0 2px 10px; }
.rh-checkProgressBar {
  display: block; width: 34%; height: 100%; border-radius: inherit;
  background: var(--rh-primary); animation: rh_indeterminate 1.1s ease-in-out infinite;
}
@keyframes rh_indeterminate {
  0% { transform: translateX(-110%); }
  100% { transform: translateX(310%); }
}

/* Source groups and rows */
.rh-groups { display: flex; flex-direction: column; gap: 16px; }
.rh-groupHead { display: flex; align-items: center; gap: 7px; margin: 0 2px 7px; }
.rh-groupHead h3 { margin: 0; color: var(--rh-muted); font-size: 12.5px; line-height: 1.5; font-weight: 650; letter-spacing: .01em; }
.rh-groupCount {
  display: inline-flex; align-items: center; padding: 1px 6px; border-radius: 999px;
  background: var(--rh-surface2); color: var(--rh-muted); font-size: 11px; line-height: 1.55;
}
.rh-groupCard { background: var(--rh-surface); border: 1px solid var(--rh-border); border-radius: 16px; overflow: hidden; }
.rh-sourceRow {
  display: flex; align-items: center; gap: 10px 12px; flex-wrap: wrap; padding: 13px 16px;
  transition: background-color .15s ease;
}
.rh-sourceRow + .rh-sourceRow { border-top: 1px solid var(--rh-border); }
.rh-sourceRow:hover { background: color-mix(in srgb, var(--rh-surface2) 40%, var(--rh-surface)); }
.rh-sourceRowOff .rh-sourceIconBox, .rh-sourceRowOff .rh-sourceMain { opacity: .7; }
.rh-sourceIconBox {
  width: 36px; height: 36px; border-radius: 10px; flex: none;
  display: flex; align-items: center; justify-content: center;
  color: var(--rh-muted); background: var(--rh-surface2); border: 1px solid var(--rh-border);
}
.rh-sourceMain { flex: 1 1 240px; min-width: 0; }
.rh-sourceTitleRow { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.rh-sourceName {
  margin: 0; color: var(--rh-text); font-size: 13.5px; line-height: 1.45;
  font-weight: 650; letter-spacing: -0.005em; overflow-wrap: anywhere;
}
.rh-sourceKind {
  display: inline-flex; align-items: center; padding: 1px 6px; border-radius: 999px;
  background: var(--rh-surface2); border: 1px solid var(--rh-border); color: var(--rh-muted);
  font-size: 10.5px; line-height: 1.55; font-weight: 550; white-space: nowrap;
}
.rh-sourceDesc { margin: 3px 0 0 0; color: var(--rh-muted); font-size: 12px; line-height: 1.6; overflow-wrap: anywhere; }
.rh-sourceControls { display: flex; align-items: center; gap: 10px; flex: none; margin-left: auto; }
.rh-statusBadge {
  display: inline-flex; align-items: center; gap: 6px; padding: 4px 9px;
  border: 1px solid var(--rh-border); border-radius: 999px; background: var(--rh-bg);
  font-size: 11.5px; line-height: 1.45; font-weight: 600; white-space: nowrap;
}
.rh-statusBadge-good {
  color: var(--rh-success); border-color: color-mix(in srgb, var(--rh-success) 24%, var(--rh-border));
  background: color-mix(in srgb, var(--rh-success) 8%, var(--rh-bg));
}
.rh-statusBadge-warn {
  color: var(--rh-warn); border-color: color-mix(in srgb, var(--rh-warn) 26%, var(--rh-border));
  background: color-mix(in srgb, var(--rh-warn) 9%, var(--rh-bg));
}
.rh-statusBadge-bad {
  color: var(--rh-error); border-color: color-mix(in srgb, var(--rh-error) 25%, var(--rh-border));
  background: color-mix(in srgb, var(--rh-error) 8%, var(--rh-bg));
}
.rh-statusBadge-checking {
  color: var(--rh-primary); border-color: color-mix(in srgb, var(--rh-primary) 24%, var(--rh-border));
  background: color-mix(in srgb, var(--rh-primary) 8%, var(--rh-bg));
}
.rh-statusBadge-idle { color: var(--rh-muted); }
.rh-sdot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; flex: none; }
.rh-sdot-good { background: var(--rh-success); }
.rh-sdot-warn { background: var(--rh-warn); }
.rh-sdot-bad { background: var(--rh-error); }
.rh-sdot-idle { background: var(--rh-idle); }
.rh-sdot-checking { background: var(--rh-primary); animation: rh_pulse 1.1s ease-in-out infinite; }
.rh-latency { margin-left: 1px; color: var(--rh-muted); font-size: 10.5px; font-weight: 500; }
@keyframes rh_pulse {
  0%, 100% { opacity: .35; }
  50% { opacity: 1; }
}

/* Conversation usage note */
.rh-usageNote {
  display: flex; align-items: flex-start; gap: 9px; margin-top: 18px; padding: 12px 14px;
  border: 1px dashed var(--rh-border-strong); border-radius: 13px;
  background: color-mix(in srgb, var(--rh-surface2) 35%, var(--rh-bg));
  color: var(--rh-muted); font-size: 12.5px; line-height: 1.7;
}
.rh-usageNote svg { color: var(--rh-primary); margin-top: 3px; }
.rh-usageNote p { margin: 0; }
.rh-errorNote {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  margin: 10px 0 4px; padding: 10px 12px; border: 1px solid var(--rh-warn);
  border-radius: 12px; color: var(--rh-text); font-size: 12.5px;
  background: color-mix(in srgb, var(--rh-warn) 9%, var(--rh-surface));
}

@media (max-width: 700px) {
  .rh-shell { padding: 22px 16px 40px; }
  .rh-header { margin-bottom: 18px; }
  .rh-brandTitle { font-size: 21px; }
  .rh-masterCard { padding: 16px; }
  .rh-masterControls { width: 100%; justify-content: space-between; }
  .rh-listHeader { align-items: flex-start; }
  .rh-listControls { width: 100%; justify-content: space-between; }
  .rh-sourceRow { padding: 12px 13px; }
  .rh-sourceControls { width: 100%; justify-content: flex-end; margin-left: 0; }
  .rh-usageNote { padding: 11px 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .rh-root *, .rh-root *::before, .rh-root *::after { transition: none !important; animation: none !important; }
}
`;

    // ---------------------------------------------------------------------
    // Host-backed source store. The client never probes third-party sites
    // directly: it reads statuses from the Host API and posts switch actions.
    const CLIENT_TAG = 'dsh-ui/0.3.3';
    const SOURCE_API = '/resource-hub/api/sources';
    const PRESENTATION = {
      csrin: { icon: 'chat', kindKey: 'kindForum', roleKey: 'sourceCsrinRole' },
      lrepacks: { icon: 'window', kindKey: 'kindSoftware', roleKey: 'sourceLrepacksRole' },
      soft98: { icon: 'window', kindKey: 'kindSoftware', roleKey: 'sourceSoft98Role' },
      worldofpcgames: { icon: 'stack', kindKey: 'kindDirect', roleKey: 'sourceWorldofpcgamesRole' },
      repacklab: { icon: 'stack', kindKey: 'kindRepack', roleKey: 'sourceRepacklabRole' },
      gogrevived: { icon: 'stack', kindKey: 'kindDirect', roleKey: 'sourceGogrevivedRole' },
      onlinefix: { icon: 'stack', kindKey: 'kindFix', roleKey: 'sourceOnlinefixRole' },
    };
    const sourceListeners = new Set();
    let pollTimer = null;
    let loadPromise = null;
    let sourceSnapshot = {
      loaded: false, busy: false, error: null, masterEnabled: false, items: [],
      meta: { checking: false, catalogTotal: 0, topTotal: 0 },
    };

    function getSourceState() { return sourceSnapshot; }
    function subscribeSourceState(listener) {
      sourceListeners.add(listener);
      return () => sourceListeners.delete(listener);
    }
    function useSourceState() {
      return useSyncExternalStore(subscribeSourceState, getSourceState, getSourceState);
    }
    function emitSourceState(next) {
      sourceSnapshot = next;
      sourceListeners.forEach((listener) => listener());
    }
    function presentationFor(raw) {
      const preset = PRESENTATION[raw.id] || {};
      return {
        id: raw.id, name: raw.name || raw.id, domain: raw.domain || '',
        icon: preset.icon || raw.icon || 'stack',
        kindKey: preset.kindKey || 'kindDirect',
        roleKey: preset.roleKey || null,
        roleText: raw.role || '', requiresLogin: Boolean(raw.requiresLogin),
        enabled: raw.enabled !== false, status: raw.status || 'pending',
        latencyMs: typeof raw.latencyMs === 'number' ? raw.latencyMs : null,
        checkedAt: raw.checkedAt || null, detail: raw.detail || null,
      };
    }
    function clearSourcePoll() {
      if (pollTimer !== null) clearTimeout(pollTimer);
      pollTimer = null;
    }
    function scheduleSourcePoll() {
      if (pollTimer !== null) return;
      pollTimer = setTimeout(() => { pollTimer = null; void loadSources(); }, 650);
    }
    function applyHostSnapshot(payload, keepBusy = false) {
      if (!payload || !Array.isArray(payload.items)) throw new Error('invalid source snapshot');
      const items = payload.items.map(presentationFor);
      const checking = items.some((item) => item.status === 'checking');
      emitSourceState({
        loaded: true, busy: keepBusy ? sourceSnapshot.busy : false, error: null,
        masterEnabled: payload.masterEnabled === true, items,
        meta: { ...(payload.meta || {}), checking, topTotal: payload.meta?.topTotal || items.length, catalogTotal: payload.meta?.catalogTotal || 0 },
      });
      if (checking) scheduleSourcePoll(); else clearSourcePoll();
    }
    async function fetchSourceJson(options = {}) {
      const res = await fetch(SOURCE_API, {
        cache: 'no-store', ...options,
        headers: { Accept: 'application/json', 'X-ResourceHub-Client': CLIENT_TAG, ...(options.headers || {}) },
      });
      let data;
      try { data = await res.json(); } catch { throw new Error('invalid JSON from source API'); }
      if (!res.ok || data?.ok === false) {
        const detail = data?.error?.message || data?.error?.code || data?.message || (typeof data?.error === 'string' ? data.error : '');
        throw new Error(detail || ('HTTP ' + res.status));
      }
      return data;
    }
    async function loadSources() {
      if (loadPromise) return loadPromise;
      loadPromise = (async () => {
        try {
          applyHostSnapshot(await fetchSourceJson());
        } catch (error) {
          clearSourcePoll();
          emitSourceState({ ...sourceSnapshot, loaded: true, busy: false, error: error?.message || 'load failed' });
        } finally {
          loadPromise = null;
        }
      })();
      return loadPromise;
    }
    async function postSourceAction(body) {
      clearSourcePoll();
      emitSourceState({ ...sourceSnapshot, busy: true, error: null });
      try {
        applyHostSnapshot(await fetchSourceJson({
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        }));
      } catch (error) {
        emitSourceState({ ...sourceSnapshot, busy: false, error: error?.message || 'request failed' });
      }
    }
    function toggleMasterSource(enabled) {
      if (sourceSnapshot.busy) return undefined;
      return postSourceAction({ action: 'toggle-master', enabled: Boolean(enabled) });
    }
    function toggleSourceItem(id) {
      const item = sourceSnapshot.items.find((entry) => entry.id === id);
      if (!item || !sourceSnapshot.masterEnabled || sourceSnapshot.busy) return undefined;
      return postSourceAction({ action: 'toggle-source', id, enabled: !item.enabled });
    }
    function refreshAllSources() {
      if (!sourceSnapshot.masterEnabled || sourceSnapshot.busy) return undefined;
      return postSourceAction({ action: 'refresh' });
    }
    function disposeSourceClient() { clearSourcePoll(); }
    function getEffectiveStatus(snapshot, item) {
      if (!snapshot.masterEnabled) return 'paused';
      if (!item.enabled) return 'disabled';
      return item.status;
    }
    function summarizeSourceState(snapshot) {
      const active = snapshot.items.filter((item) => item.enabled);
      const counts = { ready: 0, login_required: 0, offline: 0, blocked: 0, checking: 0, pending: 0 };
      if (snapshot.masterEnabled) {
        for (const item of active) {
          if (Object.prototype.hasOwnProperty.call(counts, item.status)) counts[item.status] += 1;
        }
      }
      let tone = 'idle';
      if (snapshot.masterEnabled && active.length > 0) {
        if (counts.checking > 0) tone = 'checking';
        else if (counts.pending > 0) tone = 'idle';
        else if (counts.offline > 0 || counts.blocked > 0 || counts.login_required > 0) tone = 'partial';
        else if (counts.ready === active.length) tone = 'good';
      }
      return {
        tone, counts, activeCount: active.length, total: snapshot.items.length,
        masterEnabled: snapshot.masterEnabled, loaded: snapshot.loaded, error: snapshot.error,
        busy: snapshot.busy, meta: snapshot.meta,
      };
    }
    function badgeColorVar(tone) {
      if (tone === 'good') return 'var(--dsw-alias-state-success-primary)';
      if (tone === 'partial') return 'var(--dsw-alias-state-warn-primary)';
      if (tone === 'checking') return 'var(--dsw-alias-brand-primary)';
      return 'var(--dsw-alias-state-idle-primary)';
    }
    function statusMeta(t, status) {
      switch (status) {
        case 'ready': return { label: t('stateReady'), note: t('detailReady'), tone: 'good' };
        case 'login_required': return { label: t('stateLogin'), note: t('detailLogin'), tone: 'warn' };
        case 'offline': return { label: t('stateOffline'), note: t('detailOffline'), tone: 'bad' };
        case 'blocked': return { label: t('stateBlocked'), note: t('detailBlocked'), tone: 'warn' };
        case 'disabled': return { label: t('stateDisabled'), note: t('detailDisabled'), tone: 'idle' };
        case 'paused': return { label: t('statePaused'), note: t('detailPaused'), tone: 'idle' };
        case 'pending': return { label: t('statePending'), note: t('detailPending'), tone: 'idle' };
        default: return { label: t('stateChecking'), note: t('detailChecking'), tone: 'checking' };
      }
    }

    // ---------------------------------------------------------------------
    // Icons: original line drawings; the brand mark also matches ./icon.svg.
    // ---------------------------------------------------------------------
    function BrandMark({ size = 30 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 36 36', fill: 'none', 'aria-hidden': true },
        h('defs', null,
          h('linearGradient', {
            id: 'rh_brand_gradient', x1: '6', y1: '5', x2: '30', y2: '31', gradientUnits: 'userSpaceOnUse',
          },
            h('stop', { stopColor: '#2F6FED' }),
            h('stop', { offset: '1', stopColor: '#1B9A8A' }),
          ),
        ),
        h('circle', { cx: 15.5, cy: 15.5, r: 10.2, stroke: 'url(#rh_brand_gradient)', strokeWidth: 2.8 }),
        h('path', { d: 'M23.4 23.4L31 31', stroke: 'url(#rh_brand_gradient)', strokeWidth: 3.4, strokeLinecap: 'round' }),
        h('path', { d: 'M10.4 11.6H20.6', stroke: '#2F6FED', strokeWidth: 2.2, strokeLinecap: 'round' }),
        h('path', { d: 'M10.4 15.5H18.4', stroke: '#1B9A8A', strokeWidth: 2.2, strokeLinecap: 'round' }),
        h('path', { d: 'M10.4 19.4H15.6', stroke: '#2F6FED', strokeWidth: 2.2, strokeLinecap: 'round', opacity: 0.78 }),
      );
    }

    function SidebarIcon({ size = 16, t }) {
      const snapshot = useSourceState();
      const summary = summarizeSourceState(snapshot);
      let tooltip = t('nav');
      if (!snapshot.loaded) tooltip += ' · ' + t('statePending');
      else if (!snapshot.masterEnabled) tooltip += ' · ' + t('statePaused');
      else if (summary.counts.checking > 0) tooltip += ' · ' + t('stateChecking');
      else if (summary.counts.pending > 0) tooltip += ' · ' + t('statePending') + ' ' + summary.counts.pending;
      else tooltip += ' · ' + t('stateReady') + ' ' + summary.counts.ready + '/' + summary.activeCount;
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.85, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      },
        h('title', null, tooltip),
        h('circle', { cx: 10.5, cy: 10.5, r: 6.4 }),
        h('path', { d: 'M15.4 15.4L20.5 20.5' }),
        h('path', { d: 'M7.3 8.2h6.4M7.3 10.8h4.8M7.3 13.4h2.8' }),
        h('circle', {
          cx: 19.2, cy: 5.2, r: 3.1, fill: badgeColorVar(summary.tone),
          stroke: 'var(--dsw-alias-bg-base)', strokeWidth: 1.2,
        }),
      );
    }

    function Glyph({ name, size = 18 }) {
      const base = {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      };
      switch (name) {
        case 'search':
          return h('svg', base, h('circle', { cx: 11, cy: 11, r: 6.5 }), h('path', { d: 'M16 16l4.2 4.2' }));
        case 'route':
          return h('svg', base,
            h('circle', { cx: 6, cy: 6.5, r: 2.2 }),
            h('circle', { cx: 18, cy: 17.5, r: 2.2 }),
            h('path', { d: 'M8.2 6.5H12a3 3 0 013 3v2.5a3 3 0 003 3h0.8' }),
          );
        case 'chat':
          return h('svg', base,
            h('path', { d: 'M5 6.5A2.5 2.5 0 017.5 4h9A2.5 2.5 0 0119 6.5v6a2.5 2.5 0 01-2.5 2.5H11l-4.5 3v-3.3A2.5 2.5 0 015 12.5z' }),
            h('path', { d: 'M8.5 8.5h7M8.5 11.5h4.5' }),
          );
        case 'stack':
          return h('svg', base,
            h('rect', { x: 6.5, y: 4.5, width: 12, height: 15, rx: 2.4 }),
            h('path', { d: 'M9.5 9.5h6M9.5 13h4.5' }),
            h('path', { d: 'M4 8v9.5A2.5 2.5 0 006.5 20' }),
          );
        case 'book':
          return h('svg', base,
            h('path', { d: 'M12 6.6C10 5.1 7.5 4.8 5 5.3v12.2c2.5-.5 5-.1 7 1.3 2-1.4 4.5-1.8 7-1.3V5.3c-2.5-.5-5-.2-7 1.3z' }),
            h('path', { d: 'M12 6.6V18.8' }),
          );
        case 'refresh':
          return h('svg', base,
            h('path', { d: 'M19.5 12a7.5 7.5 0 11-2.2-5.3' }),
            h('path', { d: 'M19.5 4.5v4.2h-4.2' }),
          );
        case 'info':
          return h('svg', base,
            h('circle', { cx: 12, cy: 12, r: 8.5 }),
            h('path', { d: 'M12 11v5.2M12 7.7v.2' }),
          );
        case 'spark':
          return h('svg', base, h('path', { d: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z' }));
        case 'window':
          return h('svg', base,
            h('rect', { x: 4, y: 5, width: 16, height: 14, rx: 2.5 }),
            h('path', { d: 'M4 9.2h16' }),
            h('path', { d: 'M8 13h4M8 16h6' }),
          );
        default:
          return h('svg', base, h('circle', { cx: 12, cy: 12, r: 8 }));
      }
    }

    // ---------------------------------------------------------------------
    // Components
    // ---------------------------------------------------------------------
    function SwitchControl({ checked, onChange, label, disabled }) {
      return h('button', {
        type: 'button', role: 'switch', 'aria-checked': checked, 'aria-label': label,
        disabled: Boolean(disabled), onClick: () => onChange(!checked),
        className: 'rh-switch' + (checked ? ' rh-switchOn' : ''),
      }, h('span', { className: 'rh-switchThumb', 'aria-hidden': true }));
    }

    function Header({ t }) {
      return h('header', { className: 'rh-header' },
        h('div', { className: 'rh-brand' },
          h('span', { className: 'rh-logoBox' }, h(BrandMark, { size: 30 })),
          h('div', { className: 'rh-brandCopy' },
            h('h1', { className: 'rh-brandTitle', style: { margin: 0 } }, 'ResourceHub'),
            h('div', { className: 'rh-brandSub' }, t('brandSubtitle')),
          ),
        ),
        h('span', { className: 'rh-statusPill' },
          h('span', { className: 'rh-statusDot', 'aria-hidden': true }),
          t('probeStatusPill'),
        ),
      );
    }

    function MasterCard({ t, snapshot }) {
      const on = snapshot.masterEnabled;
      return h('section', { className: 'rh-masterCard' + (on ? ' rh-masterCardOn' : '') },
        h('div', { className: 'rh-masterLeft' },
          h('span', { className: 'rh-masterIcon' }, h(Glyph, { name: 'route', size: 20 })),
          h('div', { className: 'rh-masterCopy' },
            h('h2', { className: 'rh-masterTitle' }, t('masterTitle')),
            h('p', { className: 'rh-masterDesc' }, t('masterDesc')),
          ),
        ),
        h('div', { className: 'rh-masterControls' },
          h('span', { className: 'rh-masterState' }, t(on ? 'masterOn' : 'masterOff')),
          h(SwitchControl, {
            checked: on, onChange: toggleMasterSource, label: t('masterSwitchLabel'), disabled: snapshot.busy,
          }),
        ),
      );
    }

    function SourceRow({ t, item, snapshot }) {
      const status = getEffectiveStatus(snapshot, item);
      const meta = statusMeta(t, status);
      const checked = snapshot.masterEnabled && item.enabled;
      const showLatency = (status === 'ready' || status === 'login_required' || status === 'blocked') && typeof item.latencyMs === 'number';
      const off = status === 'disabled' || status === 'paused';
      return h('div', {
        className: 'rh-sourceRow' + (off ? ' rh-sourceRowOff' : ''),
        'data-source': item.id, 'data-status': status,
      },
        h('span', { className: 'rh-sourceIconBox' }, h(Glyph, { name: item.icon, size: 18 })),
        h('div', { className: 'rh-sourceMain' },
          h('div', { className: 'rh-sourceTitleRow' },
            h('h4', { className: 'rh-sourceName' }, item.name),
            h('span', { className: 'rh-sourceKind' }, t(item.kindKey)),
          ),
          h('p', { className: 'rh-sourceDesc' }, (item.roleKey ? t(item.roleKey) : item.roleText) + ' · ' + meta.note),
        ),
        h('div', { className: 'rh-sourceControls' },
          h('span', { className: 'rh-statusBadge rh-statusBadge-' + meta.tone },
            h('span', { className: 'rh-sdot rh-sdot-' + meta.tone, 'aria-hidden': true }),
            meta.label,
            showLatency ? h('span', { className: 'rh-latency' }, item.latencyMs + ' ms') : null,
          ),
          h(SwitchControl, {
            checked, disabled: !snapshot.masterEnabled || snapshot.busy,
            onChange: () => toggleSourceItem(item.id),
            label: t('toggleLabel') + ': ' + item.name,
          }),
        ),
      );
    }

    function ListHeader({ t, summary }) {
      const anyChecking = summary.masterEnabled && summary.counts.checking > 0;
      const busy = anyChecking || summary.busy;
      const pills = [];
      if (!summary.masterEnabled) {
        pills.push({ key: 'paused', tone: 'idle', label: t('statePaused') });
      } else {
        if (summary.counts.checking > 0) pills.push({ key: 'checking', tone: 'checking', label: t('stateChecking') + ' ' + summary.counts.checking });
        if (summary.counts.pending > 0) pills.push({ key: 'pending', tone: 'idle', label: t('statePending') + ' ' + summary.counts.pending });
        if (summary.counts.ready > 0) pills.push({ key: 'ready', tone: 'good', label: t('stateReady') + ' ' + summary.counts.ready });
        if (summary.counts.login_required > 0) pills.push({ key: 'login', tone: 'warn', label: t('stateLogin') + ' ' + summary.counts.login_required });
        if (summary.counts.blocked > 0) pills.push({ key: 'blocked', tone: 'warn', label: t('stateBlocked') + ' ' + summary.counts.blocked });
        if (summary.counts.offline > 0) pills.push({ key: 'offline', tone: 'bad', label: t('stateOffline') + ' ' + summary.counts.offline });
        if (summary.activeCount === 0) pills.push({ key: 'none', tone: 'idle', label: t('noActiveSources') });
      }
      const shownActive = summary.masterEnabled ? summary.activeCount : 0;
      return h('div', { className: 'rh-listHeader' },
        h('div', { className: 'rh-listTitleWrap' },
          h('h2', { className: 'rh-listTitle' }, t('sourcesTitle')),
          h('span', { className: 'rh-listMeta' }, t('summaryEnabled') + ' ' + shownActive + '/' + summary.total),
          summary.meta.catalogTotal ? h('span', { className: 'rh-listMeta' }, t('catalogLabel') + ' ' + summary.meta.catalogTotal) : null,
        ),
        h('div', { className: 'rh-listControls' },
          h('div', { className: 'rh-summaryPills', 'aria-live': 'polite' },
            pills.map((pill) => h('span', { key: pill.key, className: 'rh-summaryPill' },
              h('span', { className: 'rh-sdot rh-sdot-' + pill.tone, 'aria-hidden': true }),
              pill.label,
            )),
          ),
          h('button', {
            type: 'button', className: 'rh-refreshBtn', disabled: !summary.masterEnabled || busy,
            onClick: refreshAllSources,
          },
            h(Glyph, { name: 'refresh', size: 14 }),
            busy ? t('checkingShort') : t('refresh'),
          ),
        ),
      );
    }

    function ResourceHubPage({ t, locale }) {
      const snapshot = useSourceState();
      const summary = summarizeSourceState(snapshot);
      const [, refreshLocale] = useState(0);
      const anyChecking = summary.masterEnabled && summary.counts.checking > 0;
      const working = anyChecking || summary.busy;

      useEffect(() => {
        if (!getSourceState().loaded) void loadSources();
      }, []);

      useEffect(() => {
        if (!locale || typeof locale.subscribe !== 'function') return undefined;
        return locale.subscribe(() => refreshLocale((value) => value + 1));
      }, [locale]);

      return h('div', { className: 'rh-root' },
        h('style', null, CSS),
        h('div', { className: 'rh-shell' },
          h(Header, { t }),
          h(MasterCard, { t, snapshot }),
          h(ListHeader, { t, summary }),
          working ? h('div', {
            className: 'rh-checkProgress', role: 'progressbar', 'aria-label': t('stateChecking'),
          }, h('span', { className: 'rh-checkProgressBar' })) : null,
          snapshot.error ? h('div', { className: 'rh-errorNote', role: 'alert' },
            h('span', null, t('loadError') + ' (' + snapshot.error + ')'),
            h('button', { type: 'button', className: 'rh-refreshBtn', onClick: () => { void loadSources(); } },
              h(Glyph, { name: 'refresh', size: 14 }), t('refresh')),
          ) : null,
          h('div', { className: 'rh-groups' },
            snapshot.items.length > 0 ? h('div', { className: 'rh-groupCard' },
              snapshot.items.map((item) => h(SourceRow, { key: item.id, t, item, snapshot })),
            ) : null,
          ),
          h('div', { className: 'rh-usageNote' },
            h(Glyph, { name: 'chat', size: 16 }),
            h('p', null, t('usageNote')),
          ),
        ),
      );
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'resourcehub: locale dictionaries');
        ctx.effect(() => () => disposeSourceClient(), 'resourcehub: clear source status poll timer');
        void loadSources();
        const t = ctx.locale.bind(NS);

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: PANEL_ID, locale: NS,
        }, () => h(ResourceHubPage, { t, locale: ctx.locale })));

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: SIDEBAR_ORDER,
          label: () => t('nav'), locale: NS,
        }, (ownerProps = {}) => h(SidebarIcon, { size: ownerProps.size || 16, t })));
      },
    };
  },
});
