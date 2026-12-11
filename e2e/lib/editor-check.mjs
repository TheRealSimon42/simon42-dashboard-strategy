// Editor scenarios: open the strategy editor like a user does, change options, save, reload and check the result
// both in the stored dashboard config and on the rendered dashboard.
import { gotoView } from './browser-check.mjs';
import { addLateArea, LATE_AREA } from './fixtures.mjs';
import { waitFor } from './ha-api.mjs';
import { collectBadgeConfigs, collectCardConfigs, findEditDashboardButton } from './page-probe.mjs';

// mdiPencil: the icon of the toolbar's "Edit dashboard" button (see findEditDashboardButton).
const EDIT_ICON_PATH =
  'M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z';
const DIALOG = 'dialog-dashboard-strategy-editor';
const EDITOR = `${DIALOG} simon42-dashboard-strategy-editor`;
const EDITOR_TAG = 'simon42-dashboard-strategy-editor';
const EDITOR_CHUNK = /\/simon42-dashboard-strategy-editor\.[0-9a-f]+\.js$/;
// The editor renders one collapsible panel per topic; fewer means it broke half way.
const MIN_EDITOR_PANELS = 10;
// How long a drag may take to show up in the editor list (a re-render, normally a few milliseconds).
const DRAG_RESULT_TIMEOUT_MS = 5000;
const STORED_CONFIG_TIMEOUT_MS = 15000;

const HIDDEN_ENTITY = { area: 'kitchen', group: 'lights', entity: 'light.kitchen_lights' };

/** Reads a nested value without dynamic property access (Codacy: detect-object-injection). */
function pick(value, path) {
  let current = value;
  for (const key of path) {
    if (current === null || typeof current !== 'object') return undefined;
    current = Reflect.get(current, key);
  }
  return current;
}

function sameList(left, right) {
  return left.length === right.length && left.every((item, index) => item === right.at(index));
}

function mentionsEntity(card, entityId) {
  return JSON.stringify(card).includes(`"${entityId}"`);
}

/**
 * Option changes of scenario b. Each one names how the user changes it, how it must look in the stored config and how
 * the dashboard shows it. `isShown` runs before (must be true) and after the change (must be false), so a selector
 * that never matches turns the test red instead of passing silently.
 */
const OPTION_CHANGES = [
  {
    label: 'overview switch "clock card" off',
    panelIcon: 'mdi:view-dashboard-outline',
    checkbox: '#show-clock-card',
    view: 'home',
    isStored(strategy) {
      return pick(strategy, ['show_clock_card']) === false;
    },
    isShown(cards) {
      return cards.some((card) => card.type === 'clock');
    },
  },
  {
    label: 'battery summary off',
    panelIcon: 'mdi:counter',
    checkbox: '#show-battery-summary',
    view: 'home',
    isStored(strategy) {
      return pick(strategy, ['show_battery_summary']) === false;
    },
    isShown(cards) {
      return cards.some((card) => card.type === 'custom:simon42-summary-card' && card.summary_type === 'batteries');
    },
  },
  {
    label: `${HIDDEN_ENTITY.entity} hidden in area "${HIDDEN_ENTITY.area}"`,
    panelIcon: 'mdi:floor-plan',
    entity: HIDDEN_ENTITY,
    view: HIDDEN_ENTITY.area,
    isStored(strategy) {
      const hidden = pick(strategy, [
        'areas_options',
        HIDDEN_ENTITY.area,
        'groups_options',
        HIDDEN_ENTITY.group,
        'hidden',
      ]);
      return Array.isArray(hidden) && hidden.includes(HIDDEN_ENTITY.entity);
    },
    isShown(cards) {
      return cards.some((card) => mentionsEntity(card, HIDDEN_ENTITY.entity));
    },
  },
];

async function storedStrategy(ws, settings) {
  const config = await ws.call('lovelace/config', { url_path: settings.dashboardPath });
  return config.strategy ?? {};
}

