import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// Guard the written policy. The build-default-scan eval checks agent behavior.
test('Build excludes dotenv names before reading default sources', () => {
  const skill = readFileSync('skills/agent-memory/SKILL.md', 'utf8');
  const build = skill.split('## Operation: Build\n')[1].split('\n2.')[0];
  assert.match(build, /before opening files or searching their contents, exclude `\.env` and `\.env\.\*`/i);
  const sources = build.split('Scan the remaining ')[1];
  assert.match(sources, /Markdown/);
  assert.doesNotMatch(sources, /\.env/);
});
