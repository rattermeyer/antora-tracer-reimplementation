#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

PLAYBOOK="${1:-implementation/antora-playbook.yml}"

if [[ ! -f "$PLAYBOOK" ]]; then
  echo "Playbook not found: $PLAYBOOK"
  echo "Deliverable: an Antora playbook at implementation/antora-playbook.yml"
  echo "Start from harness/antora-playbook.template.yml and register your extension."
  exit 1
fi

IMPL_DIR="$(cd "$(dirname "$PLAYBOOK")" && pwd)"

echo "Building example site with the reimplementation extension ..."
if ! (cd "$IMPL_DIR" && npx antora "$(basename "$PLAYBOOK")"); then
  echo "BUILD FAILED: npx antora exited non-zero"
  exit 1
fi

echo "Locating generated matrix CSVs ..."
MATRIX_CSV=$(find "$IMPL_DIR" -name 'matrix-requirements-to-design.csv' | head -1)
if [[ -z "$MATRIX_CSV" ]]; then
  echo "BUILD PASSED but no matrix CSVs were generated in the site output"
  exit 1
fi
MATRIX_DIR=$(dirname "$MATRIX_CSV")
echo "Matrices found in: $MATRIX_DIR"

node harness/compare.mjs "$MATRIX_DIR"
