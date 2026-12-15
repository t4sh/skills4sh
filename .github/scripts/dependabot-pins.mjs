// A Dependabot pin refresh changes only the SHA and release comment of
// existing workflow steps. Anything else gets the regular PR audit.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const pin = /^(?<step>      (?:- |  )uses: [\w.-]+(?:\/[\w.-]+)+@)(?<sha>[a-f0-9]{40}) # (?<label>[\w./-]+@)?v\d+\.\d+\.\d+$/;

function changedPinsOnly(before, after) {
  const oldLines = before.split("\n");
  const newLines = after.split("\n");
  if (oldLines.length !== newLines.length || before === after) return false;
  return oldLines.every((line, i) => {
    if (line === newLines[i]) return true;
    const oldPin = pin.exec(line)?.groups;
    const newPin = pin.exec(newLines[i])?.groups;
    return oldPin && newPin && oldPin.step === newPin.step &&
      oldPin.sha !== newPin.sha && oldPin.label === newPin.label;
  });
}

export function isDependabotPinUpdate(author, rawDiff, readBlob) {
  if (author !== "dependabot[bot]" || !rawDiff) return false;
  // git diff --raw with renames disabled. Require an ordinary file both
  // before and after, so additions, deletions and mode changes fail closed.
  return rawDiff.replace(/\n$/, "").split("\n").every(record => {
    const match = /^:100644 100644 ([a-f0-9]{40}) ([a-f0-9]{40}) M\t\.github\/workflows\/[\w.-]+\.ya?ml$/.exec(record);
    return match && changedPinsOnly(readBlob(match[1]), readBlob(match[2]));
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
  const [base, head] = process.argv.slice(2);
  const diff = git("diff", "--raw", "--no-abbrev", "--no-renames", base, head, "--");
  const onlyPins = isDependabotPinUpdate(process.env.PR_AUTHOR, diff, sha => git("cat-file", "blob", sha));
  process.exitCode = onlyPins ? 0 : 1;
}
