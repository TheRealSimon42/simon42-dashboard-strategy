// Editor roundtrip for the agenda calendar checkboxes (#497 / #502):
// all selected = key removed (default "all" stays), a partial selection is
// stored in the order of the available list, and the last calendar can't be
// deselected (the checkbox is disabled, see renderSectionOrderPanel).

import { describe, expect, it } from 'vitest';

import { agendaCalendarsChanged } from '../../src/editor/panels/SectionOrderPanel';
import type { StrategyEditorHost } from '../../src/editor/editor-host';
import type { Simon42StrategyConfig } from '../../src/types/strategy';

const AVAILABLE = ['calendar.family', 'calendar.work', 'calendar.school'];

function makeHost(config: Simon42StrategyConfig): { host: StrategyEditorHost; fired: Simon42StrategyConfig[] } {
  const fired: Simon42StrategyConfig[] = [];
  const host = {
    _config: config,
    _fireConfigChanged(newConfig: Simon42StrategyConfig) {
      fired.push(newConfig);
    },
  } as unknown as StrategyEditorHost;
  return { host, fired };
}

describe('agendaCalendarsChanged', () => {
  it('stores the remaining calendars when one is deselected from the default (all)', () => {
    const { host, fired } = makeHost({ show_agenda_section: true });
    agendaCalendarsChanged(host, 'calendar.work', false, AVAILABLE);
    expect(fired.at(-1)?.agenda_calendar_entities).toEqual(['calendar.family', 'calendar.school']);
  });

  it('removes the key again once every calendar is selected', () => {
    const { host, fired } = makeHost({
      show_agenda_section: true,
      agenda_calendar_entities: ['calendar.family', 'calendar.school'],
    });
    agendaCalendarsChanged(host, 'calendar.work', true, AVAILABLE);
    expect(fired.at(-1)).toEqual({ show_agenda_section: true });
    expect('agenda_calendar_entities' in (fired.at(-1) ?? {})).toBe(false);
  });

  it('drops calendars that are no longer available when saving a selection', () => {
    const { host, fired } = makeHost({ agenda_calendar_entities: ['calendar.gone', 'calendar.family'] });
    agendaCalendarsChanged(host, 'calendar.work', true, AVAILABLE);
    expect(fired.at(-1)?.agenda_calendar_entities).toEqual(['calendar.family', 'calendar.work']);
  });
});