/** Waits until the stored dashboard config fulfils `accept`; the error names what is stored instead. */
async function waitForStoredStrategy(ws, settings, description, accept) {
  let last = null;
  try {
    return await waitFor(
      description,
      async () => {
        last = await storedStrategy(ws, settings);
        return accept(last) ? last : null;
      },
      { timeoutMs: STORED_CONFIG_TIMEOUT_MS, intervalMs: 250 }
    );
  } catch (error) {
    throw new Error(`${error.message}; stored strategy config: ${JSON.stringify(last)}`);
  }
}

async function readyView(session, settings, viewPath) {
  const outcome = await gotoView(session, settings, viewPath);
  if (outcome.state !== 'ready') throw new Error(`view "${viewPath}" did not render: ${outcome.state}`);
  return outcome;
}

async function cardsOf(session, settings, viewPath) {
  await readyView(session, settings, viewPath);
  return session.page.evaluate(collectCardConfigs);
}

/** Toolbar pencil → strategy editor dialog, the way a user opens it. */
async function openEditor(session) {
  const { page } = session;
  const handle = await page.evaluateHandle(findEditDashboardButton, EDIT_ICON_PATH);
  const button = handle.asElement();
  if (!button) throw new Error('"Edit dashboard" button (pencil) not found in the toolbar');
  await button.click();
  await page.locator(`${EDITOR} .card-config`).waitFor();
  return page.locator(EDITOR);
}

async function closeEditor(session) {
  await session.page.keyboard.press('Escape');
  await session.page.locator(EDITOR).waitFor({ state: 'detached' });
}

/** Clicks Save (once it is enabled) and waits for the dialog to close. */
async function saveEditor(session) {
  const { page } = session;
  await page.locator(`${DIALOG} ha-dialog-footer ha-button[slot="primaryAction"]:not([disabled])`).click();
  await page.locator(EDITOR).waitFor({ state: 'detached' });
}

function panelHeader(editor, icon) {
  return editor.locator(`button.panel-header:has(ha-icon.panel-icon[icon="${icon}"])`);
}

/** Panels remember their open state in localStorage, so a click could just as well close one. */
async function setPanelOpen(editor, icon, open) {
  const header = panelHeader(editor, icon);
  if ((await header.getAttribute('aria-expanded')) !== String(open)) await header.click();
  await editor
    .locator(`button.panel-header[aria-expanded="${open}"]:has(ha-icon.panel-icon[icon="${icon}"])`)
    .waitFor();
}

/** Closes every other panel, so the area list fits on screen for dragging. */
async function showOnlyPanel(editor, icon) {
  const open = editor.locator('button.panel-header[aria-expanded="true"]');
  for (let count = await open.count(); count > 0; count = await open.count()) {
    const header = open.first();
    if ((await header.locator('ha-icon.panel-icon').getAttribute('icon')) === icon) {
      if (count === 1) break;
      await open.nth(1).click();
    } else {
      await header.click();
    }
  }
  await setPanelOpen(editor, icon, true);
}

async function hideEntityInArea(editor, target) {
  const content = editor.locator(`.area-content[data-area-id="${target.area}"]`);
  await editor.locator(`button.expand-button[data-area-id="${target.area}"]`).click();
  const group = content.locator(`.entity-group[data-group="${target.group}"]`);
  await group.locator('button.expand-button-small').click();
  const item = content.locator(
    `.entity-list[data-group="${target.group}"] .entity-item:has(.entity-id:text-is("${target.entity}"))`
  );
  await item.locator('input.entity-checkbox').setChecked(false);
}

async function areaListOrder(editor) {
  return editor.locator('.area-item').evaluateAll((items) => items.map((item) => item.dataset.areaId));
}

/** HTML5 drag & drop with real mouse events: a drag handle onto a target element. */
async function dragOnto(session, handle, target, what) {
  const { page } = session;
  await target.scrollIntoViewIfNeeded();
  await handle.scrollIntoViewIfNeeded();
  const from = await handle.boundingBox();
  const to = await target.boundingBox();
  if (!from || !to) throw new Error(`${what}: drag handle or drop target is not visible in the editor`);
  // No intermediate `steps`: WebKit then never fires `drop`. Two moves over the target give every engine a dragover.
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2);
  await page.mouse.move(to.x + to.width / 2 + 2, to.y + to.height / 2 + 2);
  await page.mouse.up();
}

