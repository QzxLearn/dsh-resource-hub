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
      forumLogin: '登录 CS.RIN.RU',
      forumVerified: 'CS.RIN.RU 登录已验证，可以继续查询。',
      forumPaused: '请在右侧完成登录，验证通过后会自动继续查询。',
      forumManual: '请在右侧登录 CS.RIN.RU。',
      loginCheck: '检查登录状态',
      loginLocal: '检查本地账密',
      loginAuto: '使用已保存的账密登录',
      loginManual: '等待你登录',
      loginSearch: '查询资源',
      loginNeeded: '未登录',
      loginApproved: '已登录',
      loginTryManual: '未能自动登录，请在右侧完成验证或更新账密。',
      cancelLogin: '取消等待',
      accountFile: '本地加密文件',
      accountEnv: '环境变量提供的加密凭证 · 只读',
      accountMissing: '本地保存位置 · 尚未创建',
      accountHint: '也可以在这里保存账密，方便下次自动登录。',
      accountManage: '管理本地账密',
      accountView: '查看本地账密',
      accountChange: '更新账密',
      accountSave: '保存并允许自动登录',
      accountFill: '保存并填入右侧',
      accountSaved: '已加密保存',
      accountFilled: '已填入，请在右侧确认登录。',
      accountManual: '未自动填入，请在右侧手动填写。',
      accountRemove: '删除账密',
      accountConfirm: '确认删除本地账密？这不会退出已有的论坛会话。',
      accountError: '无法读写本地账密。可手动登录，或在原 DSH 桌面配置中查看文件。',
      accountHide: '隐藏',
      accountClose: '收起',
      accountName: '论坛用户名',
      accountPassword: '论坛密码',
      nav: '资源搜索',
      brandSubtitle: '资源站连接与登录状态',
      probeStatusPill: '实时探测 · 本机直连',
      masterTitle: '资源搜索总开关',
      masterDesc: '开启后自动检查站点状态。用每行右侧的开关选择对话检索的来源。关闭总开关会暂停检查和检索。',
      masterOn: '已启用',
      masterOff: '已暂停',
      masterSwitchLabel: '启用资源搜索',
      sourcesTitle: '常用资源站点',
      refresh: '重新检查',
      checkingShort: '检查中…',
      loginOpen: '登录',
      loginOpening: '正在打开…',
      loginWaiting: '等待登录…',
      loginHint: '在 DSH 右侧浏览器登录，完成后自动验证',
      loginUnavailable: '请先在 DSH 桌面端打开一个会话，并启用右侧浏览器。',
      loginTimeout: '登录等待已结束，请重试。',
      loginFailed: '暂时无法验证登录，请重试。',
      tailTitle: '更多资源站点',
      tailHint: '每页 10 个 · 按需检查 · 默认关闭',
      tailCollapse: '收起长尾站点',
      tailLoading: '正在读取目录…',
      tailLoadError: '当前页加载失败，请重试。',
      tailLoadErrorCached: '当前页刷新失败，下面显示的是上次缓存状态。',
      tailRetry: '重试',
      tailEmpty: '暂无更多站点',
      tailPageLabel: '长尾站点页码',
      tailPrev: '上一页',
      tailNext: '下一页',
      tailFootnote: '开关仅控制对话检索。展开或翻页时检查当前页，检查结果保留 10 分钟。',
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
      detailLogin: '在 DSH 内置浏览器登录后自动验证',
      detailLoginVerified: '登录已验证，可返回内容',
      detailLoginInvalid: '已保存的登录态未通过验证或已过期，请重新登录',
      detailLoginChallenge: '站点安全校验未通过，请重新检查或更新登录态',
      detailOffline: '连接失败、超时或服务不可用，暂时取不到内容',
      detailBlocked: '站点返回人机校验或访问限制，插件无法直接读取；仍可作为搜索入口',
      detailDisabled: '对话检索不会查询这个站点',
      detailPaused: '总开关已关闭，所有站点暂停检索',
      detailChecking: '正在检查连通性与登录态…',
      detailPending: '尚未检查；开启总开关后自动探测',
      toggleLabel: '检索时启用',
      loadError: '无法读取插件状态，请确认插件已启用后重试。',
      usageNote: '对话检索只使用已开启的站点。点击「登录」后，在 DSH 右侧浏览器完成登录，验证通过后会自动更新状态。',
    };

    const en = {
      forumLogin: 'Sign in to CS.RIN.RU',
      forumVerified: 'CS.RIN.RU sign-in verified. You can retry your search.',
      forumPaused: 'Search paused. Sign in to CS.RIN.RU on the right to resume automatically.',
      forumManual: 'Sign in to CS.RIN.RU on the right.',
      loginCheck: 'Check session',
      loginLocal: 'Check local login',
      loginAuto: 'Signing in with saved login',
      loginManual: 'Waiting for sign-in',
      loginSearch: 'Search resources',
      loginNeeded: 'Signed out',
      loginApproved: 'Signed in',
      loginTryManual: 'Automatic sign-in failed. Complete verification on the right or update your login.',
      cancelLogin: 'Cancel wait',
      accountFile: 'Local encrypted file',
      accountEnv: 'Encrypted login from environment · Read-only',
      accountMissing: 'Created when saved',
      accountHint: 'Saving allows one automatic sign-in next time. You can also sign in on the right without saving.',
      accountManage: 'Manage local login',
      accountView: 'View local login',
      accountChange: 'Update login',
      accountSave: 'Save and allow automatic sign-in',
      accountFill: 'Save and fill on the right',
      accountSaved: 'Saved locally with encryption',
      accountFilled: 'Filled. Confirm sign-in on the right.',
      accountManual: 'Could not fill. Enter your login on the right.',
      accountRemove: 'Delete login',
      accountConfirm: 'Delete your saved login? This keeps your active forum session.',
      accountError: 'Cannot access the account file. Sign in manually or use the original DSH Desktop profile.',
      accountHide: 'Hide',
      accountClose: 'Close',
      accountName: 'Forum username',
      accountPassword: 'Forum password',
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
      loginOpen: 'Sign in',
      loginOpening: 'Opening…',
      loginWaiting: 'Waiting…',
      loginHint: 'Use the DSH sidebar to sign in. Verification is automatic.',
      loginUnavailable: 'Open a conversation in DSH Desktop with the sidebar browser enabled.',
      loginTimeout: 'Sign-in timed out. Try again.',
      loginFailed: 'Unable to verify sign-in. Try again.',
      tailTitle: 'More resource sites',
      tailHint: '10 per page · Checked on demand · Off by default',
      tailCollapse: 'Collapse long-tail sites',
      tailLoading: 'Loading site list…',
      tailLoadError: 'This page could not be loaded. Please retry.',
      tailLoadErrorCached: 'Refreshing this page failed; showing the last cached statuses below.',
      tailRetry: 'Retry',
      tailEmpty: 'No more sites',
      tailPageLabel: 'Long-tail site pages',
      tailPrev: 'Previous',
      tailNext: 'Next',
      tailFootnote: 'Switches control chat searches. Each page is checked when opened and cached for 10 minutes.',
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
      detailLogin: 'Sign in using the DSH sidebar browser for automatic verification',
      detailLoginVerified: 'Signed in and available',
      detailLoginInvalid: 'The saved login session is invalid or expired; sign in again',
      detailLoginChallenge: 'The site security check did not pass; check again or update the login session',
      detailOffline: 'Connection failed, timed out or the service is unavailable',
      detailBlocked: 'The site returned a bot check or access limit; it is still available as a search entry',
      detailDisabled: 'Chat searches will not query this site',
      detailPaused: 'Master switch is off; every site is paused',
      detailChecking: 'Checking connectivity and login state…',
      detailPending: 'Not checked yet; turn on the master switch to probe automatically',
      toggleLabel: 'Use in chat searches',
      loadError: 'Could not read plugin status. Confirm the plugin is enabled and retry.',
      usageNote: 'Chat uses enabled sites only. Click “Sign in” to open the DSH sidebar browser. The status updates automatically after verification.',
    };

    const CSS = `
.rh-root {
  --rh-primary: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3568d4));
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
:where(.rh-root) button { font-family: inherit; color: inherit; }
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
  background: color-mix(in srgb, var(--rh-muted) 30%, var(--rh-surface2)); cursor: pointer;
  appearance: none; transition: background-color .16s ease, border-color .16s ease;
}
.rh-switchThumb {
  display: block; width: 18px; height: 18px; border-radius: 50%;
  background: #fff; border: 1px solid transparent;
  box-shadow: 0 1px 2px color-mix(in srgb, var(--rh-text) 12%, transparent);
  transition: transform .16s ease, background-color .16s ease, border-color .16s ease;
}
.rh-switch[aria-checked="true"] {
  background: var(--rh-primary); border-color: var(--rh-primary);
}
.rh-switch[aria-checked="true"] .rh-switchThumb {
  transform: translateX(16px);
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
.rh-sourceItem + .rh-sourceItem { border-top: 1px solid var(--rh-border); }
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
.rh-loginBtn {
  display: inline-flex; align-items: center; justify-content: center; padding: 6px 11px;
  border: 1px solid color-mix(in srgb, var(--rh-primary) 34%, var(--rh-border));
  border-radius: 9px; background: color-mix(in srgb, var(--rh-primary) 7%, var(--rh-surface));
  color: var(--rh-primary); font-size: 12px; line-height: 1.45; font-weight: 600; cursor: pointer;
  transition: background-color .15s ease, border-color .15s ease;
}
.rh-loginBtn:hover:not(:disabled) {
  background: color-mix(in srgb, var(--rh-primary) 13%, var(--rh-surface));
  border-color: color-mix(in srgb, var(--rh-primary) 52%, var(--rh-border));
}
.rh-loginBtn:disabled { opacity: .55; cursor: default; }
.rh-loginBtn:focus-visible { outline: 2px solid var(--rh-primary); outline-offset: 2px; }
.rh-loginError { color: var(--rh-error); }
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

/* Long-tail sites: expandable, lazily probed pages */
.rh-tailSection { margin-top: 16px; }
.rh-tailToggle {
  width: 100%; display: flex; align-items: center; gap: 8px 12px; flex-wrap: wrap;
  padding: 13px 16px; border: 1px solid var(--rh-border); border-radius: 16px;
  background: var(--rh-surface); color: var(--rh-text); cursor: pointer; text-align: left;
  font: inherit; transition: background-color .15s ease, border-color .15s ease;
}
.rh-tailToggle:hover { background: color-mix(in srgb, var(--rh-surface2) 48%, var(--rh-surface)); border-color: var(--rh-border-strong); }
.rh-tailToggle:focus-visible { outline: 2px solid var(--rh-primary); outline-offset: 1px; }
.rh-tailTitle { font-size: 13.5px; line-height: 1.45; font-weight: 650; color: var(--rh-text); }
.rh-tailHint { color: var(--rh-muted); font-size: 11.5px; line-height: 1.5; }
.rh-tailChevron { margin-left: auto; color: var(--rh-muted); font-size: 14px; line-height: 1; }
.rh-tailPanel {
  margin-top: 8px; border: 1px solid var(--rh-border); border-radius: 16px;
  background: var(--rh-surface); overflow: hidden;
}
.rh-tailLoading, .rh-tailError, .rh-tailFootnote {
  margin: 0; padding: 11px 16px; color: var(--rh-muted); font-size: 12px; line-height: 1.6;
}
.rh-tailLoading { display: flex; align-items: center; gap: 8px; color: var(--rh-primary); }
.rh-tailLoadingDot { width: 7px; height: 7px; border-radius: 50%; background: var(--rh-primary); animation: rh_pulse 1.1s ease-in-out infinite; }
.rh-tailError { color: var(--rh-error); display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.rh-tailFootnote { border-top: 1px dashed var(--rh-border); }
.rh-tailDomain {
  display: inline-flex; align-items: center; padding: 1px 6px; border-radius: 999px;
  background: var(--rh-surface2); border: 1px solid var(--rh-border); color: var(--rh-muted);
  font-size: 10.5px; line-height: 1.55; white-space: nowrap; max-width: 210px; overflow: hidden; text-overflow: ellipsis;
}
.rh-pagination {
  display: flex; align-items: center; justify-content: center; gap: 5px; flex-wrap: wrap;
  padding: 11px 14px; border-top: 1px solid var(--rh-border);
  background: color-mix(in srgb, var(--rh-surface2) 30%, var(--rh-surface));
}
.rh-pageBtn {
  min-width: 30px; height: 30px; padding: 0 8px; border: 1px solid var(--rh-border); border-radius: 8px;
  background: var(--rh-surface); color: var(--rh-muted); font: inherit; font-size: 12px; line-height: 1.4;
  cursor: pointer; transition: background-color .15s ease, border-color .15s ease, color .15s ease;
}
.rh-pageBtn:hover:not(:disabled) { border-color: var(--rh-border-strong); color: var(--rh-text); }
.rh-pageBtn[aria-current="page"] {
  color: var(--rh-primary); border-color: color-mix(in srgb, var(--rh-primary) 50%, var(--rh-border));
  background: color-mix(in srgb, var(--rh-primary) 10%, var(--rh-surface)); font-weight: 650;
}
.rh-pageBtn:disabled { opacity: .42; cursor: default; }
.rh-pageBtn:focus-visible { outline: 2px solid var(--rh-primary); outline-offset: 1px; }

@media (max-width: 700px) {
  .rh-shell { padding: 22px 16px 40px; }
  .rh-header { margin-bottom: 18px; }
  .rh-brandTitle { font-size: 21px; }
  .rh-masterCard { padding: 16px; }
  .rh-masterControls { width: 100%; justify-content: space-between; }
  .rh-listHeader { align-items: flex-start; }
  .rh-listControls { width: 100%; justify-content: space-between; }
  .rh-sourceRow { padding: 12px 13px; }
  .rh-sourceControls { width: 100%; justify-content: flex-end; margin-left: 0; flex-wrap: wrap; gap: 8px; }
  .rh-tailHint { flex-basis: 100%; order: 3; }
  .rh-usageNote { padding: 11px 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .rh-root *, .rh-root *::before, .rh-root *::after { transition: none !important; animation: none !important; }
}
`;

    // ---------------------------------------------------------------------
    // Host-backed source store. The client never probes third-party sites
    // directly: it reads statuses from the Host API and posts switch actions.
    const CLIENT_TAG = 'dsh-ui/0.6.0';
    const SOURCE_API = '/resource-hub/api/sources';
    const STATUS_TTL_MS = 10 * 60 * 1000;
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
    let disposed = false;
    let pollTimer = null;
    let loadPromise = null;
    let tailRequestSeq = 0;
    let snapshotRevision = 0;
    let sourceSnapshot = {
      loaded: false, busy: false, error: null, masterEnabled: false, items: [],
      meta: { checking: false, catalogTotal: 0, topTotal: 0 },
      logins: {}, tailExpanded: false, tailPage: 1, tailPages: {}, tailLoadingPage: null, tailError: null,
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
    function presentationFor(raw, tail = false) {
      const preset = PRESENTATION[raw.id] || {};
      const kindKeys = { software: 'kindSoftware', forum: 'kindForum', repack: 'kindRepack', fix: 'kindFix', torrent: 'kindIndex' };
      return {
        id: raw.id, name: raw.name || raw.id, domain: raw.domain || '',
        icon: preset.icon || raw.icon || 'stack',
        kindKey: preset.kindKey || kindKeys[raw.kind] || 'kindDirect',
        roleKey: preset.roleKey || null,
        roleText: raw.role || '', requiresLogin: Boolean(raw.requiresLogin),
        enabled: tail ? raw.enabled === true : raw.enabled !== false, status: raw.status || 'pending',
        latencyMs: typeof raw.latencyMs === 'number' ? raw.latencyMs : null,
        checkedAt: raw.checkedAt || null, detail: raw.detail || null,
        loginConfigured: raw.loginConfigured === true,
        credentialSource: raw.credentialSource || null,
        environmentConfigured: raw.environmentConfigured === true,
        loginReason: raw.loginReason || null,
        url: raw.url || '', loginUrl: raw.loginUrl || raw.url || '',
      };
    }
    function clearSourcePoll() {
      if (pollTimer !== null) clearTimeout(pollTimer);
      pollTimer = null;
    }
    function scheduleSourcePoll() {
      if (disposed || pollTimer !== null) return;
      pollTimer = setTimeout(() => { pollTimer = null; void loadSources(); }, 650);
    }
    function checkingTailPage() {
      const { masterEnabled, tailExpanded, tailPage, tailPages } = sourceSnapshot;
      return masterEnabled && tailExpanded && tailPages[tailPage]?.some((row) => row.status === 'checking') ? tailPage : null;
    }
    function syncSourcePoll() {
      if (sourceSnapshot.masterEnabled && (sourceSnapshot.meta.checking || checkingTailPage())) scheduleSourcePoll();
      else clearSourcePoll();
    }
    function applyHostSnapshot(payload, tailOnly = false) {
      if (!payload || !Array.isArray(payload.items)) throw new Error('invalid source snapshot');
      const next = { ...sourceSnapshot };
      if (!tailOnly) {
        const items = payload.items.map((item) => presentationFor(item));
        Object.assign(next, {
          loaded: true, busy: false, error: null, masterEnabled: payload.masterEnabled === true, items,
          meta: { ...next.meta, ...payload.meta, checking: items.some((item) => item.status === 'checking') },
        });
      }
      if (payload.tailPage && Array.isArray(payload.tailPage.items)) {
        next.tailPages = { ...next.tailPages, [payload.tailPage.page]: payload.tailPage.items.map((item) => presentationFor(item, true)) };
        if (next.tailPage === payload.tailPage.page) next.tailError = null;
      }
      emitSourceState(next);
      syncSourcePoll();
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
        const error = new Error(detail || ('HTTP ' + res.status));
        if (data?.error?.code) error.code = data.error.code;
        throw error;
      }
      return data;
    }
    function postJson(body, signal) {
      return fetchSourceJson({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
    }
    async function loadSources() {
      if (sourceSnapshot.busy || disposed) return;
      if (loadPromise) return loadPromise;
      const revision = snapshotRevision;
      const page = checkingTailPage();
      loadPromise = (async () => {
        try {
          const payload = await (page ? postJson({ action: 'tail-status', page }) : fetchSourceJson());
          if (revision === snapshotRevision) applyHostSnapshot(payload);
        } catch (error) {
          if (revision !== snapshotRevision) return;
          clearSourcePoll();
          emitSourceState({ ...sourceSnapshot, loaded: true, busy: false, error: error?.message || 'load failed' });
        } finally {
          loadPromise = null;
          if (revision !== snapshotRevision) syncSourcePoll();
        }
      })();
      return loadPromise;
    }
    async function postSourceAction(body) {
      snapshotRevision++;
      clearSourcePoll();
      emitSourceState({ ...sourceSnapshot, busy: true, error: null });
      try {
        const payload = await postJson(body);
        snapshotRevision++;
        applyHostSnapshot(payload);
        return payload;
      } catch (error) {
        emitSourceState({ ...sourceSnapshot, busy: false, error: error?.message || 'request failed' });
        syncSourcePoll();
        return null;
      }
    }
    async function toggleMasterSource(enabled) {
      if (sourceSnapshot.busy) return undefined;
      if (!enabled) {
        tailRequestSeq++;
        for (const [id, session] of sessions) {
          if (sourceSnapshot.logins[id]) session.controller.abort();
        }
      }
      const payload = await postSourceAction({ action: 'toggle-master', enabled: Boolean(enabled) });
      if (!payload?.masterEnabled) {
        emitSourceState({ ...sourceSnapshot, tailLoadingPage: null, tailError: null });
        return payload;
      }
      if (sourceSnapshot.tailExpanded) {
        void loadTailPage(sourceSnapshot.tailPage, { force: false });
      }
      return payload;
    }
    function toggleSourceItem(id) {
      const item = sourceSnapshot.items.find((entry) => entry.id === id)
        || sourceSnapshot.tailPages[sourceSnapshot.tailPage]?.find((entry) => entry.id === id);
      if (!item || !sourceSnapshot.masterEnabled || sourceSnapshot.busy) return undefined;
      if (item.enabled && sourceSnapshot.logins[id]) sessions.get(id)?.controller.abort();
      return postSourceAction({ action: 'toggle-source', id, enabled: !item.enabled });
    }
    async function refreshAllSources() {
      if (!sourceSnapshot.masterEnabled || sourceSnapshot.busy) return undefined;
      const page = sourceSnapshot.tailPage;
      const refreshTail = sourceSnapshot.tailExpanded;
      const payload = await postSourceAction({ action: 'refresh' });
      if (refreshTail && payload?.masterEnabled) await loadTailPage(page, { force: true });
      return payload;
    }
    function tailPageNeedsLoad(page) {
      const cached = sourceSnapshot.tailPages?.[page];
      if (!cached) return true;
      if (!sourceSnapshot.masterEnabled) return false;
      return cached.some((item) => {
        if (item.status === 'pending' || item.status === 'checking') return true;
        if (!item.checkedAt) return true;
        const checked = Date.parse(item.checkedAt);
        return !Number.isFinite(checked) || Date.now() - checked > STATUS_TTL_MS;
      });
    }
    async function loadTailPage(page, { force = false } = {}) {
      const number = Number(page) || 1;
      if (sourceSnapshot.tailLoadingPage === number) return undefined;
      const requestId = ++tailRequestSeq;
      emitSourceState({ ...sourceSnapshot, tailLoadingPage: number, tailError: null });
      try {
        const payload = await postJson({ action: 'load-tail-page', page: number, force });
        if (requestId !== tailRequestSeq) return payload;
        snapshotRevision++;
        applyHostSnapshot(payload, true);
        emitSourceState({ ...sourceSnapshot, tailLoadingPage: null, tailError: null });
        return payload;
      } catch (error) {
        const current = sourceSnapshot;
        emitSourceState({
          ...current,
          tailLoadingPage: requestId === tailRequestSeq ? null : current.tailLoadingPage,
          tailError: requestId === tailRequestSeq ? (error?.message || 'tail load failed') : current.tailError,
        });
        return null;
      }
    }
    function toggleTailExpanded() {
      const expanded = !sourceSnapshot.tailExpanded;
      emitSourceState({ ...sourceSnapshot, tailExpanded: expanded, tailError: null });
      syncSourcePoll();
      if (expanded) {
        const page = sourceSnapshot.tailPage;
        if (tailPageNeedsLoad(page)) void loadTailPage(page);
      }
    }
    function goToTailPage(page) {
      const totalPages = Math.max(1, Math.ceil((sourceSnapshot.meta?.tailTotal || 0) / (sourceSnapshot.meta?.tailPageSize || 10)));
      const number = Math.max(1, Math.min(Number(page) || 1, totalPages));
      emitSourceState({ ...sourceSnapshot, tailPage: number, tailError: null });
      syncSourcePoll();
      if (tailPageNeedsLoad(number)) void loadTailPage(number);
    }
    function reloadTailPage() {
      if (sourceSnapshot.tailLoadingPage !== null) return undefined;
      return loadTailPage(sourceSnapshot.tailPage);
    }
    // Sidebar login lives outside the React row because opening the browser
    // unmounts the global panel. Returning to it reuses the same pending state.
    let clientContext;
    const sessions = new Map();
    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    function showLoginState(id, value) {
      emitSourceState({ ...sourceSnapshot, logins: { ...sourceSnapshot.logins, [id]: value } });
    }

    // Only the trusted DSH renderer has the key. HTTP, tool results and
    // snapshots never carry usernames, passwords or key material.
    async function accountKey(create) {
      const candidate = create && await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      return new Promise((resolve, reject) => {
        const open = indexedDB.open('resourcehub-local', 1);
        open.onupgradeneeded = () => open.result.createObjectStore('keys');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction('keys', create ? 'readwrite' : 'readonly');
          const store = tx.objectStore('keys');
          const read = store.get('csrin');
          read.onsuccess = () => {
            if (!read.result && candidate) store.add(candidate, 'csrin');
          };
          tx.onabort = () => reject(tx.error);
          tx.oncomplete = () => {
            const key = read.result || candidate;
            if (key) resolve(key);
            else reject(new Error('account key unavailable'));
          };
          db.close();
        };
      });
    }

    const toBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
    const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
    const accountCipher = (iv) => ({
      name: 'AES-GCM', iv, additionalData: new TextEncoder().encode('resourcehub:csrin:v1'),
    });
    function accountStatus({ file, saved, environment }, notice) {
      emitSourceState({ ...sourceSnapshot, account: { file, saved, environment, notice } });
    }
    async function loadAccountInfo() {
      try {
        const info = await postJson({ action: 'sidebar-account-info' });
        if (!disposed) accountStatus(info);
        return info;
      } catch { accountStatus({}, 'accountError'); }
    }
    async function saveAccount(username, password) {
      const key = await accountKey(true);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const bytes = new TextEncoder().encode(JSON.stringify({ username, password }));
      const data = await crypto.subtle.encrypt(accountCipher(iv), key, bytes);
      const record = { version: 1, iv: toBase64(iv), data: toBase64(data) };
      const info = await postJson({ action: 'sidebar-account-save', record });
      accountStatus(info, 'accountSaved');
    }
    async function readAccount(signal) {
      const { record } = await postJson({ action: 'sidebar-account-read' }, signal);
      if (!record) return null;
      const key = await accountKey(false);
      const bytes = await crypto.subtle.decrypt(accountCipher(fromBase64(record.iv)), key, fromBase64(record.data));
      const account = JSON.parse(new TextDecoder().decode(bytes));
      if (typeof account.username !== 'string' || typeof account.password !== 'string') throw new Error('invalid account');
      return account;
    }

    // Recheck the live document AND form target in the browser itself.
    // Automatic submission is reserved for an explicitly saved account.
    function forumForm(account, replace, submit) {
      const valid = (url) => url.origin === 'https://cs.rin.ru' && url.pathname === '/forum/ucp.php'
        && url.searchParams.get('mode') === 'login';
      if (!valid(new URL(location.href))) return false;
      const form = document.querySelector('form#login, form[action*="mode=login"]');
      if (!form || form.method.toLowerCase() !== 'post' || !valid(new URL(form.action, location.href))) return false;
      const user = form.querySelector('input[name="username"]');
      const pass = form.querySelector('input[name="password"][type="password"]');
      if (!user || !pass || user.form !== form || pass.form !== form) return false;
      const button = form.querySelector('input[type="submit"][name="login"],button[name="login"]');
      if (submit && (!button || button.disabled || button.form !== form || button.hasAttribute('formaction')
        || button.hasAttribute('formmethod') || button.hasAttribute('formtarget')
        || document.querySelector('.error, #captcha, [name="confirm_code"], input[autocomplete="one-time-code"], iframe[src*="captcha"], [class*="captcha" i]'))) return false;
      if (!account) return true;
      if (!replace && (user.value || pass.value)) return false;
      user.value = account.username;
      pass.value = account.password;
      if (submit) form.requestSubmit(button);
      return true;
    }

    function useForumForm(view, account, { replace = false, submit = false } = {}) {
      const url = new URL(view.getURL());
      if (url.origin !== 'https://cs.rin.ru' || url.pathname !== '/forum/ucp.php' || url.searchParams.get('mode') !== 'login') return false;
      return view.executeJavaScript('(' + forumForm.toString() + ')(' + JSON.stringify(account) + ',' + replace + ',' + submit + ')');
    }
    async function fillAccount(session, replace = false) {
      const { signal, view } = session;
      const active = () => !signal.aborted && view?.isConnected && sessions.get('csrin') === session
        && session.sidebar.mounted.getSnapshot() === session.sessionId && session.sidebar.active()?.id === session.tabId
        && new URL(view.getURL()).origin === 'https://cs.rin.ru' && !session.connected;
      try {
        if (!active()) return;
        if (!await useForumForm(view, null) || !active()) return;
        session.fillAttempted = true;
        const account = await readAccount(signal);
        if (!account || !active()) return;
        const filled = await useForumForm(view, account, { replace });
        accountStatus(sourceSnapshot.account || {}, filled ? 'accountFilled' : 'accountManual');
      } catch {
        if (!signal.aborted && session.fillAttempted) accountStatus(sourceSnapshot.account || {}, 'accountError');
      }
    }

    // Runs only in the site the user opened. The browser supplies its own
    // cookies, including HttpOnly. Never pass form values, cookies or HTML to DSH.
    async function siteRequest({ origin, home, kind, term }) {
      if (location.origin !== origin || location.protocol !== 'https:') return { status: 'waiting' };
      const csrin = origin === 'https://cs.rin.ru';
      function signedIn(doc) {
        const logout = csrin ? 'a[href*="ucp.php?"][href*="mode=logout"]'
          : 'a[href*="logout" i],a[href*="signout" i],a[href*="sign-out" i],form[action*="logout" i]';
        return !!doc.querySelector(logout) && !doc.querySelector('form[action*="login" i] input[type="password"]');
      }
      if (kind === 'watch' && !signedIn(document)) return { status: 'waiting' };
      const url = new URL(home, origin);
      const searching = kind === 'search' || kind === 'forum';
      if (searching) {
        if (!csrin) return { status: 'unavailable' };
        if (document.querySelector('form[action*="login" i] input[type="password"]')) return { status: 'guest' };
        url.pathname = '/forum/search.php';
        url.searchParams.set('keywords', term);
        if (kind === 'forum') {
          url.searchParams.set('sr', 'topics');
          url.searchParams.set('sf', 'titleonly');
        }
      }
      async function read(target) {
        if (target.origin !== origin) return { status: 'unavailable' };
        const response = await fetch(target.href, {
          credentials: 'same-origin', mode: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) return { status: [401, 403, 407].includes(response.status) ? 'guest' : 'unavailable' };
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
        if (!signedIn(doc)) return { status: 'guest' };
        return { status: 'ready', doc };
      }
      const { doc, status } = await read(url);
      if (!doc || !searching) return { status };
      const topics = [];
      for (const link of doc.querySelectorAll('p.topictitle a[href*="viewtopic.php"], a.topictitle[href*="viewtopic.php"]')) {
        let target;
        try { target = new URL(link.getAttribute('href'), url); } catch { continue; }
        const id = target.searchParams.get('t');
        if (target.origin !== origin || target.pathname !== '/forum/viewtopic.php' ||
          !/^\d{1,16}$/.test(id) || topics.some((row) => row.id === id)) continue;
        topics.push({ id, title: link.textContent.trim().slice(0, 180) });
        if (topics.length === 12) break;
      }
      if (!topics.length && (doc.querySelector('.error') ||
        /too (?:many|soon)|cannot (?:use|make another) search|try again|please wait/i.test(doc.body?.textContent || ''))) {
        return { status: 'unavailable' };
      }
      if (kind === 'forum') {
        const phrase = term.toLowerCase();
        const matches = (row) => Number(row.title.toLowerCase().includes(phrase));
        topics.sort((a, b) => matches(b) - matches(a));
        // Only follow canonical topic IDs. Never submit arbitrary links from forum HTML.
        for (const topic of topics.slice(0, 2)) {
          const page = await read(new URL('/forum/viewtopic.php?t=' + topic.id, origin)).catch(() => null);
          if (page?.status === 'guest') return { status: 'guest' };
          if (!page?.doc) continue;
          const posts = [];
          for (const post of page.doc.querySelectorAll('.postbody')) {
            const body = post.querySelector('.content') || post;
            for (const el of body.querySelectorAll('script, style, form, iframe, a, blockquote, .quote, .signature, .spoiler, [hidden]')) el.remove();
            const text = body.textContent.replace(/https?:\/\/\S+/gi, '').replace(/\s+/g, ' ').trim();
            if (text.length >= 24) posts.push(text.slice(0, posts.length ? 220 : 400));
            if (posts.length >= 3) break;
          }
          topic.excerpt = posts.join(' … ');
        }
      }
      return { status: 'ready', topics };
    }

    async function inBrowser(view, item, kind, term = '') {
      const site = new URL(item.url);
      if (site.protocol !== 'https:' || new URL(view.getURL()).origin !== site.origin) return null;
      const args = { origin: site.origin, home: item.id === 'csrin' ? '/forum/' : site.pathname, kind, term };
      const result = await view.executeJavaScript('(' + siteRequest.toString() + ')(' + JSON.stringify(args) + ')');
      if (new URL(view.getURL()).origin !== site.origin) return null;
      return result;
    }

    function workspaceFor(sessionId) {
      const list = clientContext.get('workspaces')?.list?.getSnapshot();
      if (list?.phase !== 'ready') return null;
      const workspace = list.items.find((entry) => entry.sessionIds.includes(sessionId));
      return workspace ? 'cwd:' + workspace.path : 'session:' + sessionId;
    }

    async function openLoginTab(session) {
      const { item, sidebar, layout, signal } = session;
      if (!window.dshDesktop?.browser || !sidebar?.openTab || !layout || new URL(item.loginUrl).origin !== new URL(item.url).origin) {
        throw new Error('loginUnavailable');
      }
      if (item.id === 'csrin' && item.loginUrl !== 'https://cs.rin.ru/forum/ucp.php?mode=login') throw new Error('loginUnavailable');
      // An active main panel suppresses the session's right sidebar.
      layout.selectPanel(null);
      // The shell commits the session layout before the next paint.
      await new Promise((resolve) => window.requestAnimationFrame(resolve));
      if (signal.aborted) return;
      const sessionId = sidebar.mounted.getSnapshot();
      if (!sessionId || (session.sessionId && sessionId !== session.sessionId)) throw new Error('loginUnavailable');
      const previous = sidebar.active()?.id;
      sidebar.openTab('browser', { params: { url: item.loginUrl } });
      const tab = sidebar.active();
      if (tab?.kind !== 'browser' || tab.id === previous) throw new Error('loginUnavailable');
      session.tabId = tab.id;
      session.sessionId = sessionId;
      const selector = '[data-sidebar-right-session="' + window.CSS.escape(sessionId) + '"] [data-sidebar-right-tab="' +
        window.CSS.escape(tab.id) + '"] webview[data-sidebar-browser-frame]';
      for (let i = 0; i < 100 && !signal.aborted; i++) {
        const view = document.querySelector(selector);
        if (view) {
          session.view = view;
          session.partition = view.getAttribute('partition');
          session.workspace = workspaceFor(sessionId);
          return;
        }
        await delay(100);
      }
      throw new Error('loginUnavailable');
    }

    // DSH keeps the workspace partition after a tab closes. A later check or
    // search can borrow a new guest only in the partition approved at login.
    async function runSessionRequest(session, { kind, term }) {
      const { item, view, signal, workspace, partition } = session;
      if (!['probe', 'search', 'forum'].includes(kind) || signal.aborted) return { status: 'unavailable' };
      if (view?.isConnected && new URL(view.getURL()).origin === new URL(item.url).origin) {
        return inBrowser(view, item, kind, term);
      }
      if (!workspace || !partition) return { status: 'guest' };
      return withGuest(session, item.url, (guest) => inBrowser(guest, item, kind, term));
    }

    async function withGuest(session, url, task) {
      const { workspace, signal } = session;
      const bridge = window.dshDesktop.browser;
      const reservation = await bridge.acquire(workspace);
      const guest = document.createElement('webview');
      let timer;
      try {
        if (signal.aborted || (session.partition && reservation.partition !== session.partition)) return { status: 'guest' };
        session.partition = reservation.partition;
        guest.setAttribute('partition', reservation.partition);
        guest.setAttribute('name', reservation.lease);
        guest.setAttribute('src', 'about:blank#' + reservation.lease);
        guest.hidden = true;
        await Promise.race([
          new Promise((resolve, reject) => {
            guest.addEventListener('dom-ready', () => {
              guest.loadURL(url).then(resolve, reject);
            }, { once: true });
            document.body.append(guest);
          }),
          new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), 5500); }),
        ]);
        if (signal.aborted) return { status: 'unavailable' };
        return await task(guest);
      } finally {
        clearTimeout(timer);
        guest.remove();
        await bridge.release(reservation.lease);
      }
    }

    // One normal forum form submission per user request, in the same DSH
    // workspace as the visible sidebar. Never retry a rejected password.
    async function trySavedLogin(session) {
      const { item, signal, sessionId, sidebar } = session;
      session.workspace = workspaceFor(sessionId);
      if (!session.workspace || !window.dshDesktop?.browser?.acquire ||
        item.loginUrl !== 'https://cs.rin.ru/forum/ucp.php?mode=login') return false;
      const active = () => !signal.aborted && sidebar.mounted.getSnapshot() === sessionId &&
        sessions.get('csrin') === session && sourceSnapshot.masterEnabled && sourceSnapshot.items.find((row) => row.id === 'csrin')?.enabled;
      if (!active()) return false;
      session.stage = 'loginAuto';
      showLoginState('csrin', 'opening');
      const result = await withGuest(session, item.loginUrl, async (view) => {
        const check = () => inBrowser(view, item, 'watch').catch(() => null);
        const initial = await check();
        if (initial?.status === 'ready') return initial;
        if (!active() || !await useForumForm(view, null, { submit: true })) return null;
        const account = await readAccount(signal);
        if (!account || !active()) return null;
        if (!await useForumForm(view, account, { submit: true })) return null;
        const deadline = Date.now() + 8000;
        while (active() && Date.now() < deadline) {
          await delay(400);
          if (!active()) break;
          const reply = await check();
          if (reply?.status === 'ready') return reply;
          if (reply?.status === 'guest') break;
        }
        return null;
      });
      return active() && result?.status === 'ready';
    }

    function sidebarMessage(session, action, fields = {}) {
      return postJson({ action, id: session.item.id, connection: session.connection, ...fields }, session.signal);
    }

    async function serveSession(session) {
      while (!session.signal.aborted) {
        const { closed, request } = await sidebarMessage(session, 'sidebar-poll');
        if (closed) break;
        if (!request) continue;
        const reply = await runSessionRequest(session, request).catch(() => null) || { status: 'unavailable' };
        await sidebarMessage(session, 'sidebar-result', {
          key: request.key, status: reply.status, topics: reply.topics,
        });
        if (reply.status === 'guest') break;
      }
    }

    function returnToPanel({ layout, sidebar, sessionId, tabId, fromChat }) {
      if (fromChat) return;
      if (layout?.panelInfo.getSnapshot().activePanelId !== null) return;
      if (!tabId || (sidebar.mounted.getSnapshot() === sessionId && sidebar.active()?.id === tabId)) {
        layout.selectPanel(PANEL_ID);
      }
    }

    async function startLogin(item, fromChat = false, sessionId, requestId) {
      const id = item.id;
      if (!sourceSnapshot.masterEnabled || (id === 'csrin' && !item.enabled)) return;
      const previous = sessions.get(id);
      if (previous) {
        if (!requestId) return;
        if (!previous.connected && !previous.signal.aborted && previous.sessionId === sessionId) {
          previous.requestId = requestId;
          showLoginState(id, sourceSnapshot.logins[id]);
          return;
        }
        previous.controller.abort();
      }
      const controller = new AbortController();
      const session = { item, fromChat, sessionId, requestId, controller, signal: controller.signal, connection: crypto.randomUUID(),
        sidebar: clientContext.get('sidebarRight'), layout: clientContext.get('layout') };
      sessions.set(id, session);
      session.stage = 'loginLocal';
      showLoginState(id, 'opening');
      const timeout = setTimeout(() => controller.abort('timeout'), 15 * 60 * 1000);
      let message = null;
      try {
        const info = id === 'csrin' && await loadAccountInfo();
        const automatic = info?.saved && requestId && !session.signal.aborted;
        const restored = automatic && await trySavedLogin(session).catch(() => false);
        if (session.signal.aborted) return;
        if (!restored) {
          session.autoFailed = Boolean(automatic);
          session.stage = 'loginManual';
          showLoginState(id, 'opening');
          await openLoginTab(session);
          if (session.view) showLoginState(id, 'waiting');
        }
        while (!session.signal.aborted && (restored || session.view?.isConnected)) {
          const start = Date.now();
          // Navigation can replace the document while the check is in flight.
          const check = restored ? { status: 'ready' } : await inBrowser(session.view, item, 'watch').catch(() => null);
          if (session.signal.aborted) break;
          if (id === 'csrin' && check?.status === 'waiting' && !session.fillAttempted && sourceSnapshot.account?.saved) {
            await fillAccount(session);
          }
          if (check?.status === 'ready') {
            session.verifying = true;
            const payload = await sidebarMessage(session, 'sidebar-connect', {
              status: 'ready', latencyMs: Date.now() - start, requestId: session.requestId,
            });
            clearTimeout(timeout);
            if (session.signal.aborted) break;
            session.connected = true;
            snapshotRevision++;
            applyHostSnapshot(payload);
            showLoginState(id, null);
            returnToPanel(session);
            await serveSession(session);
            break;
          }
          await delay(check && check.status !== 'waiting' ? 5000 : 950);
        }
      } catch (error) {
        if (!session.connected && !session.signal.aborted) {
          message = error?.message === 'loginUnavailable' ? 'loginUnavailable' : 'loginFailed';
          returnToPanel(session);
        }
      } finally {
        clearTimeout(timeout);
        if (!session.connected && session.requestId) {
          void postJson({ action: 'sidebar-login-cancel', requestId: session.requestId }).catch(() => {});
        }
        if (sessions.get(id) === session) {
          sessions.delete(id);
          showLoginState(id, session.signal.reason === 'timeout' ? 'loginTimeout' : message);
          if (session.connected && !session.signal.aborted) {
            const payload = await sidebarMessage(session, 'sidebar-close').catch(() => null);
            if (payload?.items) applyHostSnapshot(payload);
            else if (item.roleKey) void loadSources();
            else if (sourceSnapshot.tailExpanded) void reloadTailPage();
          }
        }
      }
    }

    async function watchForumRequests(sessionId, signal, setPhase) {
      let seen = null;
      let phase = null;
      while (!signal.aborted && !disposed) {
        try {
          const next = await postJson({ action: 'sidebar-login-watch', sessionId, seen, phase }, signal);
          if (signal.aborted || disposed) return;
          const { requestId } = next;
          phase = next.phase;
          setPhase(phase);
          if (requestId === seen) continue;
          const session = sessions.get('csrin');
          if (!requestId && seen && session?.requestId === seen && !session.verifying) session.controller.abort();
          seen = requestId;
          if (!requestId) continue;
          const item = sourceSnapshot.items.find((row) => row.id === 'csrin');
          if (!sourceSnapshot.masterEnabled || !item?.enabled || clientContext.get('sidebarRight')?.mounted.getSnapshot() !== sessionId) {
            await postJson({ action: 'sidebar-login-cancel', requestId });
            continue;
          }
          void startLogin(item, true, sessionId, requestId);
        } catch {
          if (!signal.aborted) await delay(2500);
        }
      }
    }
    function disposeSourceClient() {
      disposed = true;
      snapshotRevision++;
      clearSourcePoll();
      for (const session of sessions.values()) session.controller.abort();
      sessions.clear();
    }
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
    function statusMeta(t, status, item) {
      switch (status) {
        case 'ready': return {
          label: t('stateReady'),
          note: item?.loginReason === 'verified' ? t('detailLoginVerified') : t('detailReady'),
          tone: 'good',
        };
        case 'login_required': return {
          label: t('stateLogin'),
          note: item?.loginReason === 'invalid' ? t('detailLoginInvalid')
            : item?.loginReason === 'challenge_failed' ? t('detailLoginChallenge') : t('detailLogin'),
          tone: 'warn',
        };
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
    const accent = 'var(--dsw-alias-brand-primary, #3467D5)';
    const accountRow = { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: 13, minWidth: 0 };
    const accountButton = { font: 'inherit', color: 'inherit', background: 'transparent', cursor: 'pointer',
      border: '1px solid color-mix(in srgb,currentColor 18%,transparent)', borderRadius: 8, padding: '5px 10px' };
    const accountInput = { ...accountButton, cursor: 'text', flex: '1 1 120px', minWidth: 0, userSelect: 'text' };
    function localButton(label, onClick, disabled = false) {
      return h('button', { type: 'button', onClick, disabled, style: accountButton }, label);
    }

    function AccountManager({ t }) {
      const [open, setOpen] = useState(false);
      return h('details', { style: { margin: '0 16px 10px', fontSize: 13 },
        onToggle: (event) => setOpen(event.currentTarget.open) },
        h('summary', { style: { cursor: 'pointer', marginBottom: 6 } }, t('accountManage')),
        open ? h(AccountControls, { t }) : null,
      );
    }

    function FileLocation({ t, account }) {
      if (account?.environment) return h('div', null, t('accountEnv'), ' · ', h('code', null, 'RESOURCEHUB_CSRIN_CREDENTIALS'));
      if (!account?.file) return null;
      return h('div', { style: { display: 'grid', gap: 3, minWidth: 0, fontSize: 12,
        padding: '7px 10px', background: 'color-mix(in srgb,currentColor 4%,transparent)', borderRadius: 8 } },
        h('span', { style: { opacity: 0.7 } }, t(account.saved ? 'accountFile' : 'accountMissing')),
        h('code', { style: { userSelect: 'all', overflowWrap: 'anywhere', whiteSpace: 'normal', lineHeight: 1.45 } }, account.file),
      );
    }

    function AccountControls({ t, session }) {
      const { account = {} } = useSourceState();
      const [mode, setMode] = useState('');
      const [busy, setBusy] = useState(false);
      const reveal = React.useRef(null);
      useEffect(() => { if (!session) void loadAccountInfo(); }, []);
      useEffect(() => {
        if (mode !== 'view') return;
        const hide = () => setMode('');
        const timer = setTimeout(hide, 20000);
        window.addEventListener('blur', hide);
        return () => { clearTimeout(timer); window.removeEventListener('blur', hide); };
      }, [mode]);
      async function perform(task) {
        if (busy) return;
        setBusy(true);
        try { await task(); }
        catch { accountStatus(account, 'accountError'); setMode(''); }
        finally { setBusy(false); }
      }
      function viewLocal() {
        setMode('view');
        void perform(async () => {
          const data = await readAccount();
          // Uncontrolled, transient values stay out of shared state and the chat.
          if (data && reveal.current) {
            reveal.current.elements.username.value = data.username;
            reveal.current.elements.password.value = data.password;
          }
        });
      }
      function save(event) {
        event.preventDefault();
        event.stopPropagation();
        const fields = event.currentTarget.elements;
        const username = fields.username.value.trim();
        const password = fields.password.value;
        if (!username || !password) return;
        void perform(async () => {
          await saveAccount(username, password);
          fields.password.value = '';
          setMode('');
          if (session) await fillAccount(session, true);
        });
      }
      function remove() {
        void perform(async () => {
          accountStatus(await postJson({ action: 'sidebar-account-remove' }));
          setMode('');
        });
      }
      const viewing = mode === 'view';
      const editing = mode === 'edit' || (!mode && session && account.saved === false);
      return h('div', { style: { display: 'grid', gap: 9, minWidth: 0, fontSize: 13, lineHeight: 1.5 } },
        editing && session ? h('div', { style: { opacity: 0.8 } }, t('accountHint')) : null,
        viewing || editing ? h('form', {
          key: viewing ? 'view' : 'edit', ref: viewing ? reveal : null, style: accountRow,
          onSubmit: viewing ? (event) => event.preventDefault() : save, autoComplete: 'off',
          onKeyDown: (event) => event.stopPropagation(),
        },
          h('input', { name: 'username', required: true, readOnly: viewing, maxLength: 254, style: accountInput,
            spellCheck: false, autoComplete: 'off', placeholder: t('accountName'), 'aria-label': t('accountName') }),
          h('input', { name: 'password', type: viewing ? 'text' : 'password', required: true, readOnly: viewing,
            maxLength: 1024, style: accountInput, spellCheck: false, autoComplete: 'off',
            placeholder: t('accountPassword'), 'aria-label': t('accountPassword') }),
          !viewing ? h('button', { type: 'submit', style: { ...accountButton, color: '#fff', background: accent }, disabled: busy },
            t(session ? 'accountFill' : 'accountSave')) : null,
          mode ? localButton(t(viewing ? 'accountHide' : 'accountClose'), () => setMode('')) : null,
        ) : mode === 'remove' ? h('div', { style: accountRow },
          t('accountConfirm'), localButton(t('accountRemove'), remove, busy),
          localButton(t('accountClose'), () => setMode('')),
        ) : h('div', { style: accountRow },
          account.saved && !session ? localButton(t('accountView'), viewLocal, busy) : null,
          !account.environment && account.file ? localButton(t(account.saved ? 'accountChange' : 'accountSave'), () => setMode('edit'), busy) : null,
          account.saved && !account.environment ? localButton(t('accountRemove'), () => setMode('remove'), busy) : null,
        ),
        account.notice ? h('div', { role: 'status' }, t(account.notice)) : null,
        h(FileLocation, { t, account }),
      );
    }

    // The turn tail appears only after a tool finishes. The input dock is
    // mounted during execution, so it can request sign-in without a model turn.
    function LoginDock({ t, sessionId }) {
      const snapshot = useSourceState();
      const [phase, setPhase] = useState(null);
      const enabled = snapshot.masterEnabled && snapshot.items.some((item) => item.id === 'csrin' && item.enabled);
      useEffect(() => {
        setPhase(null);
        if (!enabled || !window.dshDesktop?.browser || !sessionId) return;
        const controller = new AbortController();
        void watchForumRequests(sessionId, controller.signal, setPhase);
        return () => controller.abort();
      }, [sessionId, enabled]);
      const session = sessions.get('csrin');
      const signingIn = session && session.sessionId === sessionId && !session.connected && !session.signal.aborted;
      if (!enabled || (!signingIn && !phase)) return null;
      const manual = signingIn && session.stage === 'loginManual';
      const verified = phase === 'searching';
      const steps = signingIn ? [t('loginNeeded'), t(session.stage), t('loginSearch')]
        : verified ? [t('loginApproved'), t('loginSearch')] : [t('loginCheck')];
      return h('section', { style: { padding: '12px 14px', display: 'grid', gap: 9, minWidth: 0, lineHeight: 1.5,
        border: '1px solid color-mix(in srgb,currentColor 14%,transparent)', borderRadius: 14 } },
        h('div', { style: { ...accountRow, justifyContent: 'space-between' } },
          h('div', { role: 'status', style: accountRow },
            h(BrandMark, { size: 22 }), h('strong', null, 'CS.RIN.RU'),
            steps.map((label, i) => h('span', { key: i, style: {
              color: i === (steps.length === 1 ? 0 : 1) ? accent : 'inherit', opacity: i === 2 ? 0.55 : 1,
            } }, (i ? '→  ' : verified ? '✓ ' : '') + label))),
          signingIn ? localButton(t('cancelLogin'), () => session.controller.abort()) : null),
        manual ? h('div', { style: { fontSize: 13 } },
          t(session.autoFailed ? 'loginTryManual' : session.requestId ? 'forumPaused' : 'forumManual')) : null,
        manual ? h(AccountControls, { key: session.connection, t, session }) : null,
        signingIn && session.stage === 'loginAuto' ? h(FileLocation, { t, account: snapshot.account }) : null,
      );
    }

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

    // Match the structured result for this turn, never text or URLs written by
    // the model. A later successful call in the same turn supersedes a prompt.
    function needsForumLogin(chat, turn) {
      const keys = chat.locations.getTurn(turn);
      for (let i = keys.length - 1; i >= 0; i--) {
        const node = chat.nodes.get(keys[i]);
        if (node?.kind !== 'tool-call') continue;
        const root = node.data.root;
        if (root?.kind !== 'tool-result' || !['resourcehub_search', 'resourcehub_list_sources'].includes(root.name) || root.isError) continue;
        for (const block of root.content || []) {
          if (block.type !== 'text') continue;
          try {
            const result = JSON.parse(block.text);
            return result?.action?.type === 'login' && result.action.id === 'csrin';
          } catch { /* Unrelated or truncated tool output cannot trigger sign-in. */ }
        }
      }
      return false;
    }

    function ForumTurn({ t, turn, useChat }) {
      const requested = useChat((chat) => needsForumLogin(chat, turn));
      return requested ? h(ForumLogin, { t }) : null;
    }

    function ForumLogin({ t }) {
      const snapshot = useSourceState();
      useEffect(() => { void loadSources(); }, []);
      const item = snapshot.items.find((row) => row.id === 'csrin');
      if (!snapshot.masterEnabled || !item?.enabled || !item.requiresLogin || !item.loginUrl) return null;
      if (item.status === 'ready' && item.loginReason === 'verified') {
        return h('div', { role: 'status', style: { fontSize: 13, opacity: 0.8 } }, t('forumVerified'));
      }
      const login = snapshot.logins.csrin;
      const waiting = login === 'opening' || login === 'waiting';
      return h('div', { style: { display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', margin: '6px 0' } },
        h('button', {
          type: 'button', disabled: waiting, title: t('loginHint'),
          style: { font: 'inherit', fontSize: 13, fontWeight: 500, padding: '7px 14px', borderRadius: 9,
            border: '1px solid color-mix(in srgb, currentColor 20%, transparent)', background: 'color-mix(in srgb, currentColor 5%, transparent)',
            color: 'inherit', opacity: waiting ? 0.6 : 1, cursor: waiting ? 'default' : 'pointer' },
          onClick: () => { void startLogin(item, true); },
        }, waiting ? t(login === 'opening' ? 'loginOpening' : 'loginWaiting') : t('forumLogin')),
        login && !waiting ? h('span', { role: 'alert' }, t(login)) : null,
      );
    }

    function SourceRow({ t, item, snapshot, tail = false }) {
      const status = tail && snapshot.masterEnabled ? item.status : getEffectiveStatus(snapshot, item);
      const meta = statusMeta(t, status, item);
      const checked = snapshot.masterEnabled && item.enabled;
      const showLatency = ['ready', 'login_required', 'blocked'].includes(status) && typeof item.latencyMs === 'number';
      const login = snapshot.logins[item.id];
      const waiting = login === 'waiting' || login === 'opening';
      const loginText = t(login === 'opening' ? 'loginOpening' : waiting ? 'loginWaiting' : 'loginOpen');
      const needsLogin = item.requiresLogin && (waiting || status === 'login_required');
      const note = needsLogin && login && !waiting ? t(login) : meta.note;
      const role = item.roleKey ? t(item.roleKey) : tail ? '' : item.roleText;
      return h('div', { className: 'rh-sourceItem' },
        h('div', {
          className: 'rh-sourceRow' + (checked ? '' : ' rh-sourceRowOff') + (tail ? ' rh-tailRow' : ''),
          'data-source': item.id, 'data-status': status,
        },
          h('span', { className: 'rh-sourceIconBox' }, h(Glyph, { name: item.icon, size: 18 })),
          h('div', { className: 'rh-sourceMain' },
            h('div', { className: 'rh-sourceTitleRow' },
              h('h4', { className: 'rh-sourceName' }, item.name),
              tail ? h('span', { className: 'rh-tailDomain', title: item.domain }, item.domain) : null,
              h('span', { className: 'rh-sourceKind' }, t(item.kindKey)),
            ),
            h('p', { className: 'rh-sourceDesc' + (needsLogin && login && !waiting ? ' rh-loginError' : '') },
              role ? role + ' · ' + note : note),
          ),
          h('div', { className: 'rh-sourceControls' },
            needsLogin ? h('button', {
              type: 'button', className: 'rh-loginBtn', disabled: snapshot.busy || waiting,
              'aria-label': loginText + ': ' + item.name,
              title: t('loginHint'), onClick: () => startLogin(item),
            }, loginText) : null,
            h('span', { className: 'rh-statusBadge rh-statusBadge-' + meta.tone, role: 'status' },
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
        ),
        item.id === 'csrin' && window.dshDesktop?.browser ? h(AccountManager, { t }) : null,
      );
    }

    function TailSection({ t, snapshot }) {
      const total = Number(snapshot.meta?.tailTotal || 0);
      if (!total) return null;
      const pageSize = Number(snapshot.meta?.tailPageSize || 10);
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const page = Math.max(1, Math.min(Number(snapshot.tailPage) || 1, totalPages));
      const items = snapshot.tailPages?.[page] || [];
      const loading = snapshot.tailLoadingPage === page;
      const expanded = snapshot.tailExpanded === true;
      const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1);
      return h('section', { className: 'rh-tailSection' },
        h('button', {
          type: 'button', className: 'rh-tailToggle', 'aria-expanded': expanded, 'aria-controls': 'rh-tailPanel',
          onClick: toggleTailExpanded,
        },
          h('span', { className: 'rh-tailTitle' }, t('tailTitle') + ' · ' + total),
          h('span', { className: 'rh-tailHint' }, t('tailHint')),
          h('span', { className: 'rh-tailChevron', 'aria-hidden': true }, expanded ? '▾' : '▸'),
        ),
        expanded ? h('div', { className: 'rh-tailPanel', id: 'rh-tailPanel' },
          loading && !items.length ? h('p', { className: 'rh-tailLoading', role: 'status' },
            h('span', { className: 'rh-tailLoadingDot', 'aria-hidden': true }),
            t('tailLoading') + ' (' + page + ' / ' + totalPages + ')',
          ) : null,
          snapshot.tailError ? h('div', { className: 'rh-tailError', role: 'alert' },
            h('span', null, t(items.length > 0 ? 'tailLoadErrorCached' : 'tailLoadError') + ' (' + snapshot.tailError + ')'),
            h('button', { type: 'button', className: 'rh-refreshBtn', onClick: reloadTailPage },
              h(Glyph, { name: 'refresh', size: 14 }), t('tailRetry')),
          ) : null,
          items.length > 0 ? h('div', { className: 'rh-tailList' },
            items.map((item) => h(SourceRow, { key: item.id, t, item, snapshot, tail: true })),
          ) : (!loading && !snapshot.tailError ? h('p', { className: 'rh-tailFootnote' }, t('tailEmpty')) : null),
          totalPages > 1 ? h('div', { className: 'rh-pagination', role: 'navigation', 'aria-label': t('tailPageLabel') },
            h('button', {
              type: 'button', className: 'rh-pageBtn', disabled: page <= 1, onClick: () => goToTailPage(page - 1),
            }, t('tailPrev')),
            pageNumbers.map((number) => h('button', {
              key: number, type: 'button', className: 'rh-pageBtn',
              'aria-current': number === page ? 'page' : undefined,
              'aria-label': t('tailPageLabel') + ' ' + number, onClick: () => goToTailPage(number),
            }, String(number))),
            h('button', {
              type: 'button', className: 'rh-pageBtn', disabled: page >= totalPages, onClick: () => goToTailPage(page + 1),
            }, t('tailNext')),
          ) : null,
          h('p', { className: 'rh-tailFootnote' }, t('tailFootnote')),
        ) : null,
      );
    }

    function ListHeader({ t, summary }) {
      const busy = summary.busy || (summary.masterEnabled && (summary.meta.checking || !!checkingTailPage()));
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
      const working = summary.masterEnabled && summary.meta.checking;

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
          h(TailSection, { t, snapshot }),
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
        disposed = false;
        clientContext = ctx;
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'resourcehub: locale dictionaries');
        ctx.effect(() => () => disposeSourceClient(), 'resourcehub: clear source status poll timer');
        void loadSources();
        const t = ctx.locale.bind(NS);

        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
          name: 'conversation.input.dock', id: 'dsh-resource-hub/sign-in', locale: NS, order: 10,
          inject: (sessionId) => ({ sessionId }),
        }, ({ sessionId }) => h(LoginDock, { t, sessionId })));

        ctx.slots.inject('conversation.chat.turnTail', () => ctx.slots.register({
          name: 'conversation.chat.turnTail', id: 'dsh-resource-hub/login', locale: NS,
        }, ({ turn, useChat }) => turn?.end && useChat ? h(ForumTurn, { t, turn: turn.turn, useChat }) : null));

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
