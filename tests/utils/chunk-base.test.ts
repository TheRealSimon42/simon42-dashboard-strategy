import { describe, expect, it } from 'vitest';
import { chunkBaseFromStack } from '../../src/utils/chunk-base';

describe('chunkBaseFromStack', () => {
  it.each([
    ['HACS, Chromium', 'Error: x\n    at http://ha.local:8123/hacsfiles/simon42-dashboard-strategy/simon42-dashboard-strategy.js?hacstag=123:1:42', 'http://ha.local:8123/hacsfiles/simon42-dashboard-strategy/'],
    ['Marketplace, Chromium with function name', 'Error: x\n    at n (https://ha.example/local/community/simon42-dashboard-strategy/simon42-dashboard-strategy.js:1:42)', 'https://ha.example/local/community/simon42-dashboard-strategy/'],
    ['manual install, Firefox', '@http://192.168.1.2:8123/local/simon42-strategy/simon42-dashboard-strategy.js?v=2:1:42\n', 'http://192.168.1.2:8123/local/simon42-strategy/'],
    ['Safari module', 'module code@http://ha.local:8123/local/community/simon42-dashboard-strategy/simon42-dashboard-strategy.js:1:42', 'http://ha.local:8123/local/community/simon42-dashboard-strategy/'],
    ['IPv6 host', 'Error: x\n    at http://[fd00::1]:8123/local/a/simon42-dashboard-strategy.js:1:42', 'http://[fd00::1]:8123/local/a/'],
  ])('%s', (_name, stack, expected) => {
    expect(chunkBaseFromStack(stack)).toBe(expected);
  });

  it('returns undefined when the entry file is not in the stack', () => {
    expect(chunkBaseFromStack(undefined)).toBeUndefined();
    expect(chunkBaseFromStack('')).toBeUndefined();
    expect(chunkBaseFromStack('at http://ha.local/local/simon42-dashboard-strategy-core.d51afb17.js:1:1')).toBeUndefined();
  });
});
