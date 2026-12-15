import { describe, expect, it, vi } from 'vitest';
import { Registry } from '../../src/Registry';
import type { HomeAssistant } from '../../src/types/homeassistant';
import { makeHass, type HassFixtureSpec } from '../fixtures/hass';

interface Card {
  hass?: HomeAssistant;
  hidden: boolean;
  setConfig(config: Record<string, unknown>): void;
  willUpdate(changed: Map<string, unknown>): void;
  _getDisplayConfig(): { color: string; name: string; path: string };
}
let SummaryCard: new () => Card;
vi.stubGlobal('customElements', {
  define(_name: string, cls: new () => Card) {
    SummaryCard = cls;
  },
});
await import('../../src/cards/SummaryCard');

function security(hass: HomeAssistant, hideUnavailable = false) {
  Registry.resetForTesting();
  Registry.initialize(hass, {});
  const card = new SummaryCard();
  card.hidden = false;
  card.setConfig({ summary_type: 'security', hide_unavailable_entities: hideUnavailable });
  return function update(next: HomeAssistant = hass) {
    const previous = card.hass;
    card.hass = next;
    card.willUpdate(new Map([['hass', previous]]));
    return card._getDisplayConfig();
  };
}

const safe: HassFixtureSpec = {
  entities: [
    { entity_id: 'lock.entry', state: 'locked' },
    { entity_id: 'cover.gate', state: 'closed', attributes: { device_class: 'gate' } },
    { entity_id: 'binary_sensor.contact', state: 'off', attributes: { device_class: 'door' } },
  ],
};
const uncertain = { color: 'grey', name: 'Cannot verify security', path: 'security' };

describe('security tile status', () => {
  it('only confirms a nonempty, fully safe set', () => {
    expect(security(makeHass(safe))()).toMatchObject({ color: 'grey', name: 'All secure', path: 'security' });
    expect(security(makeHass())()).toMatchObject(uncertain);
  });

  it.each([
    ['lock.entry', 'jammed'],
    ['lock.entry', 'locking'],
    ['lock.entry', 'unlocking'],
    ['cover.gate', 'opening'],
    ['cover.gate', 'closing'],
    ['binary_sensor.contact', 'unknown'],
    ['binary_sensor.contact', 'unavailable'],
    ['binary_sensor.contact', 'unexpected'],
  ])('%s = %s prevents an all-clear even with availability filtering', (id, value) => {
    const hass = makeHass(safe);
    Reflect.get(hass.states, id).state = value;
    expect(security(hass, true)()).toMatchObject(uncertain);
  });

  it('localizes the unverified state in Hungarian', () => {
    expect(security(makeHass({ language: 'hu' }))()).toMatchObject({ name: 'A biztonsági állapot nem ellenőrizhető' });
  });

  it('keeps excluded, unrelated and pseudo-contact entities out of the verdict', () => {
    const hass = makeHass({
      entities: [
        { entity_id: 'lock.entry', state: 'locked' },
        { entity_id: 'lock.hidden', hidden: true },
        { entity_id: 'lock.disabled', disabled_by: 'user' },
        { entity_id: 'lock.excluded', labels: ['no_dboard'] },
        { entity_id: 'binary_sensor.diagnostic', entity_category: 'diagnostic' },
        { entity_id: 'binary_sensor.fuel', platform: 'tankerkoenig', attributes: { device_class: 'opening' } },
        { entity_id: 'binary_sensor.relay', device_id: 'relay', attributes: { device_class: 'opening' } },
        { entity_id: 'switch.relay', device_id: 'relay' },
        { entity_id: 'cover.blind', state: 'open', attributes: { device_class: 'blind' } },
      ],
    });
    delete hass.states['lock.disabled'];
    expect(security(hass)()).toMatchObject({ color: 'grey', name: 'All secure' });
  });

  it.each(['carbon_monoxide', 'safety', 'tamper', 'lock'])('counts %s alarms like the security view', (deviceClass) => {
    const hass = makeHass({
      entities: [
        { entity_id: 'lock.entry', state: 'locked' },
        { entity_id: 'binary_sensor.alarm', state: 'on', attributes: { device_class: deviceClass } },
      ],
    });
    expect(security(hass)()).toMatchObject({ color: 'yellow', name: '1 unsafe' });
  });

  it.each([
    ['binary_sensor.generic', 'on', 'door'],
    ['cover.generic', 'open', 'gate'],
  ])('rechecks %s if its device class arrives late, without a registry update', (id, value, deviceClass) => {
    const hass = makeHass({
      entities: [
        { entity_id: 'lock.entry', state: 'locked' },
        { entity_id: id, state: value },
      ],
    });
    const update = security(hass);
    expect(update()).toMatchObject({ name: 'All secure' });
    const states = { ...hass.states };
    Reflect.deleteProperty(states, id);
    expect(update({ ...hass, states })).toMatchObject(uncertain);
    expect(update(hass)).toMatchObject({ name: 'All secure' });
    Reflect.get(hass.states, id).attributes.device_class = deviceClass;
    expect(update()).toMatchObject({ color: 'yellow', name: '1 unsafe' });
  });

  it('picks up a first alarm even when the initial set of classified entities was empty', () => {
    const hass = makeHass({
      entities: [{ entity_id: 'binary_sensor.alarm', state: 'on', attributes: { device_class: 'carbon_monoxide' } }],
    });
    const update = security({ ...hass, states: {} });
    expect(update()).toMatchObject(uncertain);
    expect(update(hass)).toMatchObject({ name: '1 unsafe' });
    expect(update({ ...hass, states: {} })).toMatchObject(uncertain);
  });

  it('honours no_security on a missing contact and on a confirmed alarm', () => {
    const hass = makeHass({
      entities: [
        { entity_id: 'lock.entry', state: 'locked' },
        { entity_id: 'binary_sensor.contact', labels: ['no_security'] },
        { entity_id: 'binary_sensor.alarm', labels: ['no_security'], attributes: { device_class: 'carbon_monoxide' } },
      ],
    });
    delete hass.states['binary_sensor.contact'];
    expect(security(hass)()).toMatchObject({ name: 'All secure' });
  });

  it('keeps the existing alert count ahead of uncertainty', () => {
    const hass = makeHass(safe);
    hass.states['lock.entry'].state = 'unlocked';
    hass.states['cover.gate'].state = 'open';
    hass.states['binary_sensor.contact'].state = 'on';
    const update = security(hass);
    expect(update()).toMatchObject({ color: 'yellow', name: '3 unsafe' });
    delete hass.states['lock.entry'];
    expect(update()).toMatchObject({ color: 'yellow', name: '2 unsafe' });
  });

  it.each(['lock.entry', 'cover.gate', 'binary_sensor.contact'])(
    'tracks %s from missing through recovery and loss',
    (id) => {
      const hass = makeHass(safe);
      const states = { ...hass.states };
      Reflect.deleteProperty(states, id);
      const missing = { ...hass, states };
      const update = security(missing, true);
      expect(update()).toMatchObject(uncertain);
      expect(update(hass)).toMatchObject({ color: 'grey', name: 'All secure' });
      expect(update(missing)).toMatchObject(uncertain);
    }
  );
});
