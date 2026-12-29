// ResourceHub host core (0.3.3): catalog/state/status probes and the search pipeline.
// Blocked sources are filtered while building data/catalog.json, before it is read here.
// No DSH imports here, so the same logic can be exercised by plain Node tests.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

const catalog = JSON.parse(fs.readFileSync(new URL('./data/catalog.json', import.meta.url), 'utf8'));
export const TOP_SITES = catalog.top;
export const ALL_SITES = [...catalog.top, ...catalog.more];
export const CATALOG_PROVENANCE = catalog.provenance;

const TOP_BY_ID = new Map(TOP_SITES.map((site) => [site.id, site]));
const SITE_BY_DOMAIN = new Map(ALL_SITES.map((site) => [site.domain, site]));
const STATUS_TTL_MS = 10 * 60 * 1000;
const PROBE_TIMEOUT_MS = 7000;
const ADAPTER_TIMEOUT_MS = 10000;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 ResourceHub/0.3';
const DEFAULT_STATE = () => ({
  version: 1,
  masterEnabled: false,
  enabled: Object.fromEntries(TOP_SITES.map((site) => [site.id, true])),
});
const dshHome = () => process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
const statePath = () => path.join(dshHome(), 'resource-hub', 'state.json');

let prefs = loadPrefs();
const statuses = new Map(TOP_SITES.map((site) => [site.id, {
  status: 'pending', latencyMs: null, checkedAt: null, detail: null,
}]));
let generation = 0;
const activeControllers = new Set();

function loadPrefs() {
  const fallback = DEFAULT_STATE();
  try {
    const raw = JSON.parse(fs.readFileSync(statePath(), 'utf8'));
    if (!raw || typeof raw !== 'object') return fallback;
    fallback.masterEnabled = raw.masterEnabled === true;
    for (const site of TOP_SITES) {
      if (typeof raw.enabled?.[site.id] === 'boolean') fallback.enabled[site.id] = raw.enabled[site.id];
    }
  } catch {
    // Missing or malformed local state falls back to defaults.
  }
  return fallback;
}

function savePrefs() {
  try {
    const file = statePath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const temp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(temp, JSON.stringify(prefs, null, 2) + '\n', 'utf8');
    fs.renameSync(temp, file);
  } catch {
    // A read-only home must not break searching; preferences remain in memory.
  }
}

export function getEffectiveStatus(id) {
  if (!prefs.masterEnabled) return 'paused';
  if (prefs.enabled[id] === false) return 'disabled';
  return statuses.get(id)?.status || 'pending';
}

export function getSourceSnapshot() {
  const items = TOP_SITES.map((site) => {
    const state = statuses.get(site.id) || { status: 'pending', latencyMs: null, checkedAt: null, detail: null };
    return {
      id: site.id,
      name: site.name,
      domain: site.domain,
      url: site.url,
      icon: site.icon,
      kind: site.kind,
      categories: site.categories,
      requiresLogin: site.requiresLogin,
      role: site.role,
      enabled: prefs.enabled[site.id] !== false,
      status: state.status,
      latencyMs: state.latencyMs,
      checkedAt: state.checkedAt,
      detail: state.detail,
    };
  });
  const stamps = items.map((item) => item.checkedAt).filter(Boolean).sort();
  return {
    ok: true,
    masterEnabled: prefs.masterEnabled,
    items,
    meta: {
      mock: false,
      checking: items.some((item) => item.status === 'checking'),
      catalogTotal: ALL_SITES.length,
      topTotal: TOP_SITES.length,
      checkedAt: stamps.length ? stamps[stamps.length - 1] : null,
    },
  };
}

function decodeEntities(value) {
  return String(value)
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;|&#x27;/gi, "'")
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

function stripTags(value) {
  return decodeEntities(String(value).replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ').trim();
}

function normalizeDomain(host) {
  return String(host || '').toLowerCase().replace(/^www\./, '');
}

function cookieFor(id) {
  return process.env[`RESOURCEHUB_COOKIE_${id.toUpperCase()}`] || '';
}

async function fetchWithTimeout(url, { signal, timeoutMs = PROBE_TIMEOUT_MS, headers = {} } = {}) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', abort, { once: true });
  }
  const timer = setTimeout(abort, timeoutMs);
  try {
    return await fetch(url, {
      method: 'GET', redirect: 'follow', signal: controller.signal,
      headers: {
        'user-agent': UA,
        'accept': headers.accept || 'text/html,application/json;q=0.9,*/*;q=0.8',
        'accept-language': headers['accept-language'] || 'en-US,en;q=0.8,zh-CN;q=0.6,ru;q=0.5',
        ...headers,
      },
    });
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', abort);
  }
}

