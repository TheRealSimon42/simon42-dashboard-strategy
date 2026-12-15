// Fixture checks: the test entities of community fixes must show up on the dashboard the way each fix promises.
// "All views clean" alone cannot tell whether a radon sensor got its badge or a group lists its members.
// Every check that switches an option first proves the dashboard looks different without it, so a selector that never
// matches turns the test red instead of passing silently. Runs after the view check and before the editor scenarios;
// the stored dashboard config is restored after every check.
import { gotoView } from './browser-check.mjs';
import { USER_NAMED_ENTITY } from './fixtures.mjs';
import { waitFor } from './ha-api.mjs';
import { collectBadgeConfigs, collectCardConfigs, collectLightGroupMembers } from './page-probe.mjs';

// The lights card fills its group blocks after the view settled; give it a moment.
const LIGHT_GROUP_TIMEOUT_MS = 10000;

const RADON = { airq: 'sensor.e2e_radon_airq', eye: 'sensor.e2e_radon_eye', gasMeter: 'sensor.e2e_gas_meter' };
const LIGHT_GROUP = {
  area: 'kitchen',
  group: 'light.e2e_zigbee_group',
  members: ['light.e2e_zigbee_spot_1', 'light.e2e_zigbee_spot_2'],
};
const GARAGE = {
  area: 'garage',
  contact: 'binary_sensor.e2e_garage_door_contact',
  battery: 'sensor.e2e_garage_battery',
};

async function readyView(session, settings, viewPath) {
  const outcome = await gotoView(session, settings, viewPath);
  if (outcome.state !== 'ready') throw new Error(`view "${viewPath}" did not render: ${outcome.state}`);
}

async function badgeEntities(session, settings, viewPath) {
  await readyView(session, settings, viewPath);
  const badges = await session.page.evaluate(collectBadgeConfigs);
  return badges.map((badge) => badge.entity).filter(Boolean);
}

async function cardsOf(session, settings, viewPath) {
  await readyView(session, settings, viewPath);
  return session.page.evaluate(collectCardConfigs);
}

function mentionsEntity(card, entityId) {
  return JSON.stringify(card).includes(`"${entityId}"`);
}

/** Runs `check` with the seeded strategy config plus `patch`, and puts the stored config back afterwards. */
async function withStrategyPatch(ws, settings, patch, check) {
  const stored = await ws.call('lovelace/config', { url_path: settings.dashboardPath });
  await ws.call('lovelace/config/save', {
    url_path: settings.dashboardPath,
    config: { ...stored, strategy: { ...stored.strategy, ...patch } },
  });
  try {
    await check();
  } finally {
    await ws.call('lovelace/config/save', { url_path: settings.dashboardPath, config: stored });
  }
}

// -- Checks -------------------------------------------------------------------------------------------------------

/** #593: isolate a locked door, a generic sensor, a missing contact and a known alarm from the demo entities. */
async function checkSecurityStatus(session, settings, ws, problems) {
  const registry = await ws.call('config/entity_registry/list');
  const candidates = registry.map((item) => item.entity_id).filter((id) => /^(lock|cover|binary_sensor)\./.test(id));
  const baseline = ['lock.e2e_front_door_lock', 'binary_sensor.e2e_generic'];
  const contact = 'binary_sensor.e2e_offline_contact';
  const alarm = 'binary_sensor.e2e_co_alert';
  for (const id of [...baseline, contact, alarm]) {
    if (!candidates.includes(id)) throw new Error(`Missing test fixture: ${id}`);
  }
  const scenarios = [
    [[], 'All secure'],
    [[contact], 'Cannot verify security'],
    [[contact, alarm], '1 unsafe'],
    [[alarm], '1 unsafe'],
  ];
  for (const [extra, expected] of scenarios) {
    const hidden = candidates.filter((id) => !baseline.includes(id) && !extra.includes(id));
    const patch = {
      hide_unavailable_entities: true,
      areas_options: { living_room: { groups_options: { binary_sensor: { hidden } } } },
    };
    await withStrategyPatch(ws, settings, patch, async () => {
      await readyView(session, settings, 'home');
      const labels = await session.page.locator('simon42-summary-card .name').allTextContents();
      if (!labels.includes(expected))
        problems.push(`with [${extra.join(', ')}] expected "${expected}", got [${labels.join(', ')}]`);
    });
  }
}

