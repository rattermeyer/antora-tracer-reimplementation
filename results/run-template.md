# Run: `<date>` — `<model>`

Copy this file to `results/<date>-<model>.md` and fill it in. One file per run — the
model, its version, and its settings are part of the result, not the prompt.

## Model

- Provider:
- Model:
- Version / snapshot date:
- Temperature:
- Thinking mode (on/off):

## Setup

- Agent / harness used:
- Sister-repo commit:
- Pinned refs (`config.json`): antora-tracer@`<version>` / `<tag>`

## Run

- Iterations (generate → validate → fix rounds):
- Approximate cost (USD):
- Wall-clock time:

## Result

Final `node harness/compare.mjs implementation/matrices/` output:

```text
<paste output>
```

| Matrix | Result |
|---|---|
| requirements-to-design | |
| design-to-implementation | |
| requirements-to-tests | |
| usecases-to-requirements | |
| process-to-product | |
| process-to-design | |

## Findings

- Requirements that failed, and the root cause (gap / ambiguous / implicit / untestable):
- Design decisions the reimplementation made differently from the reference:
- Contamination caveat — could the model plausibly have recalled the reference tool from training data?
- Notes for the next run:
