import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { isDependabotPinUpdate } from "../.github/scripts/dependabot-pins.mjs";
import { runPrSkillAuditCheck } from "../bin/pr-skill-audit-check.mjs";

const VALID_BODY = `## Skill authoring audit

- [x] Standard-derived checklist was completed before patching.
- [x] Evidence table was prepared before edits.
- [x] Mechanical grep/checks were run for every objective rule touched.

| Standard-derived check | Evidence gathered before edits | Mechanical command or grep | Result | Patch/decision |
|---|---|---|---|---|
| Frontmatter contract | bin/skill-standard-check.mjs:10-14 | npm run check:skill-standard | pass | no patch |
`;

describe("pr-skill-audit-check", () => {
  test("push events do not require a PR audit packet", () => {
    const result = runPrSkillAuditCheck({ body: "", changedFiles: ["skills/demo/SKILL.md"], eventName: "push" });
    assert.equal(result.required, false);
    assert.deepEqual(result.errors, []);
  });

  test("unrelated PRs do not require a PR audit packet", () => {
    const result = runPrSkillAuditCheck({ body: "", changedFiles: ["README.md"], eventName: "pull_request" });
    assert.equal(result.required, false);
    assert.deepEqual(result.errors, []);
  });

  test("skill PRs require checked attestations and a filled evidence table", () => {
    const result = runPrSkillAuditCheck({ body: VALID_BODY, changedFiles: ["skills/demo/SKILL.md"], eventName: "pull_request" });
    assert.equal(result.required, true);
    assert.deepEqual(result.errors, []);
  });

  test("skill PRs reject missing checked attestations", () => {
    const result = runPrSkillAuditCheck({
      body: VALID_BODY.replace("- [x] Evidence table was prepared before edits.\n", ""),
      changedFiles: ["skills/demo/SKILL.md"],
      eventName: "pull_request",
    });
    assert.ok(result.errors.some((error) => error.includes("evidence table before edits")), result.errors.join("\n"));
  });

  test("skill PRs reject placeholder-only evidence tables", () => {
    const body = VALID_BODY.replace(
      "| Frontmatter contract | bin/skill-standard-check.mjs:10-14 | npm run check:skill-standard | pass | no patch |",
      "| <!-- required --> | <!-- required --> | <!-- required --> | <!-- required --> | <!-- required --> |",
    );
    const result = runPrSkillAuditCheck({ body, changedFiles: ["docs/SKILL_AUTHORING_STANDARD.md"], eventName: "pull_request" });
    assert.ok(result.errors.some((error) => error.includes("missing filled evidence table row")), result.errors.join("\n"));
  });
});

describe("Dependabot workflow pin updates", () => {
  const oldSha = "a".repeat(40);
  const newSha = "b".repeat(40);
  const step = "        uses: actions/setup-node@";
  const before = step + oldSha + " # v7.1.0\n";
  const after = step + newSha + " # v7.2.0\n";
  const record = `:100644 100644 ${oldSha} ${newSha} M\t.github/workflows/validate.yml\n`;
  function eligible({ author = "dependabot[bot]", diff = record, oldText = before, newText = after } = {}) {
    return isDependabotPinUpdate(author, diff, sha => sha === oldSha ? oldText : newText);
  }

  test("allows grouped SHA updates to the same existing steps", () => {
    const diff = record + record.replace("validate.yml", "guardskills.yml");
    assert.equal(eligible({ diff }), true);
    assert.equal(eligible({ oldText: before.replace("  uses:", "- uses:"),
      newText: after.replace("  uses:", "- uses:") }), true);
    assert.equal(eligible({ oldText: before.replace("# v", "# actions/setup-node@v"),
      newText: after.replace("# v", "# actions/setup-node@v") }), true);
  });

  test("keeps the normal audit for humans, mixed changes and file operations", () => {
    assert.equal(eligible({ author: "maintainer" }), false);
    assert.equal(eligible({ diff: "" }), false);
    assert.equal(eligible({ diff: record + record.replace(".github/workflows/validate.yml", "skills/demo/SKILL.md") }), false);
    for (const diff of [record.replace(" M\t", " A\t"), record.replace("100644", "100755")]) {
      assert.equal(eligible({ diff }), false);
    }
  });

  test("rejects workflow logic changes, action substitutions and unpinned refs", () => {
    for (const newText of [
      after.replace("actions/setup-node", "other/setup-node"),
      after.replace(newSha, "v7"), after.replace(newSha, oldSha),
      after + "permissions: write-all\n", after + after, "", before,
    ]) {
      assert.equal(eligible({ newText }), false, newText);
    }
    assert.equal(eligible({
      oldText: before + "permissions: read-all\n",
      newText: after + "permissions: write-all\n",
    }), false);
  });
});
