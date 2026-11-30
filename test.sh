#!/usr/bin/env bash
set -euo pipefail

URL="http://127.0.0.1:8090"
failed=0

test_request() {
  local expected="$1"
  local domain="$2"
  local session="$3"
  local path="$4"

  local status

  status=$(curl -s -o /dev/null -w '%{http_code}' \
    -H "Host: $domain.test" \
    -b "mock_session=$session" \
    "$URL$path")

  if [[ "$status" == "$expected" ]]; then
    printf '\033[32mPASS\033[0m'
  else
    printf '\033[31mFAIL\033[0m'
    failed=1
  fi

  printf ' %-10s %-10s %-18s %s (expected %s)\n' \
    "$domain" "$session" "$path" "$status" "$expected"
}

# Required authentication
test_request 302 homepage anonymous /
test_request 200 homepage admin /
test_request 403 homepage recipiz /
test_request 403 homepage guest /

# Optional authentication
test_request 200 recipiz anonymous /
test_request 200 recipiz admin /
test_request 200 recipiz recipiz /
test_request 200 recipiz guest /

# Login routes
test_request 302 homepage anonymous /_auth/login
test_request 302 recipiz anonymous /_auth/login

# Identity routes
test_request 200 homepage anonymous /_auth/me
test_request 200 homepage recipiz /_auth/me
test_request 200 recipiz anonymous /_auth/me
test_request 200 recipiz recipiz /_auth/me

# Unknown domain
test_request 404 unknown anonymous /

exit "$failed"