/** Radon (#464/#521): a badge for the airQ sensor without device_class (radon unit only) and for device_class radon. */
async function checkRadon(session, settings, _ws, problems) {
  const bedroom = await badgeEntities(session, settings, 'bedroom');
  if (!bedroom.includes(RADON.airq))
    problems.push(`bedroom: no badge for ${RADON.airq} (Bq/m³, no device_class); badges: [${bedroom.join(', ')}]`);
  const office = await badgeEntities(session, settings, 'office');
  if (!office.includes(RADON.eye))
    problems.push(`office: no badge for ${RADON.eye} (device_class radon); badges: [${office.join(', ')}]`);
  if (office.includes(RADON.gasMeter)) problems.push(`office: the gas meter in m³ (${RADON.gasMeter}) got a badge`);
}

/** Integration light group (#547): with nested_light_groups the members from `group_entities` sit under the group. */
async function checkLightGroupMembers(session, settings, ws, problems) {
  await withStrategyPatch(ws, settings, { nested_light_groups: true }, async () => {
    await readyView(session, settings, LIGHT_GROUP.area);
    let members = null;
    try {
      await waitFor(
        `the members of ${LIGHT_GROUP.group} under the group`,
        async () => {
          members = await session.page.evaluate(collectLightGroupMembers, LIGHT_GROUP.group);
          return members !== null && LIGHT_GROUP.members.every((id) => members.includes(id));
        },
        { timeoutMs: LIGHT_GROUP_TIMEOUT_MS, intervalMs: 250 }
      );
    } catch (error) {
      if (!(error instanceof Error) || !error.message.startsWith('Timed out')) throw error;
      const shown = members === null ? 'the group has no group block (no members found)' : `[${members.join(', ')}]`;
      problems.push(
        `${LIGHT_GROUP.area}: expected [${LIGHT_GROUP.members.join(', ')}] under ${LIGHT_GROUP.group}, shows ${shown}`
      );
    }
  });
}

/** Garage door contact (#505/#506): no badge by default, a badge once show_garage_door_contacts_in_rooms is on. */
async function checkGarageDoorBadge(session, settings, ws, problems) {
  const before = await badgeEntities(session, settings, GARAGE.area);
  if (before.includes(GARAGE.contact))
    throw new Error(`precondition: ${GARAGE.contact} already has a badge without the option`);
  await withStrategyPatch(ws, settings, { show_garage_door_contacts_in_rooms: true }, async () => {
    const after = await badgeEntities(session, settings, GARAGE.area);
    if (!after.includes(GARAGE.contact))
      problems.push(`garage: no badge for ${GARAGE.contact} with the option on; badges: [${after.join(', ')}]`);
  });
}

/** Battery of a hidden area (#507): grouped by areas, the batteries view still lists the Garage battery. */
async function checkHiddenAreaBattery(session, settings, ws, problems) {
  const patch = { group_batteries_by_areas: true, areas_display: { hidden: [GARAGE.area] } };
  await withStrategyPatch(ws, settings, patch, async () => {
    const cards = await cardsOf(session, settings, 'batteries');
    if (!cards.some((card) => mentionsEntity(card, GARAGE.battery)))
      problems.push(`batteries view (grouped by areas, Garage hidden) does not show ${GARAGE.battery}`);
  });
}

/** Tile names (#540/#564): a device entity with a user-given name shows exactly that name, without the device name. */
async function checkUserGivenTileName(session, settings, _ws, problems) {
  const cards = await cardsOf(session, settings, USER_NAMED_ENTITY.area);
  const tile = cards.find((card) => card.type === 'tile' && card.entity === USER_NAMED_ENTITY.entity);
  if (!tile) problems.push(`${USER_NAMED_ENTITY.area}: no tile for ${USER_NAMED_ENTITY.entity}`);
  else if (tile.name !== USER_NAMED_ENTITY.name)
    problems.push(`tile of ${USER_NAMED_ENTITY.entity} is named "${tile.name}", expected "${USER_NAMED_ENTITY.name}"`);
}

