import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';

test('release verification rejects a mismatched version, lightweight, unsigned and wrong-target tag', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'tag-check-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const env = { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' };
  for (const key of ['GITHUB_ACTIONS', 'GITHUB_REPOSITORY', 'GITHUB_TOKEN', 'GIT_DIR', 'GIT_INDEX_FILE', 'GIT_WORK_TREE']) delete env[key];
  const git = (...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim();
  const check = (version, tag, expected) => {
    writeFileSync(join(cwd, 'package.json'), JSON.stringify({ version }));
    const result = spawnSync(process.execPath, [resolve('bin/release-check.mjs')], {
      cwd, env: { ...env, RELEASE_TAG: tag }, encoding: 'utf8',
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, expected);
  };
  git('init', '-q');
  // Use the existing history read-only. No new commits, remotes, keys or network.
  const source = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-path', 'objects'], { encoding: 'utf8' }).trim();
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  env.GIT_ALTERNATE_OBJECT_DIRECTORIES = source;
  git('update-ref', 'HEAD', head);
  check('1.0.0', 'v1.0.1', /release tag must be v1.0.0/);
  git('tag', 'v1.0.0');
  check('1.0.0', 'v1.0.0', /annotated signed tag/);
  git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'tag', '-a', 'v1.0.1', '-m', 'unsigned');
  check('1.0.1', 'v1.0.1', /locally verifiable/);
  git('tag', 'v1.0.2', 'HEAD^');
  check('1.0.2', 'v1.0.2', /HEAD must match/);
});
