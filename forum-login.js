// Only the active desktop conversation receives the login request. The query
// stays on the tool's stack and no model step runs while the promise is held.
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const pending = new Map();
const watchers = new Map();
const phases = new Map();
const validSession = (id) => typeof id === 'string' && id.length > 0 && id.length <= 512;

function notify(sessionId) {
  for (const wake of watchers.get(sessionId) || []) wake();
}

export function searchPhase(sessionId, phase) {
  if (!validSession(sessionId)) return;
  if (phase) phases.set(sessionId, phase);
  else phases.delete(sessionId);
  notify(sessionId);
}

export function waitForLogin(sessionId, signal) {
  if (!validSession(sessionId) || signal?.aborted || pending.has(sessionId)) return false;
  return new Promise((resolve) => {
    const requestId = randomUUID();
    const finish = (verified) => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
      pending.delete(sessionId);
      notify(sessionId);
      resolve(verified);
    };
    const cancel = () => finish(false);
    // Without a desktop client, end the turn promptly. Only an acknowledged
    // request reserves the full interactive timeout.
    let timer = setTimeout(cancel, 3000);
    let acknowledged = false;
    const acknowledge = () => {
      if (acknowledged) return;
      acknowledged = true;
      clearTimeout(timer);
      timer = setTimeout(cancel, 15 * 60 * 1000);
    };
    signal?.addEventListener('abort', cancel, { once: true });
    pending.set(sessionId, { requestId, finish, acknowledge });
    notify(sessionId);
  });
}

export function finishLogin(requestId, verified) {
  for (const entry of pending.values()) {
    if (entry.requestId === requestId) entry.finish(verified);
  }
}

export function stopLoginRequests() {
  phases.clear();
  for (const entry of pending.values()) entry.finish(false);
  for (const sessionId of watchers.keys()) notify(sessionId);
}

// Send only status and the local request ID, never the query or credentials.
export async function watchLogin({ sessionId, seen, phase = null }, signal) {
  if (!validSession(sessionId)) return { ok: false, error: { code: 'bad_request' } };
  const current = () => pending.get(sessionId)?.requestId ?? null;
  const status = () => phases.get(sessionId) ?? null;
  if (seen && current() === seen && !signal?.aborted) pending.get(sessionId).acknowledge();
  if (current() === (seen ?? null) && phase === status() && !signal?.aborted) {
    await new Promise((resolve) => {
      const group = watchers.get(sessionId) || new Set();
      const wake = () => {
        clearTimeout(timer);
        signal?.removeEventListener('abort', wake);
        group.delete(wake);
        if (!group.size) watchers.delete(sessionId);
        resolve();
      };
      const timer = setTimeout(wake, 20000);
      group.add(wake);
      watchers.set(sessionId, group);
      signal?.addEventListener('abort', wake, { once: true });
    });
  }
  return { ok: true, requestId: current(), phase: status() };
}

// The desktop encrypts before POST. The host has no key, no cleartext route
// and no caller-controlled file names. Never return this data to chat tools.
function accountPath() {
  const file = process.env.RESOURCEHUB_CSRIN_CREDENTIALS_FILE;
  if (!file) return path.resolve(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'),
    'resource-hub', 'csrin.credentials.json');
  // Only credential files may be replaced or removed by the desktop controls.
  if (!path.isAbsolute(file) || !path.basename(file).endsWith('.credentials.json')) {
    throw new Error('invalid credentials file path');
  }
  return path.normalize(file);
}

function envelope(value) {
  if (value?.version !== 1 || typeof value.iv !== 'string' || typeof value.data !== 'string'
    || !/^[A-Za-z0-9+/]{16}$/.test(value.iv) || value.data.length < 44 || value.data.length > 12000
    || !/^[A-Za-z0-9+/]+={0,2}$/.test(value.data) || value.data.length % 4) throw new Error('invalid envelope');
  return { version: 1, iv: value.iv, data: value.data };
}

export async function accountFile({ action, record }) {
  try {
    const supplied = process.env.RESOURCEHUB_CSRIN_CREDENTIALS;
    if (supplied) {
      if (action !== 'sidebar-account-info' && action !== 'sidebar-account-read') {
        return { ok: false, error: { code: 'credential_read_only', message: 'Environment login is read-only' } };
      }
      if (supplied.length > 16384) throw new Error('invalid envelope');
      const encrypted = envelope(JSON.parse(supplied));
      return { ok: true, saved: true, environment: true,
        ...(action === 'sidebar-account-read' ? { record: encrypted } : {}) };
    }
    const file = accountPath();
    if (action === 'sidebar-account-save') {
      const data = JSON.stringify(envelope(record)) + '\n';
      await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
      const temp = file + '.' + randomUUID() + '.tmp';
      try {
        await fs.writeFile(temp, data, { flag: 'wx', mode: 0o600 });
        await fs.rename(temp, file);
      } finally {
        await fs.rm(temp, { force: true }).catch(() => {});
      }
      return { ok: true, file, saved: true };
    }
    if (action === 'sidebar-account-remove') {
      await fs.rm(file, { force: true });
      return { ok: true, file, saved: false };
    }
    if (action !== 'sidebar-account-read' && action !== 'sidebar-account-info') {
      return { ok: false, error: { code: 'bad_request' } };
    }
    const stat = await fs.lstat(file).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (!stat) return { ok: true, file, saved: false };
    if (!stat.isFile() || stat.size > 16384) throw new Error('invalid file');
    const result = { ok: true, file, saved: true };
    if (action === 'sidebar-account-read') result.record = envelope(JSON.parse(await fs.readFile(file, 'utf8')));
    return result;
  } catch {
    return { ok: false, error: { code: 'credential_store_failed', message: 'Local account file unavailable' } };
  }
}
