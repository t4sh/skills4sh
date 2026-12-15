#!/usr/bin/env bash
# Keep the development tools in sync with the signed collection version.
set -euo pipefail

pkg_version=$(python3 -c "import json; print(json.load(open('package.json'))['version'])")
tag="v$pkg_version"

# Check both the working tree and the index.
if ! git diff --quiet -- bin/ 2>/dev/null; then
  echo "✗ Uncommitted changes in bin/ — commit before checking a release."
  git status --short bin/
  exit 1
fi
if ! git diff --quiet --cached -- bin/ 2>/dev/null; then
  echo "✗ Staged but uncommitted changes in bin/ — commit before checking a release."
  git status --short bin/
  exit 1
fi

# 2. If the tag already exists, bin/ must match it.
if git rev-parse --verify --quiet "refs/tags/$tag" >/dev/null 2>&1; then
  if ! git diff --quiet "$tag" -- bin/; then
    echo "✗ bin/ differs from tag $tag — bump the collection version."
    echo "  Changed since $tag:"
    git diff --stat "$tag" -- bin/
    exit 1
  fi
  echo "✓ bin/ matches tag $tag"
else
  echo "✓ No tag $tag yet — new collection version $pkg_version"
fi
