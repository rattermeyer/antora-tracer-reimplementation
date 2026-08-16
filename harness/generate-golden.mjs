import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { canonicalizeMatrixCsv } from "./normalize.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const fixture = resolve(root, "fixtures/antora-tracer");

// TRACER_MODULE lets the oracle be generated against a local build for testing:
//   TRACER_MODULE=/path/to/lib/src/index.js node harness/generate-golden.mjs
const tracerModule = process.env.TRACER_MODULE || "antora-tracer";
const {
  ConfigLoader,
  RequirementsTraceabilityExtension,
  MatrixGenerator,
  Neo4jExporter,
} = await import(tracerModule);

const config = JSON.parse(readFileSync(resolve(root, "config.json"), "utf8"));
const pagesDir = resolve(fixture, "examples/tracer/modules/ROOT/pages");
const configPath = resolve(fixture, "examples/traceability.yml");
const goldenDir = resolve(root, "golden");
const canonicalDir = resolve(goldenDir, "canonical");

const configLoader = new ConfigLoader();
configLoader.load(configPath);
const extension = new RequirementsTraceabilityExtension(configLoader);

// Same file set and mapping as the reference example runner.
const files = [
  "self-traceability/use-cases.adoc",
  { adoc: "requirements.adoc", realPath: resolve(fixture, "examples/tracer/modules/requirements/pages/index.adoc") },
  "explanation/architecture.adoc",
  "self-traceability/test-plan.adoc",
  "self-traceability/delivery-process.adoc",
  "explanation/quality/zero-operational-overhead.adoc",
  "explanation/quality/configurable-without-code.adoc",
  "explanation/quality/fail-fast-diagnostics.adoc",
  "explanation/quality/no-side-effects.adoc",
  "explanation/quality/testability-by-design.adoc",
  "explanation/quality/pdf-compatibility.adoc",
  "explanation/quality/platform-stability.adoc",
  "explanation/quality/performance.adoc",
];

const results = extension.processFiles(
  files.map((f) =>
    typeof f === "string"
      ? { path: f, content: readFileSync(resolve(pagesDir, f), "utf8") }
      : { path: f.adoc, content: readFileSync(f.realPath, "utf8") },
  ),
);

const validation = extension.validate();
if (validation.errors.length > 0) {
  console.warn(`WARNING: reference produced ${validation.errors.length} validation errors`);
  for (const e of validation.errors) console.warn(`  ${e.message || JSON.stringify(e)}`);
}

mkdirSync(canonicalDir, { recursive: true });

const matrixGen = new MatrixGenerator(extension.graph, configLoader);
const matrixNames = configLoader.getConfig().matrices.map((m) => m.name);

for (const name of matrixNames) {
  const matrix = matrixGen.generateMatrix(name);
  const csv = matrixGen.exportToCSV(matrix);
  writeFileSync(resolve(goldenDir, `matrix-${name}.csv`), csv);
  // Canonical form derived from the same CSV the comparison will parse, so
  // golden and comparison share one canonicalization path.
  const canonical = canonicalizeMatrixCsv(csv, name);
  writeFileSync(resolve(canonicalDir, `${name}.json`), JSON.stringify(canonical, null, 2) + "\n");
}

// Full graph inventory (reference-only; not part of the matrix pass criteria).
const neo4j = new Neo4jExporter(extension.graph);
neo4j.export({ outputDir: goldenDir, format: "csv", includeContent: true, includeAllAttributes: true });

const manifest = {
  antoraTracerVersion: config.antoraTracerVersion,
  antoraTracerRef: config.antoraTracerRef,
  generatedAt: new Date().toISOString(),
  matrices: matrixNames,
  itemCount: results.result.items.length,
  relationshipCount: results.result.relationships.length,
  validationErrors: validation.errors.length,
  validationWarnings: validation.warnings.length,
};
writeFileSync(resolve(goldenDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

console.log(
  `Golden generated: ${matrixNames.length} matrices, ${manifest.itemCount} items, ${manifest.relationshipCount} relationships`,
);