/** Drag handle of one area onto the header of another. */
async function dragArea(session, editor, draggedId, targetId) {
  const handle = editor.locator(`.area-item[data-area-id="${draggedId}"] .drag-handle`);
  const target = editor.locator(`.area-item[data-area-id="${targetId}"] .area-header`);
  await dragOnto(session, handle, target, `area "${draggedId}" onto "${targetId}"`);
}

/**
 * Moves the last area of the editor list onto the first one and waits for the list to show it on top.
 * Returns the expected order, or a problem when the editor did not move it.
 */
async function moveLastAreaToTop(session, editor, what) {
  const before = await areaListOrder(editor);
  const dragged = before.at(-1);
  const target = before.at(0);
  const expected = [dragged, ...before.filter((id) => id !== dragged)];
  await dragArea(session, editor, dragged, target);
  let shown = before;
  try {
    await waitFor(
      'the editor list to show the dragged area on top',
      async () => {
        shown = await areaListOrder(editor);
        return sameList(shown, expected);
      },
      { timeoutMs: DRAG_RESULT_TIMEOUT_MS, intervalMs: 100 }
    );
    return { expected, problem: null };
  } catch (error) {
    if (!(error instanceof Error) || !error.message.startsWith('Timed out')) throw error;
    return {
      expected,
      problem: `${what}: dragged "${dragged}" onto "${target}", the editor list shows [${shown.join(', ')}], expected [${expected.join(', ')}]`,
    };
  }
}

/** The order the dashboard shows: room views (nav) and area cards on the overview, per floor. */
async function checkShownAreaOrder(session, settings, ws, expected) {
  const problems = [];
  const outcome = await readyView(session, settings, 'home');
  const roomViews = outcome.probe.views.map((view) => view.path).filter((path) => expected.includes(path));
  const expectedViews = expected.filter((id) => roomViews.includes(id));
  if (!sameList(roomViews, expectedViews))
    problems.push(`room views in order [${roomViews.join(', ')}], expected [${expectedViews.join(', ')}]`);

  const cards = await session.page.evaluate(collectCardConfigs);
  const overview = cards.filter((card) => card.type === 'area').map((card) => card.area);
  const floorOf = new Map((await ws.call('config/area_registry/list')).map((area) => [area.area_id, area.floor_id]));
  for (const floor of new Set(overview.map((id) => floorOf.get(id)))) {
    const shown = overview.filter((id) => floorOf.get(id) === floor);
    const wanted = expected.filter((id) => floorOf.get(id) === floor && overview.includes(id));
    if (!sameList(shown, wanted))
      problems.push(
        `overview area cards (floor ${floor}) in order [${shown.join(', ')}], expected [${wanted.join(', ')}]`
      );
  }
  return problems;
}

// -- Scenarios ----------------------------------------------------------------------------------------------------

/** a) The editor opens from the toolbar, its lazily loaded chunk arrives and it renders all panels. */
async function scenarioOpenEditor(session, settings, _ws, problems) {
  await readyView(session, settings, 'home');
  const definedBefore = await session.page.evaluate((tag) => Boolean(customElements.get(tag)), EDITOR_TAG);
  if (definedBefore) problems.push('the editor element existed before the editor was opened (no longer lazy-loaded)');
  const responsesBefore = session.strategyResponses.length;
  const editor = await openEditor(session);
  const chunk = session.strategyResponses.slice(responsesBefore).find((response) => EDITOR_CHUNK.test(response.url));
  if (!chunk)
    problems.push('no editor chunk (simon42-dashboard-strategy-editor.*.js) was loaded when the editor opened');
  else if (chunk.status !== 200) problems.push(`editor chunk answered HTTP ${chunk.status}: ${chunk.url}`);
  const panels = await editor.locator('button.panel-header').count();
  if (panels < MIN_EDITOR_PANELS)
    problems.push(`editor shows ${panels} panels, expected at least ${MIN_EDITOR_PANELS}`);
  await closeEditor(session);
}

