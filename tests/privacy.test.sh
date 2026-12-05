#!/bin/sh
set -eu
if [ "$(git rev-parse --is-inside-work-tree 2>/dev/null)" != true ]; then
  echo 'Unable to check privacy: not a git work tree' >&2
  exit 2
fi
# Split literals so the regression test does not itself publish removed details.
number='86187''07737002'
school='Jumeirah'' College'
if git grep -n -I -E "$number|$school" -- . ':!trending/**'; then
  echo 'Private contact or school remains in tracked files' >&2
  exit 1
else
  status=$?
  if [ "$status" -ne 1 ]; then
    echo 'Unable to check privacy: git grep failed' >&2
    exit 2
  fi
fi
