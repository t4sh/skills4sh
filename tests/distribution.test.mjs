import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, mkdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import test from 'node:test';
import { checkDistribution } from '../bin/distribution-check.mjs';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'distribution-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const file of ['skills', 'skills-lock.json', '.security', '.claude-plugin', '.cursor-plugin',
    'README.md', 'AGENTS.md', 'SECURITY.md', 'package.json']) {
    cpSync(file, join(dir, file), { recursive: true, filter: path => !path.endsWith('__pycache__') && !path.endsWith('.DS_Store') });
  }
  return dir;
}

test('distribution requires the complete collection and a private development project', async t => {
  const root = fixture(t);
  const skills = await checkDistribution(root);
  assert.ok(skills.includes('agent-memory'));
  const unexpected = join(root, 'skills/unexpected');
  mkdirSync(unexpected);
  await assert.rejects(checkDistribution(root), /unexpected/);
  rmSync(unexpected, { recursive: true });
  writeFileSync(join(root, 'package.json'), '{"private":false}');
  await assert.rejects(checkDistribution(root), /private/);
});

test('a missing locked skill cannot pass by hashing just the remaining folders', async t => {
  const root = fixture(t);
  rmSync(join(root, 'skills/agent-memory'), { recursive: true });
  await assert.rejects(checkDistribution(root), /entries must match/);
});

test('distribution compares file names as well as content and rejects symlinks', async t => {
  const root = fixture(t);
  const dir = join(root, 'skills/agent-memory');
  const license = join(dir, 'LICENSE');
  const extra = join(dir, 'other');
  symlinkSync(license, extra);
  await assert.rejects(checkDistribution(root), /Unexpected file type/);
  rmSync(extra);
  writeFileSync(extra, 'extra');
  await assert.rejects(checkDistribution(root), /inventory/);
  renameSync(license, extra);
  await assert.rejects(checkDistribution(root), /inventory/);
  rmSync(extra);
  await assert.rejects(checkDistribution(root), /inventory/);
  writeFileSync(license, 'changed');
  await assert.rejects(checkDistribution(root), /hash mismatch/);
});