/** Probe reachability and whether a login session is available. */
export async function probeSource(def, signal) {
  const cookie = cookieFor(def.id);
  const started = Date.now();
  try {
    const res = await fetchWithTimeout(def.url, {
      signal, timeoutMs: PROBE_TIMEOUT_MS,
      headers: cookie ? { cookie } : {},
    });
    const latencyMs = Date.now() - started;
    const code = res.status;
    if (res.body) await res.body.cancel().catch(() => {});
    if (cookie && code < 400) return { status: 'ready', latencyMs, detail: 'cookie configured' };
    if (def.requiresLogin) {
      if (code >= 500) return { status: 'offline', latencyMs: null, detail: `HTTP ${code}` };
      return {
        status: 'login_required', latencyMs,
        detail: code === 401 || code === 403 ? `HTTP ${code}` : 'login session not detected',
      };
    }
    if (code === 401 || code === 407) return { status: 'login_required', latencyMs, detail: `HTTP ${code}` };
    if (code === 403 || code === 429) return { status: 'blocked', latencyMs, detail: `HTTP ${code}` };
    if (code >= 400) return { status: 'offline', latencyMs: null, detail: `HTTP ${code}` };
    return { status: 'ready', latencyMs, detail: null };
  } catch (error) {
    if (signal?.aborted) return { status: 'aborted', latencyMs: null, detail: 'aborted' };
    return { status: 'offline', latencyMs: null, detail: error?.name === 'AbortError' ? 'timeout' : 'network error' };
  }
}

function abortActiveChecks() {
  for (const controller of activeControllers) controller.abort();
  activeControllers.clear();
}

/** Refresh selected top sources. Later refreshes invalidate Earlier ones. */
export async function refreshSources(ids = TOP_SITES.map((site) => site.id), { signal } = {}) {
  if (!prefs.masterEnabled) return getSourceSnapshot();
  const wanted = [...new Set(ids)].filter((id) => TOP_BY_ID.has(id));
  abortActiveChecks();
  const token = ++generation;
  for (const id of wanted) statuses.set(id, { status: 'checking', latencyMs: null, checkedAt: null, detail: null });
  const tasks = wanted.map(async (id) => {
    const def = TOP_BY_ID.get(id);
    const controller = new AbortController();
    activeControllers.add(controller);
    const forward = () => controller.abort();
    if (signal) {
      if (signal.aborted) controller.abort();
      else signal.addEventListener('abort', forward, { once: true });
    }
    try {
      const result = await probeSource(def, controller.signal);
      if (token !== generation || controller.signal.aborted || !prefs.masterEnabled) return;
      if (result.status === 'aborted') return;
      statuses.set(id, {
        status: result.status, latencyMs: result.latencyMs,
        checkedAt: new Date().toISOString(), detail: result.detail || null,
      });
    } finally {
      activeControllers.delete(controller);
      if (signal) signal.removeEventListener('abort', forward);
    }
  });
  await Promise.allSettled(tasks);
  return getSourceSnapshot();
}

export function disposeCore() {
  generation += 1;
  abortActiveChecks();
}

/** Apply a UI toggle/refresh request and return the new snapshot immediately. */
export function handleSourceAction(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: { code: 'bad_request', message: 'JSON body required' } };
  if (body.action === 'refresh') {
    if (!prefs.masterEnabled) return getSourceSnapshot();
    void refreshSources();
    return getSourceSnapshot();
  }
  if (body.action === 'toggle-master') {
    if (typeof body.enabled !== 'boolean') return { ok: false, error: { code: 'bad_request', message: 'enabled must be boolean' } };
    if (prefs.masterEnabled !== body.enabled) {
      prefs.masterEnabled = body.enabled;
      savePrefs();
      if (prefs.masterEnabled) void refreshSources();
      else { generation += 1; abortActiveChecks(); }
    }
    return getSourceSnapshot();
  }
  if (body.action === 'toggle-source') {
    if (!TOP_BY_ID.has(body.id) || typeof body.enabled !== 'boolean') {
      return { ok: false, error: { code: 'bad_request', message: 'valid source id and boolean enabled required' } };
    }
    prefs.enabled[body.id] = body.enabled;
    savePrefs();
    return getSourceSnapshot();
  }
  return { ok: false, error: { code: 'bad_request', message: 'unknown action' } };
}

