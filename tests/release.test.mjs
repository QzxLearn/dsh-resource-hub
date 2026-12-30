import assert from 'node:assert/strict';
import { auditFile } from '../scripts/release-audit.mjs';

for (const file of ['.env', 'local/.env.dev', 'exports/example.tsv', 'foo.credentials.json',
  'tmp/cookie.txt', '.dsh/state.json', 'browser-cookies.js', 'scripts/browser-cookie-helper.ps1']) {
  assert.throws(() => auditFile(file, ''), /Private or generated/);
}
const marker = 'not-for-logs-' + 'x'.repeat(32);
for (const value of [
  'RESOURCEHUB_COOKIE_CSRIN = "' + marker + '"',
  'RESOURCEHUB_CSRIN_PASSWORD=' + marker,
  JSON.stringify('C:' + '\\Users\\' + marker),
  'csrinru_phpbb3_k=' + marker,
  'https://cs.rin.ru/forum/?sid=' + marker,
  'ghp' + '_' + 'x'.repeat(32),
  JSON.stringify({ version: 1, iv: 'a'.repeat(16), data: 'b'.repeat(60) }),
  JSON.stringify({ data: 'b'.repeat(60), version: 1, iv: 'a'.repeat(16) }),
]) {
  assert.throws(() => auditFile('example.js', value), (error) =>
    error.message.includes('example.js') && !error.message.includes(value) && !error.message.includes(marker));
}
auditFile('example.js', 'const record = process.env.RESOURCEHUB_CSRIN_CREDENTIALS');
console.log('release checks OK: private paths, embedded credentials and redacted diagnostics');
