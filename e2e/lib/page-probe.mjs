// Runs INSIDE the browser page (serialised by Playwright, so it must stay self-contained).
// Walks the whole DOM including shadow roots and reports what the Lovelace panel currently shows.
export function inspectLovelace() {
  const report = {
    pathname: window.location.pathname,
    panelFound: false,
    configReady: false,
    views: [],
    viewElements: 0,
    sections: 0,
    cards: 0,
    errors: [],
    errorScreen: null,
  };

  function textOf(element) {
    const shadowText = element.shadowRoot ? element.shadowRoot.textContent : '';
    return String(shadowText || element.textContent || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 300);
  }

  function visit(element) {
    switch (element.localName) {
      case 'ha-panel-lovelace': {
        report.panelFound = true;
        const config = element.lovelace && element.lovelace.config;
        if (config && Array.isArray(config.views)) {
          report.configReady = true;
          report.views = config.views.map((view) => ({
            path: view.path || null,
            title: view.title || null,
            subview: view.subview === true,
          }));
        }
        break;
      }
      case 'hui-view':
        report.viewElements += 1;
        break;
      case 'hui-section':
        report.sections += 1;
        break;
      case 'hui-card':
        report.cards += 1;
        break;
      case 'hass-error-screen':
        report.errorScreen = textOf(element);
        break;
      case 'hui-error-card':
        report.errors.push({ kind: 'error-card', text: textOf(element) });
        break;
      case 'hui-warning':
      case 'hui-warning-element':
        report.errors.push({ kind: 'warning', text: textOf(element) });
        break;
      default:
        break;
    }
  }

  function walk(root) {
    for (const element of root.querySelectorAll('*')) {
      visit(element);
      if (element.shadowRoot) walk(element.shadowRoot);
    }
  }

  walk(document);
  return report;
}

// Runs INSIDE the browser page. The config of every card the current view renders (hui-card.config), in DOM order.
export function collectCardConfigs() {
  const configs = [];
  function walk(root) {
    for (const element of root.querySelectorAll('*')) {
      if (element.localName === 'hui-card' && element.config) configs.push(JSON.parse(JSON.stringify(element.config)));
      if (element.shadowRoot) walk(element.shadowRoot);
    }
  }
  walk(document);
  return configs;
}

// Runs INSIDE the browser page. The dashboard toolbar's "Edit dashboard" button, found by its icon (mdiPencil):
// the button has no id or data attribute, and its label is translated.
export function findEditDashboardButton(iconPath) {
  function find(root) {
    for (const element of root.querySelectorAll('*')) {
      if (element.localName === 'hui-root') {
        const buttons = element.shadowRoot ? element.shadowRoot.querySelectorAll('ha-icon-button') : [];
        return [...buttons].find((button) => button.path === iconPath) || null;
      }
      if (element.shadowRoot) {
        const found = find(element.shadowRoot);
        if (found) return found;
      }
    }
    return null;
  }
  return find(document);
}

// Runs INSIDE the browser page. The config of every badge the current view renders (hui-badge.config), in DOM order.
export function collectBadgeConfigs() {
  const configs = [];
  function walk(root) {
    for (const element of root.querySelectorAll('*')) {
      if (element.localName === 'hui-badge' && element.config) configs.push(JSON.parse(JSON.stringify(element.config)));
      if (element.shadowRoot) walk(element.shadowRoot);
    }
  }
  walk(document);
  return configs;
}

// Runs INSIDE the browser page. Entity IDs nested under one light group of the lights card (group-block of the
// LightsGroupCard, only rendered with nested_light_groups), in DOM order; null when the group has no block.
export function collectLightGroupMembers(groupEntityId) {
  function find(root) {
    for (const element of root.querySelectorAll('*')) {
      if (element.classList.contains('group-block') && element.dataset.entityId === groupEntityId) {
        const children = element.querySelector(':scope > .group-children');
        return children ? [...children.children].map((child) => child.dataset.entityId).filter(Boolean) : [];
      }
      if (element.shadowRoot) {
        const found = find(element.shadowRoot);
        if (found) return found;
      }
    }
    return null;
  }
  return find(document);
}
