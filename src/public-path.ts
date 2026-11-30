// ====================================================================
// Runtime publicPath for async chunks
// ====================================================================
// The build sets a fixed publicPath (/hacsfiles/simon42-dashboard-strategy/).
// That only exists while the HACS integration serves the files. Installed
// another way (e.g. the HA marketplace, or manually under /local/...), the
// chunks 404 with "ChunkLoadError: Loading chunk ... failed".
// We derive the chunk base from the URL this script was actually loaded
// from, and keep the build-time path as a fallback.
// Must be the first import of the entry point so it runs before any import().
// ====================================================================

declare let __webpack_public_path__: string;

const ENTRY_FILE = /\/simon42-dashboard-strategy\.js$/;

function findOwnScriptUrl(): string | undefined {
  const current = document.currentScript as HTMLScriptElement | null;
  const candidates = [
    current?.src,
    ...Array.from(document.querySelectorAll<HTMLScriptElement>('script[src]'), (s) => s.src),
  ];
  for (const src of candidates) {
    if (!src) continue;
    try {
      const url = new URL(src, window.location.href);
      if (ENTRY_FILE.test(url.pathname)) return url.pathname;
    } catch {
      // ignore malformed src
    }
  }
  return undefined;
}

const ownPath = findOwnScriptUrl();
if (ownPath) {
  // read by webpack's runtime, not by our code
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  __webpack_public_path__ = ownPath.replace(/[^/]+$/, '');
}

export {};