/** b) Several options changed in the editor survive Save + reload and change the dashboard. */
async function scenarioChangeOptions(session, settings, ws, problems) {
  const before = await storedStrategy(ws, settings);
  for (const change of OPTION_CHANGES) {
    if (change.isStored(before)) throw new Error(`precondition: "${change.label}" is already in the stored config`);
    if (!change.isShown(await cardsOf(session, settings, change.view)))
      throw new Error(`precondition: the dashboard does not show what "${change.label}" removes (view ${change.view})`);
  }

  await readyView(session, settings, 'home');
  const editor = await openEditor(session);
  for (const change of OPTION_CHANGES) {
    await setPanelOpen(editor, change.panelIcon, true);
    if (change.checkbox) await editor.locator(change.checkbox).setChecked(false);
    else await hideEntityInArea(editor, change.entity);
  }
  await saveEditor(session);
  await waitForStoredStrategy(ws, settings, 'the changed options in the stored config', (strategy) =>
    OPTION_CHANGES.every((change) => change.isStored(strategy))
  );

  for (const change of OPTION_CHANGES) {
    if (change.isShown(await cardsOf(session, settings, change.view)))
      problems.push(
        `after save + reload the dashboard still shows what "${change.label}" should remove (view ${change.view})`
      );
  }
}

/**
 * c) Area order by drag & drop: first sort without a stored order, then add an area in Home Assistant and move it
 * (issue #531: an area created after the order was saved could not be moved).
 */
async function scenarioAreaOrder(session, settings, ws, problems) {
  await readyView(session, settings, 'home');
  let editor = await openEditor(session);
  await showOnlyPanel(editor, 'mdi:floor-plan');
  const first = await moveLastAreaToTop(session, editor, 'first sort (no order saved yet)');
  if (first.problem) problems.push(first.problem);
  await saveEditor(session);
  const shownFirst = first.problem ? null : first.expected;
  const stored = await waitForStoredStrategy(ws, settings, 'an area order in the stored config', (strategy) =>
    Array.isArray(pick(strategy, ['areas_display', 'order']))
  );
  const storedFirst = pick(stored, ['areas_display', 'order']);
  if (shownFirst && !sameList(storedFirst, shownFirst))
    problems.push(`first sort: stored order [${storedFirst.join(', ')}], expected [${shownFirst.join(', ')}]`);

  const lateId = await addLateArea(ws);
  await readyView(session, settings, 'home');
  editor = await openEditor(session);
  await showOnlyPanel(editor, 'mdi:floor-plan');
  await editor.locator(`.area-item[data-area-id="${lateId}"]`).waitFor();
  const listed = await areaListOrder(editor);
  if (listed.at(-1) !== lateId)
    problems.push(`new area "${LATE_AREA.name}" is not listed last after the saved order: [${listed.join(', ')}]`);
  const moved = await moveLastAreaToTop(session, editor, `new area "${LATE_AREA.name}" (#531)`);
  if (moved.problem) {
    problems.push(moved.problem);
    await closeEditor(session);
    return;
  }
  await saveEditor(session);
  const saved = await waitForStoredStrategy(ws, settings, `"${lateId}" in the stored area order`, (strategy) => {
    const order = pick(strategy, ['areas_display', 'order']);
    return Array.isArray(order) && order.includes(lateId);
  });
  const savedOrder = pick(saved, ['areas_display', 'order']);
  if (!sameList(savedOrder, moved.expected))
    problems.push(`stored order [${savedOrder.join(', ')}], expected [${moved.expected.join(', ')}]`);
  problems.push(...(await checkShownAreaOrder(session, settings, ws, moved.expected)));
}

/** Two custom badges for scenario d, told apart by their name. */
const CUSTOM_BADGES = [
  { name: 'S42 Badge A', yaml: 'type: entity\nentity: light.kitchen_lights\nname: S42 Badge A' },
  { name: 'S42 Badge B', yaml: 'type: entity\nentity: light.bed_light\nname: S42 Badge B' },
];
const CUSTOM_BADGE_NAMES = CUSTOM_BADGES.map((badge) => badge.name);

