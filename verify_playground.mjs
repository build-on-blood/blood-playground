// Verifies the playground end to end, headlessly:
// for every example in examples.json, run its .wasm through the SAME
// WASI host the browser page uses (wasi-host.mjs) and check that
//   1. the module imports nothing beyond fd_write and proc_exit, and
//   2. its output matches the expected output byte for byte, exit 0.
// Run: node verify_playground.mjs
import { readFile } from "node:fs/promises";
import { createWasiHost, listImports } from "./wasi-host.mjs";

const manifest = JSON.parse(await readFile(new URL("examples.json", import.meta.url), "utf8"));
let failed = 0;

for (const ex of manifest.examples) {
  const wasmBytes = await readFile(new URL(ex.wasm, import.meta.url));
  const imports = await listImports(wasmBytes);
  const allowed = ["wasi_snapshot_preview1.fd_write", "wasi_snapshot_preview1.proc_exit"];
  const extra = imports.filter((i) => !allowed.includes(i));
  const host = createWasiHost();
  const { code, output } = await host.run(wasmBytes);
  const okImports = extra.length === 0;
  const okRun = code === 0 && output === ex.expectedOutput;
  if (okImports && okRun) {
    console.log(`PASS ${ex.id} — ${wasmBytes.byteLength} bytes, imports [${imports.join(", ")}], output exact`);
  } else {
    failed++;
    if (!okImports) console.log(`FAIL ${ex.id} — unexpected imports: ${extra.join(", ")}`);
    if (!okRun) {
      console.log(`FAIL ${ex.id} — exit ${code}`);
      console.log(`  expected: ${JSON.stringify(ex.expectedOutput)}`);
      console.log(`  actual:   ${JSON.stringify(output)}`);
    }
  }
}

console.log(failed === 0 ? `ALL ${manifest.examples.length} EXAMPLES PASS` : `${failed} EXAMPLE(S) FAILED`);
process.exit(failed === 0 ? 0 : 1);
