#!/bin/sh
# Self-contained probe runner: install if needed, start Vite, run probe.mjs,
# stop Vite, then run the bundle-size builds.
set -u

HERE=$(cd "$(dirname "$0")" && pwd)
cd "$HERE" || exit 1

PORT=5181
VITE_PID=""

cleanup() {
  if [ -n "$VITE_PID" ]; then
    kill "$VITE_PID" 2>/dev/null
    wait "$VITE_PID" 2>/dev/null
    VITE_PID=""
  fi
}
trap cleanup EXIT INT TERM

echo "== versions =="
node -v
npm -v

if [ ! -d node_modules/@ui-sdk/react ] || [ ! -d node_modules/playwright-core ]; then
  echo "== installing pinned packages =="
  npm install --save-exact --no-audit --no-fund \
    @ui-sdk/react@0.1.0-beta.25 \
    @ui-sdk/core@0.1.0-beta.25 \
    react@19.3.1 \
    react-dom@19.3.1 || exit 1
  npm install --save-dev --save-exact --no-audit --no-fund \
    vite @vitejs/plugin-react playwright-core typescript || exit 1
fi

echo "== installed =="
npm ls react react-dom @ui-sdk/react @ui-sdk/core --depth=0

if command -v curl >/dev/null 2>&1 && curl -sf -o /dev/null "http://localhost:$PORT/"; then
  echo "ERROR: something is already listening on port $PORT; stop it and rerun." >&2
  exit 1
fi

echo "== starting vite on port $PORT =="
./node_modules/.bin/vite --port "$PORT" --strictPort > vite.log 2>&1 &
VITE_PID=$!

READY=0
i=0
while [ "$i" -lt 150 ]; do
  if curl -sf -o /dev/null "http://localhost:$PORT/"; then
    READY=1
    break
  fi
  i=$((i + 1))
  sleep 0.2
done
if [ "$READY" -ne 1 ]; then
  echo "ERROR: vite did not become ready on http://localhost:$PORT/" >&2
  cat vite.log >&2
  exit 1
fi
echo "vite ready (pid $VITE_PID)"

echo
echo "== probe.mjs (round 1) =="
node probe.mjs
PROBE_STATUS=$?

echo
echo "== round2.mjs (round 2) =="
node round2.mjs
ROUND2_STATUS=$?

echo
echo "== stopping vite =="
cleanup

echo
echo "== bundle.mjs (Probe E) =="
node bundle.mjs
BUNDLE_STATUS=$?

echo
echo "== exit status: probe.mjs $PROBE_STATUS, round2.mjs $ROUND2_STATUS, bundle.mjs $BUNDLE_STATUS =="
if [ "$PROBE_STATUS" -ne 0 ]; then
  exit "$PROBE_STATUS"
fi
if [ "$ROUND2_STATUS" -ne 0 ]; then
  exit "$ROUND2_STATUS"
fi
exit "$BUNDLE_STATUS"
