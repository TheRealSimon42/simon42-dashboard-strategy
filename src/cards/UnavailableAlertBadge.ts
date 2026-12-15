import { LitElement, css, html } from 'lit';

interface UnavailableAlertBadgeConfig {
  count: number;
  label: string;
}

function navigateToMaintenance(): void {
  window.history.pushState(null, '', 'maintenance');
  window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
}

class Simon42UnavailableAlertBadge extends LitElement {
  static properties = {
    _config: { state: true },
  };

  private _config!: UnavailableAlertBadgeConfig;

  static styles = css`
    button {
      display: flex;
      align-items: center;
      gap: var(--ha-space-2, 8px);
      height: var(--ha-badge-size, 36px);
      padding: 0 12px;
      border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--divider-color, #e0e0e0));
      border-radius: var(--ha-badge-border-radius, 18px);
      background: var(--ha-card-background, var(--card-background-color, white));
      box-shadow: var(--ha-card-box-shadow, none);
      color: var(--primary-text-color);
      font: inherit;
      cursor: pointer;
    }
    ha-icon {
      --mdc-icon-size: var(--ha-badge-icon-size, 18px);
      color: var(--red-color, #f44336);
    }
  `;

  setConfig(config: UnavailableAlertBadgeConfig): void {
    this._config = config;
  }

  protected render() {
    return html`
      <button type="button" aria-label=${`${this._config.label}: ${this._config.count}`} @click=${navigateToMaintenance}>
        <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
        ${this._config.count}
      </button>
    `;
  }
}

customElements.define('simon42-unavailable-alert-badge', Simon42UnavailableAlertBadge);