function storedBadgeNames(strategy) {
  const badges = pick(strategy, ['custom_badges']);
  if (!Array.isArray(badges)) return [];
  return badges.map((badge) => pick(badge, ['parsed_config', 'name']));
}

/** Badge names in the order the editor list shows them (read from each badge's YAML). */
async function badgeListOrder(editor) {
  return editor
    .locator('#custom-badges-list .custom-item textarea')
    .evaluateAll((areas) => areas.map((area) => (/name: (.+)/.exec(area.value) || [])[1] || null));
}

/** Badge names of scenario d in the order the overview shows them. */
async function shownBadgeOrder(session, settings) {
  await readyView(session, settings, 'home');
  const badges = await session.page.evaluate(collectBadgeConfigs);
  return badges.map((badge) => badge.name).filter((name) => CUSTOM_BADGE_NAMES.includes(name));
}

/** d) Custom badges reordered by drag & drop (#457): editor list, stored config and overview follow the new order. */
async function scenarioCustomBadgeOrder(session, settings, ws, problems) {
  if (storedBadgeNames(await storedStrategy(ws, settings)).length > 0)
    throw new Error('precondition: custom badges are already in the stored config');

  await readyView(session, settings, 'home');
  let editor = await openEditor(session);
  await showOnlyPanel(editor, 'mdi:label-outline');
  const items = editor.locator('#custom-badges-list .custom-item');
  for (const [index, badge] of CUSTOM_BADGES.entries()) {
    await editor.locator('#custom-badges-list + button.btn-primary').click();
    await items.nth(index).waitFor();
    const textarea = items.nth(index).locator('textarea');
    await textarea.fill(badge.yaml);
    await textarea.dispatchEvent('change');
  }
  await saveEditor(session);
  await waitForStoredStrategy(ws, settings, 'both custom badges in the stored config', (strategy) =>
    sameList(storedBadgeNames(strategy), CUSTOM_BADGE_NAMES)
  );
  const shownBefore = await shownBadgeOrder(session, settings);
  if (!sameList(shownBefore, CUSTOM_BADGE_NAMES))
    throw new Error(
      `precondition: overview shows the custom badges as [${shownBefore.join(', ')}], expected [${CUSTOM_BADGE_NAMES.join(', ')}]`
    );

  editor = await openEditor(session);
  await showOnlyPanel(editor, 'mdi:label-outline');
  const expected = [...CUSTOM_BADGE_NAMES].reverse();
  await dragOnto(
    session,
    items.nth(1).locator('.drag-handle'),
    items.nth(0).locator('.custom-item-header strong'),
    'second custom badge onto the first'
  );
  let listed = await badgeListOrder(editor);
  try {
    await waitFor(
      'the editor list to show the dragged badge first',
      async () => {
        listed = await badgeListOrder(editor);
        return sameList(listed, expected);
      },
      { timeoutMs: DRAG_RESULT_TIMEOUT_MS, intervalMs: 100 }
    );
  } catch (error) {
    if (!(error instanceof Error) || !error.message.startsWith('Timed out')) throw error;
    problems.push(`after the drag the editor list shows [${listed.join(', ')}], expected [${expected.join(', ')}]`);
    await closeEditor(session);
    return;
  }
  await saveEditor(session);
  await waitForStoredStrategy(ws, settings, 'the new custom badge order in the stored config', (strategy) =>
    sameList(storedBadgeNames(strategy), expected)
  );
  const shownAfter = await shownBadgeOrder(session, settings);
  if (!sameList(shownAfter, expected))
    problems.push(`overview shows the custom badges as [${shownAfter.join(', ')}], expected [${expected.join(', ')}]`);
}

/** Tab paths in the order the views order panel lists them (overview included). */
async function viewOrderListOrder(editor) {
  return editor
    .locator('#views-order-list .section-order-item')
    .evaluateAll((rows) => rows.map((row) => row.dataset.viewKey));
}

const VIEWS_DRAG_DISTANCE = 4;

