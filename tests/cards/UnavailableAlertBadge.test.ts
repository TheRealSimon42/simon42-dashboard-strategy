import { describe, expect, it, vi } from 'vitest';

interface Badge {
  setConfig(config: { count: number; label: string }): void;
  render(): { values: unknown[] };
}

let badgeClass: (new () => Badge) | undefined;
vi.stubGlobal('HTMLElement', class {});
vi.stubGlobal('customElements', {
  define(_name: string, element: new () => Badge) {
    badgeClass = element;
  },
});
await import('../../src/cards/UnavailableAlertBadge');

describe('compatible unavailable alert badge', () => {
  it('shows the count and navigates to maintenance when clicked', () => {
    if (!badgeClass) throw new Error('Badge was not registered');
    const pushState = vi.fn();
    const dispatchEvent = vi.fn();
    vi.stubGlobal('window', { history: { pushState }, dispatchEvent });
    const badge = new badgeClass();
    badge.setConfig({ count: 3, label: 'Unavailable' });
    const template = badge.render();

    expect(template.values).toContain(3);
    expect(template.values).toContain('Unavailable: 3');
    const click = template.values.find((value) => typeof value === 'function');
    if (typeof click !== 'function') throw new Error('Click handler missing');
    click.call(badge);
    expect(pushState).toHaveBeenCalledWith(null, '', 'maintenance');
    expect(dispatchEvent).toHaveBeenCalledOnce();
    expect(dispatchEvent.mock.calls[0][0]).toMatchObject({
      type: 'location-changed',
      detail: { replace: false },
    });
  });
});
