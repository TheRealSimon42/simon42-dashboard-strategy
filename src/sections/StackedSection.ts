// ====================================================================
// Stack manual cards and generated device sections in one Lovelace section.
// Home Assistant (2026.11+) creates the nested hui-section elements from
// the section's `sections:` list and passes them through the layout
// element's `sections` property; this element only stacks them.
//
// Plain HTMLElement on purpose (no Lit): it is registered by the overview
// and room view modules, and a Lit import there would make the entry file
// load the Lit chunk for those views (entry file must not grow).
// ====================================================================

import type { LovelaceSectionConfig } from '../types/lovelace';

const STYLE = `
  :host {
    display: block;
    width: 100%;
  }
  .stack {
    display: flex;
    flex-direction: column;
    gap: var(--ha-section-grid-row-gap, 8px);
  }
  .part {
    min-width: 0;
  }
`;

class Simon42StackedSection extends HTMLElement {
  private _sections: HTMLElement[] = [];

  private _stack?: HTMLDivElement;

  public get sections(): HTMLElement[] {
    return this._sections;
  }

  public set sections(value: HTMLElement[]) {
    const next = Array.isArray(value) ? value : [];
    const unchanged = next.length === this._sections.length && next.every((el, i) => el === this._sections.at(i));
    this._sections = next;
    if (!unchanged || !this._stack) this._render();
  }

  public setConfig(_config: LovelaceSectionConfig): void {
    // Child sections are provided by Home Assistant after setConfig.
  }

  private _render(): void {
    if (!this._stack) {
      const root = this.shadowRoot ?? this.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      style.textContent = STYLE;
      this._stack = document.createElement('div');
      this._stack.className = 'stack';
      root.append(style, this._stack);
    }
    const parts = this._sections.map(function wrap(section) {
      const part = document.createElement('div');
      part.className = 'part';
      part.appendChild(section);
      return part;
    });
    this._stack.replaceChildren(...parts);
  }
}

if (!customElements.get('simon42-stacked-section')) {
  customElements.define('simon42-stacked-section', Simon42StackedSection);
}
