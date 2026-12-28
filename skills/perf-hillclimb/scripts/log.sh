#!/usr/bin/env bash
# Append one sanitized row to an append-only TSV decision/experiment log.
# Usage: log.sh <file.tsv> <phase> <decision> <why> <evidence> <result>
# Protects against spreadsheet formula injection (=, +, -, @) and strips tabs/newlines.
set -euo pipefail

if [ "$#" -ne 6 ]; then
  echo "usage: $0 <file.tsv> <phase> <decision> <why> <evidence> <result>" >&2
  exit 2
fi

file="$1"
shift

clean() {
  local v="$1"
  v="${v//$'\t'/ }"
  v="${v//$'\r'/ }"
  v="${v//$'\n'/ }"
  case "$v" in
    =*|+*) v="'$v" ;;
    -*|@*) v="'$v" ;;
  esac
  printf '%s' "$v"
}

mkdir -p "$(dirname "$file")"
if [ ! -e "$file" ] || [ ! -s "$file" ]; then
  printf 'ts\tphase\tdecision\twhy\tevidence\tresult\n' >> "$file"
fi

ts="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
printf '%s\t%s\t%s\t%s\t%s\t%s\n' \
  "$ts" \
  "$(clean "$1")" \
  "$(clean "$2")" \
  "$(clean "$3")" \
  "$(clean "$4")" \
  "$(clean "$5")" >> "$file"
