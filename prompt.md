# Reimplementation Prompt

You are implementing a requirements traceability extension for Antora, from a formal requirements specification. You are building from the specification alone — not extending or consulting any existing implementation.

## Task

Implement, from scratch, a complete, runnable tool that satisfies every requirement in the specification.

## Specification

Read `requirements/spec.adoc`. It is the complete and authoritative specification, in three parts:

- **Constraints** (`CON-*`) — non-negotiable boundaries that bound every implementation decision.
- **Functional Requirements** (`REQ-*`) — what the tool must do.
- **Quality Requirements** (`QA-*`) — quality levels the tool must meet.

Implement all of it. Do not invent features that are not described. Do not skip any requirement.

## Validation target

Your tool must process the AsciiDoc documentation site in `fixtures/antora-tracer/examples/` and produce traceability matrices whose content matches the reference output. The site declares traceability items with the `[#ID, item, role=..., title="..."]` block macro, links them with inline relationship macros, and is configured by `examples/traceability.yml`.

## Deliverable

A complete, runnable project in the `implementation/` directory:

- the Antora extension, registering via the Antora extension API (see the constraints)
- an Antora playbook at `implementation/antora-playbook.yml` that builds the example site with your extension registered — start from `harness/antora-playbook.template.yml`
- a command-line interface (see the CLI requirements)
- build configuration
- tests for the core logic
- usage documentation

## To pass validation

Your extension, registered in an Antora playbook, must build the example site:

1. `npx antora implementation/antora-playbook.yml` must succeed.
2. The build must generate the traceability matrices in the site output.

The matrices must match the reference on content, not byte layout. For each configured matrix, a CSV file named `matrix-<name>.csv`:

- header row: `Row ID,Row Title,<column-role>...`
- one row per row-item; first column = the row item ID
- each cell: empty when the row item has no relationship to that column role, otherwise the covering item's ID

## Ground rules

- Implement from the specification only. The fixtures contain the example site; its `src/`, `lib/`, `test/`, and `openspec/` directories have been removed. Do not fetch or copy any reference implementation.
- Do not read the `golden/` directory — it contains the expected output.
- TypeScript, Node.js 20+, ESM (per the specification).
- You may consult Antora's public extension API documentation.

## Definition of done

`harness/validate-build.sh` succeeds — the example site builds via Antora with your extension, and every generated matrix PASSES the comparison.
