# GitHub releases

The collection version lives in the private root `package.json`. Each skill carries its own version. GitHub Releases are the only release channel. The [Skills CLI and manual copies](../README.md#install-and-try-it) both use the GitHub source. Keep old npm versions available for pinned users.

## Release PR

1. Start from current `main`. Choose an unused version and update `package.json`, the root `package-lock.json`, `.claude-plugin/marketplace.json`, `.cursor-plugin/plugin.json` and `CHANGELOG.md`. Follow the [authoring standard](SKILL_AUTHORING_STANDARD.md) for skill versions and hashes.
2. Follow the [contributor setup](../CONTRIBUTING.md#changing-scripts-bin). Run the local checks below. The archive check reads **committed HEAD**. Use the working-tree checks for drafts and rerun the archive check on the final commit.
3. Open a PR, include the review evidence and wait for protected checks. Squash through GitHub. Never create the tag before that version reaches `main`.

```bash
npm ci --ignore-scripts --no-audit --no-fund
npm run check:skill-standard
npm run check:drift
npm run check:guardskills
node bin/hash-check.mjs
bash .github/scripts/verify-versions.sh
npm test
git diff --check
bash .github/scripts/check-bin-tag-parity.sh
npm run check:distribution
```

The archive must contain exactly the locked skill folders with entrypoints, licenses and matching file inventories and hashes. Resolve any mismatch before tagging. The signed tree carries the version-1 folder digests. A consumer's Skills CLI lock may use another format. Compare the actual paths and bytes.

## Preflight before tagging

Use a clean, synchronized checkout with the configured signing key, local signature verifier, GitHub access and full history. Stop on any failed check. Verify that neither a local nor remote tag nor a GitHub release exists for this version. Distinguish a missing release from authentication or network errors.

```bash
git fetch origin main --tags
git switch main
git merge --ff-only origin/main
test -z "$(git status --porcelain)"
test "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)"
version=$(node -p "require('./package.json').version")
tag="v$version"
git tag --list "$tag"
git ls-remote origin "refs/tags/$tag"
gh release view "$tag"
bash .github/scripts/verify-versions.sh
bash .github/scripts/check-bin-tag-parity.sh
npm run check:distribution
```

Both tag queries must succeed with empty output. The release lookup must report that the release was not found. Check the merged changelog and the commit's GitHub verification before proceeding.

## Create and push the tag

```bash
git tag -s "$tag" -m "$tag"
RELEASE_TAG="$tag" npm run check:release
git push origin "refs/tags/$tag"
```

Locally, `check:release` verifies the annotated tag's signature, version and target. On a tag push, [Release Guards](../.github/workflows/release.yml) additionally checks the tag object and commit verification through GitHub's read-only API. Wait for successful tag checks on this exact commit. Inspect the event and ref to distinguish a tag run from a branch run on the same commit.

## Publish and verify

Write release notes with the skill versions, user-visible changes, migration steps and any known limitations. Save them in a local file and set `notes` to its path. Use the existing tag.

```bash
gh release create "$tag" --verify-tag --title "$tag" --notes-file "$notes"
gh release view "$tag" --json tagName,url,isDraft,isPrerelease
```

Download both GitHub source archives to fresh directories. Check the tag and commit first. Compare each extracted `skills/` tree and integrity metadata with the verified checkout. Refuse symlinks or extra files. Test a full-folder manual copy and a Skills CLI install in separate empty projects. Compare files, including references, assets and licenses. Confirm no npm publication ran.

## Recovery

Stop on a signature, target, parity or archive mismatch. Preserve the last verified release. If publication fails after a correct tag push, inspect existing tag and release state before retrying the failed step. Never move or reuse a published tag. Repair content through a new reviewed PR and version.
