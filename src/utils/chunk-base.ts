// Matches the entry file's URL in a stack frame (Chromium, Firefox and Safari
// formats), with an optional query such as ?hacstag=… or ?v=…
const ENTRY_URL = /(https?:\/\/[^\s()@?#]+\/)simon42-dashboard-strategy\.js(?=[?#:\s)]|$)/;

/** Directory URL (with trailing slash) the entry script runs from, if the stack names it. */
export function chunkBaseFromStack(stack: string | undefined): string | undefined {
  return ENTRY_URL.exec(stack ?? '')?.[1];
}
