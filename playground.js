import { createWasiHost, listImports } from "./wasi-host.mjs";

const tabsEl = document.getElementById("tabs");
const titleEl = document.getElementById("ex-title");
const blurbEl = document.getElementById("ex-blurb");
const codeEl = document.getElementById("ex-code");
const outEl = document.getElementById("ex-output");
const metaEl = document.getElementById("ex-meta");
const runBtn = document.getElementById("run-btn");
const copyBtn = document.getElementById("copy-btn");

let manifest = null;
let current = null;
let currentSource = "";

async function loadManifest() {
  const res = await fetch("examples.json");
  manifest = await res.json();
  manifest.examples.forEach((ex, i) => {
    const b = document.createElement("button");
    b.textContent = ex.title;
    b.className = "tab" + (i === 0 ? " active" : "");
    b.addEventListener("click", () => select(ex, b));
    tabsEl.appendChild(b);
  });
  if (manifest.examples.length) select(manifest.examples[0], tabsEl.children[0]);
}

async function select(ex, btn) {
  current = ex;
  [...tabsEl.children].forEach((c) => c.classList.remove("active"));
  if (btn) btn.classList.add("active");
  titleEl.textContent = ex.title;
  blurbEl.textContent = ex.blurb;
  outEl.textContent = "";
  metaEl.textContent = "Loading…";
  const src = await fetch(ex.source);
  currentSource = await src.text();
  codeEl.textContent = currentSource;
  const wasmBytes = await (await fetch(ex.wasm)).arrayBuffer();
  const imports = await listImports(wasmBytes);
  metaEl.textContent =
    `Compiled with Blood ${manifest.bloodVersion} for ${manifest.target} · ` +
    `${wasmBytes.byteLength.toLocaleString()} bytes · ` +
    `Imports: ${imports.join(", ")} — print and exit, nothing else.`;
}

runBtn.addEventListener("click", async () => {
  if (!current) return;
  runBtn.disabled = true;
  outEl.textContent = "Running…";
  try {
    const wasmBytes = await (await fetch(current.wasm)).arrayBuffer();
    const host = createWasiHost();
    const { code, output } = await host.run(wasmBytes);
    outEl.textContent = output + `\n[finished — exit code ${code}]`;
  } catch (e) {
    outEl.textContent = "Something went wrong running this example: " + e.message;
  }
  runBtn.disabled = false;
});

copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(currentSource);
    copyBtn.textContent = "Copied";
    setTimeout(() => (copyBtn.textContent = "Copy the code"), 1500);
  } catch {
    copyBtn.textContent = "Copy failed — select the code manually";
  }
});

loadManifest().catch((e) => {
  metaEl.textContent = "Could not load the examples: " + e.message;
});
