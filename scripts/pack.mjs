// Run via npm run release:pack. Validate the artifact before publishing it.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditFile, auditIndex } from './release-audit.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (file) => readFileSync(join(root, file), 'utf8');
const pkg = JSON.parse(read('package.json'));
const version = pkg.version;
const filename = pkg.name + '-' + version + '.tgz';
const directory = join(root, 'dist');
const release = 'https://github.com/QzxLearn/dsh-resource-hub/releases/download/v' + version + '/';
assert.match(version, /^\d+\.\d+\.\d+$/);
if (process.env.GITHUB_REF_TYPE === 'tag') assert.equal(process.env.GITHUB_REF_NAME, 'v' + version);
const tracked = auditIndex(root);
assert.equal(pkg.exports['.'], pkg.main);
assert.equal(pkg.exports['./package.json'], './package.json');
assert.equal(pkg.exports['./icon'], pkg.icon);
assert.equal(pkg.exports['./cordis.patch.yml'], pkg.dsh.bundle.patch);
assert.equal(pkg.exports['./locale/*.json'], './locale/*.json');
assert(pkg.engines.dsh && pkg.engines.node);
assert(read('cordis.patch.yml').includes("name: '" + pkg.name + "'"));
assert(read('client.js').includes("id: '" + pkg.name + "'"));
assert(read('client.js').includes('dsh-ui/' + version));
assert(read('docs/API.md').includes('dsh-ui/' + version));
assert(read('core.js').includes('ResourceHub/' + version));
assert(read('README.md').includes(release + filename));
assert(read('README.md').includes(release + 'SHA256SUMS.txt'));
const notes = read('CHANGELOG.md').split(/^## /m).find((section) => section.startsWith(version + ' '));
assert(notes?.trim().includes('\n'), 'Missing changelog section for ' + version);

const files = new Set([
  'package.json', 'index.js', 'core.js', 'forum-login.js', 'client.js', 'icon.svg', 'cordis.patch.yml',
  'data/catalog.json', 'README.md', 'CHANGELOG.md', 'LICENSE', 'docs/API.md',
]);
for (const lang of ['en', 'zh']) {
  const locale = 'locale/' + lang + '.json';
  const { meta } = JSON.parse(read(locale));
  assert(meta.title.trim() && meta.description.trim());
  assert.match(meta.detail, /^docs\/DETAIL(?:\.zh)?\.md$/);
  assert(read(meta.detail).trim().length > 0);
  files.add(locale);
  files.add(meta.detail);
}
for (const file of [...files, 'scripts/pack.mjs', 'scripts/release-audit.mjs', '.github/workflows/release.yml',
  ...pkg.scripts.test.match(/tests\/[\w.-]+/g)]) {
  assert(tracked.has(file), 'Missing release input in Git index: ' + file);
}
const snapshots = JSON.parse(read('data/catalog.json')).provenance.snapshots;
const digest = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
for (const snapshot of snapshots) {
  assert.equal(digest(join(root, 'data/sources', snapshot.file)), snapshot.sha256, snapshot.file);
}

mkdirSync(directory, { recursive: true });
const [report] = JSON.parse(execFileSync(process.execPath, [
  process.env.npm_execpath, 'pack', '--json', '--ignore-scripts', '--pack-destination', directory,
], { cwd: root, encoding: 'utf8' }));
assert.equal(report.filename, filename);
assert.equal(report.entryCount, files.size);
assert.deepEqual(new Set(report.files.map((file) => file.path)), files);
const archive = join(directory, filename);
for (const file of files) {
  const bytes = execFileSync('tar', ['-xOzf', archive, 'package/' + file], { maxBuffer: 8 * 1024 * 1024 });
  auditFile(file, bytes.toString('utf8'));
  assert(bytes.equals(readFileSync(join(root, file))), 'Unexpected archive content in ' + file);
}
const checksum = digest(archive);
writeFileSync(join(directory, 'SHA256SUMS.txt'), checksum + '  ' + filename + '\n');
writeFileSync(join(directory, 'RELEASE.md'), notes.slice(notes.indexOf('\n')).trim()
  + '\n\n## 安装\n\n在 DSH 桌面端选择「插件 → 添加插件 → 安装第三方插件」，粘贴以下安装包地址。\n\n'
  + release + filename + '\n\n[SHA-256 校验文件](' + release + 'SHA256SUMS.txt)\n');
console.log(filename, report.entryCount, 'files,', report.size, 'bytes');
console.log('SHA-256', checksum);
