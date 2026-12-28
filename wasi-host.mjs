// Minimal WASI (preview1) host for the Blood Playground.
//
// The example modules compiled from Blood import exactly two WASI
// functions: fd_write and proc_exit. This host provides exactly those —
// stdout/stderr are collected into a string, and nothing else is granted:
// no filesystem, no network, no clock, no randomness. A program running
// here can print and exit. That is all it can do, and you can verify it:
// the playground page lists each module's imports live, in your browser.
//
// The same file is used by verify_playground.mjs under Node, so the code
// path that ships is the code path that is tested.

export class WasiExit extends Error {
  constructor(code) {
    super(`proc_exit(${code})`);
    this.code = code;
  }
}

export function createWasiHost() {
  let memory = null;
  let output = "";
  const decoder = new TextDecoder();

  const imports = {
    wasi_snapshot_preview1: {
      fd_write(fd, iovs, iovsLen, nwritten) {
        const view = new DataView(memory.buffer);
        let total = 0;
        for (let i = 0; i < iovsLen; i++) {
          const ptr = view.getUint32(iovs + i * 8, true);
          const len = view.getUint32(iovs + i * 8 + 4, true);
          if (fd === 1 || fd === 2) {
            output += decoder.decode(new Uint8Array(memory.buffer, ptr, len), { stream: true });
          }
          total += len;
        }
        view.setUint32(nwritten, total, true);
        return 0; // ERRNO_SUCCESS
      },
      proc_exit(code) {
        throw new WasiExit(code);
      },
    },
  };

  async function run(wasmBytes) {
    output = "";
    const { instance } = await WebAssembly.instantiate(wasmBytes, imports);
    memory = instance.exports.memory;
    let code = 0;
    try {
      instance.exports._start();
    } catch (e) {
      if (e instanceof WasiExit) code = e.code;
      else throw e;
    }
    output += decoder.decode();
    return { code, output };
  }

  return { imports, run };
}

export async function listImports(wasmBytes) {
  const mod = await WebAssembly.compile(wasmBytes);
  return WebAssembly.Module.imports(mod).map((i) => `${i.module}.${i.name}`);
}