/** A scene targeting the subgroup must not be duplicated on the parent (#503). */
async function checkNestedScenes(session, settings, ws, problems) {
  const patch = { nested_light_groups: true, light_group_scene_chips_in_rooms: true };
  await withStrategyPatch(ws, settings, patch, async () => {
    await readyView(session, settings, 'living_room');
    const card = session.page.locator('simon42-lights-group-card').first();
    const rows = await card
      .locator('.chips:not(:empty)')
      .evaluateAll((items) => items.map((item) => [item.dataset.entityId, item.dataset.scenes]));
    const owners = new Map(rows);
    if (
      owners.get('light.e2e_living_room_group') !== 'scene.e2e_reading' ||
      owners.get('light.e2e_parent') !== 'scene.e2e_together'
    ) {
      problems.push('unexpected nested scene chips: ' + JSON.stringify(rows));
    }
  });
}

/** Nested tiles have to fit their own group, even in a narrow section. */
async function checkNestedWidth(session, settings, ws, problems) {
  await withStrategyPatch(ws, settings, { nested_light_groups: true }, async () => {
    await readyView(session, settings, 'living_room');
    const card = session.page.locator('simon42-lights-group-card').first();
    const leaf = card.locator('.group-block .group-block .group-children > hui-tile-card').first();
    await leaf.waitFor({ state: 'visible', timeout: LIGHT_GROUP_TIMEOUT_MS });
    const overflow = await card
      .locator('.group-children')
      .evaluateAll((grids) => grids.map((grid) => grid.scrollWidth - grid.clientWidth));
    if (overflow.some((width) => width > 1)) problems.push('nested grid overflows in pixels: ' + overflow.join(', '));
  });
}

/** #530: the alert has no sensor of its own. Its actual click opens maintenance without a summary tile. */
async function checkUnavailableBadge(session, settings, ws, problems) {
  const patch = { show_unavailable_alert_badge: true, show_maintenance_summary: false };
  await withStrategyPatch(ws, settings, patch, async () => {
    await readyView(session, settings, 'home');
    const badges = await session.page.evaluate(collectBadgeConfigs);
    const alert = badges.find((badge) => badge.icon === 'mdi:alert-circle-outline');
    if (!alert || alert.type !== 'shortcut' || alert.entity || !(Number(alert.text) > 0)) {
      problems.push(`unexpected unavailable alert: ${JSON.stringify(alert)}`);
      return;
    }
    await session.page.locator('hui-shortcut-badge').click({ timeout: 5000 });
    await session.page.waitForURL(`${settings.origin}/${settings.dashboardPath}/maintenance`, { timeout: 5000 });
    await waitFor('offline sensor on maintenance page', async () => {
      const cards = await session.page.evaluate(collectCardConfigs);
      return cards.some((card) => mentionsEntity(card, 'sensor.e2e_offline'));
    }, { timeoutMs: 10000, intervalMs: 250 });
  });
}

const CHECKS = [
  { name: 'unavailable badge opens maintenance (#530)', run: checkUnavailableBadge },
  { name: 'nested light group width', run: checkNestedWidth },
  { name: 'nested group scenes (#503)', run: checkNestedScenes },
  { name: 'radon badges (#464)', run: checkRadon },
  { name: 'light group members from group_entities (#547)', run: checkLightGroupMembers },
  { name: 'security tile distinguishes missing contacts from alarms (#593)', run: checkSecurityStatus },
  { name: 'garage door badge with option (#506)', run: checkGarageDoorBadge },
  { name: 'battery of a hidden area (#507)', run: checkHiddenAreaBattery },
  { name: 'user-given tile name (#564)', run: checkUserGivenTileName },
];

/** Runs every fixture check; one crashing check does not stop the others. */
export async function checkFixtures(session, settings, ws) {
  const results = [];
  for (const [index, check] of CHECKS.entries()) {
    session.step = `fixture ${index + 1}`;
    const issuesBefore = session.strategyIssues.length;
    const problems = [];
    try {
      await check.run(session, settings, ws, problems);
    } catch (error) {
      problems.push(`crashed: ${error instanceof Error ? error.message : String(error)}`);
    }
    for (const issue of session.strategyIssues.slice(issuesBefore)) problems.push(`${issue.kind}: ${issue.text}`);
    if (problems.length > 0) {
      const file = `${settings.screenshotDir}/fixture-${index + 1}-failed.png`;
      await session.page.screenshot({ path: file }).catch(() => undefined);
      problems.push(`screenshot: ${file}`);
    }
    results.push({ name: check.name, problems });
  }
  return results;
}
