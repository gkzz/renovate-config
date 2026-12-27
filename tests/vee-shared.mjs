// Run with the Renovate image in validate.yml, as described in docs/actions-lock.md.
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync } from 'node:fs';
import JSON5 from 'json5';
import { GlobalConfig } from './dist/config/global.js';
import { extractPackageFile } from './dist/modules/manager/custom/regex/index.js';
import { doAutoReplace } from './dist/workers/repository/update/branch/auto-replace.js';
import { matchRegexOrGlobList } from './dist/util/string-match.js';
import { regexEngineStatus } from './dist/util/regex.js';

assert.equal(regexEngineStatus.type, 'available');
const file = '.github/workflows/actions.lock';
const preset = JSON5.parse(readFileSync('/work/vee-shared.json5', 'utf8'));
const [manager] = preset.customManagers;
assert.equal(manager.customType, 'regex');
assert.ok(matchRegexOrGlobList(file, manager.managerFilePatterns));
const sha = 'aa29c0c83cf853787e08a6dd2e7ad81d1d212b08';
const next = '143821ab623374b4378893d46e22216ca243a526';
const refs = `workflows:
    '.github/workflows/a.yml':
        - 'gkzz/vee@main'
    '.github/workflows/b.yml':
        - 'gkzz/vee@main'
dependencies:
`;
const entry = `    'gkzz/vee@main':
        ref: 'main'
        commit: 'sha1-${sha}'
        owner_id: 38461277
        repo_id: 1486513884
`;
const other = entry.replace('gkzz/vee', 'gkzz/vee-example');
const extract = text => extractPackageFile(text, file, manager)?.deps ?? [];

const current = extract(readFileSync('/work/' + file, 'utf8'));
assert.equal(current.length, 1);
assert.equal(current[0].depName, 'gkzz/vee');

for (const text of [
  refs, '', other, entry.replace('gkzz/vee', 'another/tool'),
  ...['v0.0.1', 'other-branch'].map(ref => entry.replaceAll('main', ref)),
  entry.replace('@main', '@other'), entry.replace("ref: 'main'", "ref: 'other'"),
  ...[sha.slice(1), sha + 'a', 'z'.repeat(40)].map(value => entry.replace(sha, value)),
]) {
  assert.equal(extract(text).length, 0, text);
}

// Both composite actions share the repository entry. Even an unrelated
// dependency with the same digest must remain byte-for-byte unchanged.
GlobalConfig.set({ localDir: mkdtempSync('/tmp/vee-lock-') });
for (const prefix of [refs, refs + other]) {
  for (const eol of ['\n', '\r\n']) {
    const content = (prefix + entry).replaceAll('\n', eol);
    const deps = extract(content);
    assert.equal(deps.length, 1);
    const [dep] = deps;
    assert.equal(dep.depName, 'gkzz/vee');
    assert.equal(dep.datasource, 'github-digest');
    assert.equal(dep.currentValue, 'main');
    assert.equal(dep.currentDigest, sha);
    const updated = await doAutoReplace({
      ...manager, ...dep, manager: 'regex', packageFile: file,
      depIndex: 0, newDigest: next, newValue: 'main',
    }, content, false);
    assert.equal(updated, (prefix + entry.replace(sha, next)).replaceAll('\n', eol));
  }
}
console.log('vee lock extraction and replacement passed');
