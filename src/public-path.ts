// ====================================================================
// Runtime publicPath for async chunks
// ====================================================================
// The build-time publicPath (/hacsfiles/simon42-dashboard-strategy/) only
// exists where HACS serves the files. Installed through the HA Marketplace
// (/local/community/...), manually under /local/... or loaded by HA Cast
// (other origin), the chunks would 404 with a ChunkLoadError. So the chunk
// base is taken from the URL this very script runs from; the build-time path
// stays as the fallback.
//
// Why the stack: HA injects resources as <script type="module">, where
// document.currentScript is null. Scanning the script tags is ambiguous,
// because a dead resource entry left over from a previous install keeps its
// tag in the DOM. import.meta would be a syntax error for resources still
// registered with the legacy type "js".
//
// Must stay the first import of the entry point: it has to run before any
// import() call.
// ====================================================================

import { chunkBaseFromStack } from './utils/chunk-base';

declare let __webpack_public_path__: string;

const chunkBase = chunkBaseFromStack(new Error('locate script').stack);
if (chunkBase) {
  // Read by webpack's runtime, not by our code
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  __webpack_public_path__ = chunkBase;
}