/**
 * e) Tab order by drag & drop (views_order): a tab is dragged in front of the first movable one. The editor
 * list, the stored views_order and the tabs of the dashboard follow; the overview stays the first tab.
 */
async function scenarioViewsOrder(session, settings, ws, problems) {
  if (pick(await storedStrategy(ws, settings), ['views_order']) !== undefined)
    throw new Error('precondition: views_order is already in the stored config');

  const shownBefore = await readyViewPaths(session, settings);
  const editor = await openEditor(session);
  await showOnlyPanel(editor, 'mdi:tab');
  const rows = editor.locator('#views-order-list .section-order-item');
  await rows.first().waitFor();
  const before = await viewOrderListOrder(editor);
  if (!sameList(before, shownBefore))
    problems.push(`editor lists the tabs as [${before.join(', ')}], the dashboard shows [${shownBefore.join(', ')}]`);
  if (before.at(0) !== 'home') throw new Error(`precondition: overview is not listed first: [${before.join(', ')}]`);

  // A few rows apart, so handle and drop target fit into the dialog together.
  const dragged = before.at(Math.min(VIEWS_DRAG_DISTANCE + 1, before.length - 1));
  const target = before.at(1);
  const expected = ['home', dragged, ...before.slice(1).filter((key) => key !== dragged)];
  await dragOnto(
    session,
    editor.locator(`#views-order-list .section-order-item[data-view-key="${dragged}"] .drag-handle`),
    editor.locator(`#views-order-list .section-order-item[data-view-key="${target}"] .section-label`),
    `tab "${dragged}" onto "${target}"`
  );
  let listed = before;
  try {
    await waitFor(
      'the editor list to show the dragged tab behind the overview',
      async () => {
        listed = await viewOrderListOrder(editor);
        return sameList(listed, expected);
      },
      { timeoutMs: DRAG_RESULT_TIMEOUT_MS, intervalMs: 100 }
    );
  } catch (error) {
    if (!(error instanceof Error) || !error.message.startsWith('Timed out')) throw error;
    problems.push(`after the drag the editor list shows [${listed.join(', ')}], expected [${expected.join(', ')}]`);
    await closeEditor(session);
    return;
  }
  await saveEditor(session);
  const stored = await waitForStoredStrategy(ws, settings, 'views_order in the stored config', (strategy) =>
    Array.isArray(pick(strategy, ['views_order']))
  );
  const storedOrder = pick(stored, ['views_order']);
  if (!sameList(storedOrder, expected.slice(1)))
    problems.push(`stored views_order [${storedOrder.join(', ')}], expected [${expected.slice(1).join(', ')}]`);
  const shownAfter = await readyViewPaths(session, settings);
  if (!sameList(shownAfter, expected))
    problems.push(`dashboard shows the tabs as [${shownAfter.join(', ')}], expected [${expected.join(', ')}]`);
}

/** View paths of the dashboard in tab order, as Home Assistant got them from generate(). */
async function readyViewPaths(session, settings) {
  const outcome = await readyView(session, settings, 'home');
  return outcome.probe.views.map((view) => view.path);
}

const CUSTOM_VIEW_PATHS = ['s42-view-a', 's42-view-b', 's42-view-c'];

function storedCustomViewPaths(strategy) {
  const views = pick(strategy, ['custom_views']);
  return Array.isArray(views) ? views.map((view) => view.path) : [];
}

/** Path and selected position (after_view) of each custom view, as the editor list shows them. */
async function customViewList(editor) {
  return editor
    .locator('#custom-views-list > .custom-item')
    .evaluateAll((items) =>
      items.map((item) => `${item.querySelectorAll('input').item(1).value}:${item.querySelector('select').value}`)
    );
}

/**
 * f) Custom views reordered by drag & drop. Runs after e), so views_order is stored: the tabs must follow anyway.
 * The position of the first view is picked right before the drag, its dropdown value has to move along.
 */
