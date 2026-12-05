#!/bin/sh
set -eu
# Split literals so the regression test does not itself publish removed details.
number='86187''07737002'
school='Jumeirah'' College'
if git grep -n -I -E "$number|$school" -- . ':!trending/**'; then
  echo 'Private contact or school remains in tracked files' >&2
  exit 1
fi
