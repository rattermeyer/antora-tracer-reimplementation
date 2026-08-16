import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const fixture = resolve(root, "fixtures/antora-tracer");

const indexPath = resolve(fixture, "examples/tracer/modules/requirements/pages/index.adoc");
const partialsDir = resolve(fixture, "examples/tracer/modules/ROOT/partials/quality");

let content = readFileSync(indexPath, "utf8");

// Cut everything from "Project Tooling Requirements" onward — it is build
// tooling, not part of the tool's specification.
const cut = content.indexOf("== Project Tooling Requirements");
if (cut === -1) throw new Error("'Project Tooling Requirements' marker not found in requirements index");
content = content.slice(0, cut);

// Inline the quality-requirement partials so the spec is self-contained.
content = content.replace(
  /include::ROOT:partial\$quality\/([a-z0-9-]+)\.adoc\[\]/g,
  (_, name) => readFileSync(resolve(partialsDir, `${name}.adoc`), "utf8").trimEnd(),
);

// The spec must not name the tool, so the reimplementation cannot look it up.
content = content.replace(/Antora Tracer/g, "the extension");

mkdirSync(resolve(root, "requirements"), { recursive: true });
writeFileSync(resolve(root, "requirements/spec.adoc"), content);
console.log(`Extracted requirements/spec.adoc (${content.length} bytes)`);
