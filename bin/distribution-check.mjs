#!/usr/bin/env node
// Check the committed tree as shipped by git archive, without modifying the checkout.
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runDriftChecks } from './drift-check.mjs';

export async function checkDistribution(root) {
  const readJson = async name => JSON.parse(await readFile(join(root, name), 'utf8'));
  const pkg = await readJson('package.json');
  if (pkg.private !== true || pkg.bin || pkg.scripts?.prepublishOnly) {
    throw new Error('The development project must be private and have no installer or publish hook');
  }
  const lock = await readJson('skills-lock.json');
  const names = Object.keys(lock.skills);
  if (!names.length) throw new Error('The collection must contain skills');
  const dir = join(root, 'skills');
  for (const entry of await readdir(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isDirectory() && !entry.isFile()) throw new Error('Unexpected file type: ' + entry.name);
    if (['node_modules', '.git', '__pycache__', '.DS_Store'].includes(entry.name) || entry.name.endsWith('.pyc')) {
      throw new Error('Untracked by the integrity checks: ' + entry.name);
    }
  }
  const { errors, skills } = await runDriftChecks(root);
  if (errors.length) throw new Error(errors.join('\n'));
  for (const skill of skills) {
    for (const file of ['SKILL.md', 'LICENSE']) {
      const path = join(dir, skill, file);
      const info = await stat(path);
      if (!info.isFile() || !info.size) throw new Error('Missing or empty ' + path);
    }
  }
  execFileSync(process.execPath, [fileURLToPath(new URL('./hash-check.mjs', import.meta.url)), '--root', root]);
  return skills;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = await mkdtemp(join(tmpdir(), 'skills4sh-archive-'));
  try {
    const head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    const entries = execFileSync('git', ['ls-tree', '-r', '-z', head], { encoding: 'utf8' });
    for (const entry of entries.split('\0')) {
      if (entry && !/^100(644|755) blob /.test(entry)) throw new Error('Unexpected archive entry: ' + entry);
    }
    const archive = join(root, 'source.tar');
    execFileSync('git', ['archive', '--format=tar', '--output', archive, head]);
    const extracted = join(root, 'source');
    await mkdir(extracted);
    execFileSync('tar', ['-xf', archive, '-C', extracted]);
    const skills = await checkDistribution(extracted);
    console.log('✓ Verified git archive HEAD for ' + skills.length + ' skills');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