// ---------------------------------------------------------------------------
// Search adapters
// ---------------------------------------------------------------------------

function normalizeKeywords(keywords, query) {
  const list = Array.isArray(keywords) ? keywords : [];
  const cleaned = list.map((item) => String(item || '').trim()).filter(Boolean);
  if (cleaned.length === 0) {
    const raw = String(query || '').trim();
    const ascii = raw.match(/[A-Za-z][A-Za-z0-9.+_-]{1,}/g) || [];
    cleaned.push(ascii.length ? ascii.slice(0, 3).join(' ') : raw);
  }
  return [...new Set(cleaned)].slice(0, 5).map((item) => item.slice(0, 90));
}

function searchTokens(term) {
  const tokens = String(term).toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const stop = new Set(['crack', 'cracked', 'free', 'download', 'full', 'version', 'latest', 'repack', 'repacked', 'preactivated', 'pre', 'activated', 'portable', 'multilingual', 'multi', 'rus', 'pc', 'windows', 'torrent', 'magnet', 'the', 'and', 'for', 'with']);
  return tokens.filter((token) => token.length > 1 && !stop.has(token));
}

function relevance(title, keywords) {
  const lower = String(title).toLowerCase();
  let score = 0;
  for (const phrase of keywords) {
    const clean = phrase.toLowerCase().trim();
    if (!clean) continue;
    if (lower.includes(clean)) score += 12;
    for (const token of searchTokens(clean)) {
      if (lower.includes(token)) score += 3;
    }
  }
  return score;
}

function parseWordpressResults(html, def, keywords, limit) {
  const seen = new Set();
  const candidates = [];
  const anchorRe = /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = anchorRe.exec(html)) !== null) {
    const href = decodeEntities(match[1]).trim();
    if (!/^https?:\/\//i.test(href)) continue;
    let url;
    try { url = new URL(href); } catch { continue; }
    if (normalizeDomain(url.hostname) !== normalizeDomain(def.domain)) continue;
    if (url.pathname === '/' || /^\/(category|tag|author|search|page|feed|wp-|comments?|about|contact|privacy|dmca|disclaimer)/i.test(url.pathname)) continue;
    if (/[?&]s=/.test(url.search) || /wp-content|wp-json|\.(?:png|jpe?g|webp|gif|svg|css|js)$/i.test(url.pathname)) continue;
    url.hash = '';
    const key = url.href.replace(/\/+$/, '').toLowerCase();
    if (seen.has(key)) continue;
    const title = stripTags(match[2]);
    if (title.length < 8 || title.length > 220) continue;
    const score = relevance(title, keywords);
    if (score <= 0) continue;
    seen.add(key);
    candidates.push({ title, url: url.href.replace(/\/+$/, ''), score });
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, limit);
}

async function readResponseText(res) {
  const text = await res.text();
  return text.length > 900000 ? text.slice(0, 900000) : text;
}

async function searchWordpress(def, keywords, signal, limit) {
  const primary = keywords[0];
  const attempts = [primary];
  if (keywords[1] && keywords[1].toLowerCase() !== primary.toLowerCase()) attempts.push(keywords[1]);
  let lastError = null;
  for (const term of attempts) {
    const url = def.searchUrl.replace('{q}', encodeURIComponent(term));
    try {
      const res = await fetchWithTimeout(url, { signal, timeoutMs: ADAPTER_TIMEOUT_MS, headers: { accept: 'text/html,application/xhtml+xml' } });
      if (!res.ok) { lastError = `HTTP ${res.status}`; continue; }
      const html = await readResponseText(res);
      const found = parseWordpressResults(html, def, keywords, limit);
      if (found.length > 0 || attempts.length === 1) {
        return found.map((item) => ({
          title: item.title, url: item.url, sourceId: def.id, sourceName: def.name,
          siteDomain: def.domain, via: 'direct', score: item.score,
        }));
      }
    } catch (error) {
      if (signal?.aborted) throw error;
      lastError = error?.name === 'AbortError' ? 'timeout' : (error?.cause?.code || error?.message || 'fetch failed');
    }
  }
  if (lastError) throw new Error(lastError);
  return [];
}

