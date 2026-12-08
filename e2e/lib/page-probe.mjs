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
