#!/bin/zsh
set -euo pipefail

data=$(
  /usr/bin/curl -fsS --max-time 10 --retry 2 --retry-max-time 20 --retry-connrefused 'http://127.0.0.1:8899/widget.json?view=desktop' |
    /usr/bin/jq -ce 'select((.today | type == "object") and (.week | type == "array"))
      | {today,week,claude_limit,codex_limit,all_time,power,power_daily,
         codex_api_value: (.codex_api_value | if type == "object" then {usd,priced_tokens} else null end)}'
)
for delay in 0 2 5; do
  sleep "$delay"
  if /usr/bin/jq -n --arg content "$data" '{files:{"powvy-credit-data.json":{content:$content}}}' |
    /usr/local/bin/gh api --method PATCH /gists/494784b4d08df1191bf6a35a0820c9cb --input - >/dev/null; then
    exit 0
  fi
done
exit 1
