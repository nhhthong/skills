#!/usr/bin/env bash
# Read-only git worktree safety audit (adapted from pstack worktree-audit.sh).
# Lists every non-main worktree with disk size, merge status, WIP vs untracked scratch,
# remote push status, optional GitHub PR state (handles squash merges), and safety bucket.
# Usage: worktree-audit.sh [base-ref]
set -euo pipefail

base="${1:-$(git symbolic-ref --short refs/remotes/origin/HEAD 2>/dev/null | sed 's#^origin/##' || echo main)}"
main_root="$(git rev-parse --show-toplevel)"
has_gh=0
command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1 && has_gh=1

printf 'bucket\tsize\tbranch\tmerged\twip\tremote\tpr\tpath\n'

git worktree list --porcelain | awk '/^worktree /{print substr($0,10)}' | while IFS= read -r wt; do
  [ "$wt" = "$main_root" ] && continue
  [ -d "$wt" ] || continue

  size="$(du -sh "$wt" 2>/dev/null | awk '{print $1}')"
  branch="$(git -C "$wt" symbolic-ref --short HEAD 2>/dev/null || echo detached)"

  merged="no"
  if git -C "$wt" merge-base --is-ancestor HEAD "$base" 2>/dev/null; then
    merged="yes"
  fi

  tracked_dirty="$(git -C "$wt" status --porcelain --untracked-files=no 2>/dev/null | wc -l | tr -d ' ')"
  untracked="$(git -C "$wt" ls-files --others --exclude-standard 2>/dev/null | wc -l | tr -d ' ')"
  wip="wip:${tracked_dirty},scratch:${untracked}"

  remote="detached"
  if [ "$branch" != "detached" ]; then
    upstream="$(git -C "$wt" rev-parse --abbrev-ref '@{upstream}' 2>/dev/null || true)"
    if [ -z "$upstream" ]; then
      remote="no-remote"
    else
      ahead="$(git -C "$wt" rev-list --count "${upstream}..HEAD" 2>/dev/null || echo 0)"
      remote="$( [ "$ahead" = "0" ] && echo pushed || echo "ahead:${ahead}" )"
    fi
  fi

  pr="-"
  if [ "$has_gh" -eq 1 ] && [ "$branch" != "detached" ]; then
    pr="$(gh pr list --head "$branch" --state all --limit 1 --json number,state --jq '.[0] | "#\(.number):\(.state)"' 2>/dev/null || echo -)"
    [ -z "$pr" ] && pr="-"
  fi

  bucket="review"
  if [ "$tracked_dirty" -gt 0 ]; then
    bucket="hold-wip"
  elif echo "$pr" | grep -q ':OPEN$'; then
    bucket="hold-open-pr"
  elif [ "$merged" = "yes" ] || echo "$pr" | grep -q ':MERGED$'; then
    bucket="safe"
  fi

  printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$bucket" "$size" "$branch" "$merged" "$wip" "$remote" "$pr" "$wt"
done