async function scenarioCustomViewOrder(session, settings, ws, problems) {
  const before = await storedStrategy(ws, settings);
  if (storedCustomViewPaths(before).length > 0)
    throw new Error('precondition: custom views are already in the stored config');
  if (!Array.isArray(pick(before, ['views_order'])))
    throw new Error('precondition: no views_order in the stored config (scenario e failed?)');

  await readyView(session, settings, 'home');
  const editor = await openEditor(session);
  await showOnlyPanel(editor, 'mdi:tab-plus');
  const items = editor.locator('#custom-views-list > .custom-item');
  for (const [index, path] of CUSTOM_VIEW_PATHS.entries()) {
    await editor.locator('#custom-views-list + .custom-item-row button').first().click();
    const item = items.nth(index);
    await item.waitFor();
    for (const [field, value] of [
      [item.locator('input').nth(0), path],
      [item.locator('input').nth(1), path],
      [item.locator('textarea'), 'cards: [{type: markdown, content: S42}]'],
    ]) {
      await field.fill(value);
      await field.dispatchEvent('change');
    }
  }
  await items.nth(0).locator('select').selectOption('home');

  const [first, second, third] = CUSTOM_VIEW_PATHS;
  const expected = [second, first, third];
  const expectedList = [`${second}:`, `${first}:home`, `${third}:`];
  await dragOnto(
    session,
    items.nth(1).locator('.drag-handle'),
    items.nth(0).locator('.custom-item-header strong'),
    'second custom view onto the first'
  );
  let listed = [];
  try {
    await waitFor(
      'the editor list to show the dragged custom view first',
      async () => {
        listed = await customViewList(editor);
        return sameList(listed, expectedList);
      },
      { timeoutMs: DRAG_RESULT_TIMEOUT_MS, intervalMs: 100 }
    );
  } catch (error) {
    if (!(error instanceof Error) || !error.message.startsWith('Timed out')) throw error;
    problems.push(`after the drag the editor list shows [${listed.join(', ')}], expected [${expectedList.join(', ')}]`);
    await closeEditor(session);
    return;
  }
  await saveEditor(session);
  await waitForStoredStrategy(ws, settings, 'the new custom view order in the stored config', (strategy) =>
    sameList(storedCustomViewPaths(strategy), expected)
  );
  const tabs = (await readyViewPaths(session, settings)).filter((path) => CUSTOM_VIEW_PATHS.includes(path));
  if (!sameList(tabs, expected))
    problems.push(`dashboard shows the custom views as [${tabs.join(', ')}], expected [${expected.join(', ')}]`);
}

const SCENARIOS = [
  { name: 'a) open editor', run: scenarioOpenEditor },
  { name: 'b) change options, save, reload', run: scenarioChangeOptions },
  { name: 'c) area order + new area (#531)', run: scenarioAreaOrder },
  { name: 'd) custom badge order (#457)', run: scenarioCustomBadgeOrder },
  { name: 'e) tab order (views_order)', run: scenarioViewsOrder },
  { name: 'f) custom view order', run: scenarioCustomViewOrder },
];

/** Runs the editor scenarios in order. Once the editor cannot be opened, the later ones are skipped. */
export async function checkEditor(session, settings, ws) {
  const results = [];
  for (const scenario of SCENARIOS) {
    session.step = `editor ${scenario.name.slice(0, 2)}`;
    const issuesBefore = session.strategyIssues.length;
    // Scenarios push into this list, so findings made before a crash are kept.
    const problems = [];
    try {
      await scenario.run(session, settings, ws, problems);
    } catch (error) {
      problems.push(`crashed: ${error instanceof Error ? error.message : String(error)}`);
    }
    for (const issue of session.strategyIssues.slice(issuesBefore)) problems.push(`${issue.kind}: ${issue.text}`);
    if (problems.length > 0) {
      const file = `${settings.screenshotDir}/editor-${scenario.name.slice(0, 1)}-failed.png`;
      await session.page.screenshot({ path: file }).catch(() => undefined);
      problems.push(`screenshot: ${file}`);
    }
    results.push({ name: scenario.name, problems });
    if (scenario.run === scenarioOpenEditor && problems.length > 0) {
      results.push({ name: 'b) to f)', problems: ['skipped: the editor did not open cleanly'] });
      break;
    }
  }
  return results;
}
