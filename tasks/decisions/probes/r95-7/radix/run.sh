#!/bin/zsh
set -u
set -o pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
PORT=5199
LOG="$DIR/vite.log"
OUT="$DIR/probe-output.txt"

cd "$DIR" || exit 1

if [ ! -d node_modules ]; then
  echo "node_modules missing; run: npm install" >&2
  exit 1
fi

./node_modules/.bin/vite --port "$PORT" --strictPort >"$LOG" 2>&1 &
VITE_PID=$!

cleanup() {
  if kill -0 "$VITE_PID" 2>/dev/null; then
    kill "$VITE_PID" 2>/dev/null
    wait "$VITE_PID" 2>/dev/null
  fi
}
trap cleanup EXIT INT TERM

for i in $(seq 1 100); do
  if curl -sf "http://localhost:$PORT/" >/dev/null 2>&1; then
    break
  fi
  if ! kill -0 "$VITE_PID" 2>/dev/null; then
    echo "vite died; log:" >&2
    cat "$LOG" >&2
    exit 1
  fi
  sleep 0.1
done

if ! curl -sf "http://localhost:$PORT/" >/dev/null 2>&1; then
  echo "vite did not become ready on port $PORT; log:" >&2
  cat "$LOG" >&2
  exit 1
fi

node probe.mjs 2>&1 | tee "$OUT"
STATUS=${pipestatus[1]}

echo ""
echo "probe output saved to $OUT"
exit "$STATUS"
