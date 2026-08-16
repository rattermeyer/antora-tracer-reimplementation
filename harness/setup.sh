#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

read_config() {
  node --input-type=commonjs -e "console.log(require('./config.json').$1)"
}

REF="${AT_REF:-$(read_config antoraTracerRef)}"
VERSION="${AT_VERSION:-$(read_config antoraTracerVersion)}"
REPO="${AT_REPO:-$(read_config antoraTracerRepo)}"

echo "Cloning example site @ $REF ..."
rm -rf fixtures/antora-tracer
git clone --quiet --depth 1 --branch "$REF" "$REPO" fixtures/antora-tracer

echo "Keeping only the example site; removing reference implementation, tooling, and git history ..."
find fixtures/antora-tracer -mindepth 1 -maxdepth 1 ! -name examples -exec rm -rf {} +

echo "Removing reference runner and committed matrix outputs ..."
rm -rf \
  fixtures/antora-tracer/examples/run-example.js \
  fixtures/antora-tracer/examples/tracer/modules/ROOT/attachments/traceability

echo "Re-initializing a clean git repo (example site only) so Antora can use it as a content source ..."
(
  cd fixtures/antora-tracer
  git init -q
  git add -A
  git -c user.email=harness@local -c user.name=harness commit -q -m "example site snapshot"
)

echo "Installing reference tool antora-tracer@$VERSION ..."
npm install --no-audit --no-fund --save-exact "antora-tracer@$VERSION" >/dev/null

echo "Extracting requirements spec ..."
node harness/extract-spec.mjs

echo "Setup complete. Next: node harness/generate-golden.mjs"
