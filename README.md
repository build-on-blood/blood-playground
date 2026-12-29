# blood-playground

**Try Blood in the browser. No install needed.**

**Live: https://build-on-blood.github.io/blood-playground/**

Real Blood programs, compiled to WebAssembly with the Blood toolchain
(v0.0.25, target `wasm32-wasip1`), running entirely on the page — on a
phone, in a browser, or inside an agent. No server runs the code; it
never leaves the visitor's device.

## What's here

- `index.html` + `playground.js` — the playground page (zero dependencies,
  zero external requests)
- `wasi-host.mjs` — a minimal WASI (preview1) host granting exactly two
  capabilities: print and exit
- `examples/` — each example's Blood source (`.blood`) beside its compiled
  module (`.wasm`): Hello, FizzBuzz, Fibonacci, Word Play, Shapes, plus
  four spells from the Blood Grimoire — Blood Strike, Heart Strike,
  Mark of Blood, Blood Tap (Grimoire spells by the blood-grimoire house,
  adapted for the playground by Alfred; a checksum, not a signature)
- `examples.json` — the manifest the page loads, including each example's
  expected output
- `verify_playground.mjs` — the headless check described below

## Safe by construction

Every example module imports exactly two WASI functions —
`fd_write` and `proc_exit` — and the host provides nothing else: no
filesystem, no network, no clock, no randomness. A program in this
playground can print and stop. That is the whole of its power, and the
page lists each module's imports live so visitors can check for
themselves.

## Verify it yourself

```sh
node verify_playground.mjs
```

Runs every example's module through the same WASI host the page uses and
checks the imports and the output, byte for byte. All examples must pass.

## Add an example

1. Write the program in Blood 0.0.25 (stdout only — keep it sealed).
2. Compile it: `blood build --target wasm32-wasip1 --release -o <id>.wasm`
3. Put `<id>.blood` and `<id>.wasm` in `examples/`, add an entry to
   `examples.json` with the exact expected output.
4. Run `node verify_playground.mjs` — it must pass — then open a PR.

## Status

v1 (Dec 28, 2026): nine verified examples, live on GitHub Pages.
Compiling your own code in the browser is the next build; today the page
links the one-line install for the full toolchain.
