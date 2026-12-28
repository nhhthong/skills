#!/usr/bin/env bash
# Read-only git worktree safety audit (adapted from pstack worktree-audit.sh).
# Lists every non-main worktree with disk size, merge status, WIP vs untracked scratch,
# remote push status, optional GitHub PR state (handles squash merges), and safety bucket.
# Usage: worktree-audit.sh [base-ref]
# `safe` means nothing is lost by `git worktree remove`: no changed or new file, and every commit is in the base ref
# or in the merged PR. A worktree git cannot read is `review`, and the audit goes on.
set -euo pipefail

base="${1:-$(git symbolic-ref --short refs/remotes/origin/HEAD 2>/dev/null | sed 's#^origin/##' || echo main)}"
if ! git rev-parse --verify --quiet "${base}^{commit}" >/dev/null; then
  echo "worktree-audit: base ref '${base}' does not exist" >&2
  exit 1
fi
here="$(git rev-parse --show-toplevel)"
main_root="$(git worktree list --porcelain | sed -n '1s/^worktree //p')"
has_gh=0
command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1 && has_gh=1

printf 'bucket\tsize\tbranch\tmerged\twip\tremote\tpr\tpath\n'

git worktree list --porcelain | awk '/^worktree /{print substr($0,10)}' | while IFS= read -r wt; do
  if [ "$wt" = "$main_root" ] || [ "$wt" = "$here" ]; then continue; fi
  [ -d "$wt" ] || continue

  size="$( { du -sh "$wt" 2>/dev/null || true; } | awk '{print $1}')"
  if ! git -C "$wt" rev-parse --verify --quiet HEAD >/dev/null 2>&1 || ! git -C "$wt" status --porcelain >/dev/null 2>&1; then
    printf 'review\t%s\t-\t-\tunreadable\t-\t-\t%s\n' "${size:--}" "$wt"
    continue
  fi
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
    if ! git -C "$wt" config --get "branch.${branch}.merge" >/dev/null 2>&1; then
      remote="no-remote"
    elif ! upstream="$(git -C "$wt" rev-parse --verify --quiet '@{upstream}' 2>/dev/null)"; then
      remote="gone"
    else
      ahead="$(git -C "$wt" rev-list --count "${upstream}..HEAD" 2>/dev/null || echo '?')"
      remote="$( [ "$ahead" = "0" ] && echo pushed || echo "ahead:${ahead}" )"
    fi
  fi

  pr="-"
  pr_head=""
  if [ "$has_gh" -eq 1 ] && [ "$branch" != "detached" ]; then
    found="$(gh pr list --head "$branch" --state all --limit 1 --json number,state,headRefOid --jq '.[] | "#\(.number):\(.state) \(.headRefOid)"' 2>/dev/null || true)"
    if [ -n "$found" ]; then
      pr="${found%% *}"
      pr_head="${found#* }"
    fi
  fi

  bucket="review"
  if [ "$tracked_dirty" -gt 0 ] || [ "$untracked" -gt 0 ]; then
    bucket="hold-wip"
  elif echo "$pr" | grep -q ':OPEN$'; then
    bucket="hold-open-pr"
  elif [ "$merged" = "yes" ]; then
    bucket="safe"
  elif echo "$pr" | grep -q ':MERGED$' && [ "$pr_head" = "$(git -C "$wt" rev-parse HEAD)" ]; then
    # A squash merge leaves the commits out of the base; they are safe only when the PR held all of them.
    bucket="safe"
  fi

  printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$bucket" "${size:--}" "$branch" "$merged" "$wip" "$remote" "$pr" "$wt"
done
