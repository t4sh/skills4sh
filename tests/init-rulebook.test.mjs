import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(`skills/init-rulebook/${path}`, 'utf8');
const loader = read('SKILL.md').split(/^---$/m).slice(2).join('---').trim();
const onboarding = read('references/onboarding.md');

test('startup fits the narrow reference budget and leaves the mode table in onboarding', () => {
  const words = loader.split(/\s+/).length;
  assert.ok(words <= 700, `Startup body has ${words} words. Keep maintenance details in onboarding.`);
  assert.doesNotMatch(loader, /^\| .*`init-rulebook:/m);
  const modes = [...onboarding.matchAll(/^\| `init-rulebook: ([a-z-]+)` \|/gm)].map(match => match[1]);
  assert.deepEqual(modes.sort(), ['fine-tune', 'link-dot-files', 'load', 'setup', 'status', 'update']);
  for (const mode of modes) assert.ok(loader.includes('`' + mode + '`'), `Missing route to ${mode}`);
});

test('the loader regression cases retain their replay inputs', () => {
  const { cases } = JSON.parse(read('assets/evals/scenarios.json'));
  const required = {
    'load-custom-pointer': ['host/startup.md', 'project/AGENTS.md'],
    'load-truncated-read': ['session.json'],
    'status-inventory-errors': ['ruleset/rules/orphan.md'],
    'compaction-recovery': ['host/startup.md', 'prior-context.json'],
    'compaction-mid-operation': ['prior-context.json', 'release/state.json', 'ruleset/rules/publish.md'],
    'action-gate-now': ['ruleset/rules/publish.md'],
    'action-gate-production-now': ['ruleset/rules/ops.md', 'ruleset/rules/publish.md'],
  };
  for (const [id, paths] of Object.entries(required)) {
    const scenario = cases.find(item => item.id === id);
    for (const path of ['ruleset/AGENTS.md', ...paths]) {
      assert.ok(scenario?.files[path], `${id} needs ${path}`);
    }
  }
});
