#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

SESSION="auth-gateway"

tmux kill-session -t "$SESSION" 2>/dev/null || true

tmux new-session -d -s "$SESSION"

tmux split-window -h -t "$SESSION":0.0
tmux split-window -h -f -t "$SESSION":0.0
tmux split-window -v -f -l 70% -t "$SESSION":0.0

tmux send-keys -t "$SESSION":0.0 \
  'PORT=8082 NAME=homepage node --watch src/mock.js' C-m

tmux send-keys -t "$SESSION":0.1 \
  'PORT=8083 NAME=recipiz node --watch src/mock.js' C-m

tmux send-keys -t "$SESSION":0.2 \
  'node --watch src/mock-authelia.js' C-m

tmux send-keys -t "$SESSION":0.3 \
  'npm start' C-m

tmux select-pane -t "$SESSION":0.3
tmux attach-session -t "$SESSION"
