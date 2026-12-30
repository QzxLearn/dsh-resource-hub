// Audit the staged blobs as well as the package. A clean working copy can
// otherwise hide a secret already staged for a public commit.
import { execFileSync } from 'node:child_process';

const privateFiles = /(?:^|\/)(?:\.env(?:\..*)?|\.dsh|\.npmrc|exports|dist|node_modules|browser-cookies\.js|browser-cookie-helper\.ps1|cookies?[^/]*\.(?:json|txt)|[^/]*\.(?:credentials\.json|local\.json|pem|key|pfx|har|tgz|tmp))(?:\/|$)/i;
const indicators = [
  ['local path', /(?:[a-z]:[\\/]+(?:Users|repo)[\\/]+|(?:^|[\s"'(])\/(?:Users|home)\/[^/]+\/|(?:localhost|127\.0\.0\.1):\d+)/im],
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['access token', /\b(?:github_pat_[\w]{20,}|gh[pousr]_[a-z0-9]{24,}|sk-[\w-]{24,})\b/i],
  ['URL credential', /(?:https?:\/\/[^/\s:@]+:[^/\s@]+@|[?&](?:sid|api_?key|access_token)=[\w-]{12,})/i],
  ['forum session', /csrinru_phpbb3_(?:k|sid)=[\w-]{12,}/i],
  ['embedded credential', /(?:RESOURCEHUB_(?:COOKIE_\w+|CSRIN_(?:USERNAME|PASSWORD|CREDENTIALS(?:_FILE)?))|GITHUB_TOKEN|GH_TOKEN|DEEPSEEK_API_KEY)["']?\s*[:=]\s*["'][^"'\r\n]+["']/i],
  ['environment assignment', /^\s*(?:export\s+)?(?:RESOURCEHUB_(?:COOKIE_\w+|CSRIN_\w+)|GITHUB_TOKEN|GH_TOKEN|DEEPSEEK_API_KEY)\s*[:=]\s*[^$\s#]/im],
];

function auditPath(file) {
  if (privateFiles.test(file)) throw new Error('Private or generated file in release: ' + file);
}

export function auditFile(file, text) {
  auditPath(file);
  if (/"iv"\s*:\s*"[a-z0-9+/]{16}"/i.test(text) && /"data"\s*:\s*"[a-z0-9+/=]{44,}"/i.test(text)) {
    throw new Error('Check saved account in ' + file);
  }
  for (const [reason, pattern] of indicators) {
    // Test sessions use fixed, deliberately non-working fixtures.
    const input = file.startsWith('tests/') && reason === 'forum session'
      ? text.replace(/csrinru_phpbb3_(?:k=synthetic-test-value|sid=example-session)\b/g, '') : text;
    if (pattern.test(input)) throw new Error('Check ' + reason + ' in ' + file);
  }
}

export function auditIndex(root) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  const entries = git('ls-files', '--stage', '-z').split('\0').filter(Boolean);
  const files = new Set();
  for (const entry of entries) {
    const match = entry.match(/^100(?:644|755) ([a-f0-9]+) 0\t(.+)$/);
    if (!match) throw new Error('Resolve unmerged or non-regular files before releasing');
    const [, hash, file] = match;
    auditPath(file);
    files.add(file);
    auditFile(file, git('cat-file', 'blob', hash));
  }
  console.log('Credential checks passed for', entries.length, 'Git index entries');
  return files;
}