async function runAdapter(def, keywords, signal, limit = 6) {
  if (def.adapter === 'worldofpcgames' || def.adapter === 'repacklab') return searchWordpress(def, keywords, signal, limit);
  return [];
}

// ---------------------------------------------------------------------------
// Search orchestration
// ---------------------------------------------------------------------------

export async function searchResources(args = {}, { signal, webSearch } = {}) {
  const query = String(args.query || '').trim();
  if (!query) return { ok: false, error: 'query is required', sites_context: [] };
  if (!prefs.masterEnabled) {
    return {
      ok: false, error: 'disabled',
      message: '资源搜索总开关尚未开启。请让用户打开侧栏「资源搜索」并开启总开关，再重试。',
      sites_context: buildSitesContext('', 'paused'),
    };
  }
  const keywords = normalizeKeywords(args.keywords, query);
  const limit = Math.max(1, Math.min(Number.isInteger(args.limit) ? args.limit : 12, 20));
  const enabledTop = TOP_SITES.filter((site) => prefs.enabled[site.id] !== false);
  const stale = enabledTop.filter((site) => {
    const state = statuses.get(site.id);
    if (!state || !state.checkedAt) return true;
    if (state.status === 'pending' || state.status === 'checking') return true;
    return Date.now() - Date.parse(state.checkedAt) > STATUS_TTL_MS;
  });
  if (stale.length > 0) await refreshSources(stale.map((site) => site.id), { signal });

  const readyTop = enabledTop.filter((site) => statuses.get(site.id)?.status === 'ready');
  const adapterDefs = readyTop.filter((site) => Boolean(site.adapter));
  const found = [];
  const adapterLog = [];

  const adapterTasks = adapterDefs.map(async (def) => {
    try {
      const items = await runAdapter(def, keywords, signal, 6);
      adapterLog.push({ id: def.id, ok: true, count: items.length });
      found.push(...items);
    } catch (error) {
      adapterLog.push({ id: def.id, ok: false, error: error?.name === 'AbortError' ? 'timeout' : (error?.message || 'failed') });
    }
  });

  let webInfo = { used: false, count: 0 };
  const webTask = (async () => {
    if (typeof webSearch !== 'function') return;
    const allowedDomains = new Set([
      ...readyTop.map((site) => site.domain),
      ...ALL_SITES.filter((site) => site.tier === 'more').map((site) => site.domain),
    ]);
    try {
      const result = await webSearch(`${keywords.join(' ')} 破解 下载`, signal);
      webInfo.used = true;
      for (const source of result?.sources || []) {
        let host;
        try { host = normalizeDomain(new URL(source.url).hostname); } catch { continue; }
        if (!allowedDomains.has(host)) continue;
        const site = SITE_BY_DOMAIN.get(host);
        if (!site) continue;
        const title = String(source.title || source.snippet || source.url).trim().slice(0, 240);
        found.push({
          title, url: source.url, snippet: String(source.snippet || source.summary || '').slice(0, 260) || undefined,
          sourceId: site.id, sourceName: site.name, siteDomain: site.domain, via: 'web_search',
          score: relevance(title, keywords),
        });
      }
    } catch (error) {
      if (signal?.aborted) return;
      webInfo.error = error?.message || 'search provider unavailable';
    }
  })();

  await Promise.allSettled([...adapterTasks, webTask]);

  // Deduplicate by normalized URL; direct adapters win over generic web results.
  const byUrl = new Map();
  for (const item of found) {
    const key = String(item.url || '').replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase();
    if (!key) continue;
    const prev = byUrl.get(key);
    if (!prev || (prev.via === 'web_search' && item.via !== 'web_search')) byUrl.set(key, item);
  }
  const priority = new Map(TOP_SITES.map((site) => [site.id, site.priority]));
  const sorted = [...byUrl.values()].sort((a, b) => {
    const pa = priority.get(a.sourceId) ?? 999;
    const pb = priority.get(b.sourceId) ?? 999;
    // Relevance first: the exact product/suite page beats a looser brand match
    // even when the latter sits on a higher-priority source. Ties follow the
    // curated site order, so commonly used sites still surface first.
    return (b.score || 0) - (a.score || 0) || pa - pb;
  });
  const totalFound = sorted.length;
  const items = sorted.slice(0, limit).map((item) => ({
    title: item.title, url: item.url,
    ...(item.magnet ? { magnet: item.magnet } : {}),
    source: item.sourceName, source_id: item.sourceId, via: item.via,
    ...(item.seeders !== undefined ? { seeders: item.seeders } : {}),
    ...(item.size ? { size: item.size } : {}),
    ...(item.snippet ? { snippet: item.snippet } : {}),
  }));

  const counts = { ready: 0, login_required: 0, offline: 0, blocked: 0, checking: 0, pending: 0, disabled: 0 };
  for (const site of TOP_SITES) {
    const state = getEffectiveStatus(site.id);
    if (Object.prototype.hasOwnProperty.call(counts, state)) counts[state] += 1;
  }
  const primaryTerm = keywords[0];
  const directSourceIds = new Set(items.filter((item) => item.via !== 'web_search').map((item) => item.source_id));

  const topSearchLinks = TOP_SITES
    .filter((site) => prefs.enabled[site.id] !== false)
    .map((site) => {
      const state = getEffectiveStatus(site.id);
      return {
        site: site.name, domain: site.domain, status: state,
        requires_login: site.requiresLogin,
        search_url: fillSearchUrl(site, primaryTerm),
        direct_results: directSourceIds.has(site.id),
      };
    })
    .filter((entry) => entry.search_url);

  const moreSearchLinks = ALL_SITES.filter((site) => site.tier === 'more').map((site) => ({
    site: site.name, domain: site.domain, categories: site.categories,
    requires_login: site.requiresLogin, search_url: fillSearchUrl(site, primaryTerm),
  })).filter((entry) => entry.search_url);

  return {
    ok: true,
    query,
    keywords,
    found_count: totalFound,
    items,
    sources: {
      counts,
      ready: TOP_SITES.filter((s) => getEffectiveStatus(s.id) === 'ready').map((s) => s.name),
      login_required: TOP_SITES.filter((s) => getEffectiveStatus(s.id) === 'login_required').map((s) => s.name),
      blocked: TOP_SITES.filter((s) => getEffectiveStatus(s.id) === 'blocked').map((s) => s.name),
      offline: TOP_SITES.filter((s) => getEffectiveStatus(s.id) === 'offline').map((s) => s.name),
      adapters: adapterLog,
      web_search: webInfo,
    },
    top_search_links: topSearchLinks,
    more_search_links: moreSearchLinks,
    sites_context: buildSitesContext(primaryTerm),
    sites_total: ALL_SITES.length,
  };
}

function fillSearchUrl(site, term) {
  if (!site.searchUrl) return '';
  return site.searchUrl.replace('{q}', encodeURIComponent(term || ''));
}

function buildSitesContext(term, forcedStatus = null) {
  return ALL_SITES.map((site) => {
    if (site.tier === 'top') {
      const status = forcedStatus || getEffectiveStatus(site.id);
      return {
        id: site.id, name: site.name, domain: site.domain, tier: 'top', priority: site.priority,
        status, enabled: prefs.enabled[site.id] !== false, requires_login: site.requiresLogin,
        categories: site.categories, search_url: fillSearchUrl(site, term),
        note: (site.role || '').slice(0, 90),
      };
    }
    return {
      id: site.id, name: site.name, domain: site.domain, tier: 'more', priority: site.priority,
      status: forcedStatus || 'link_only', enabled: true, requires_login: site.requiresLogin,
      categories: site.categories, search_url: fillSearchUrl(site, term),
      note: (site.role || site.description || '').slice(0, 70),
    };
  });
}
