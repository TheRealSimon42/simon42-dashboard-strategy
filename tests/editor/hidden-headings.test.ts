// Editor list for "hide section headings" (#517): the opt-in sections
// (plants, agenda, todos, persons, vacuums, maintenance) join the list,
// existing saved keys keep working, and the roundtrip stays minimal
// (key removed again once nothing is hidden).

import { describe, expect, it } from 'vitest';

import { toggleHiddenHeading } from '../../src/editor/panels/SectionOrderPanel';
import type { StrategyEditorHost } from '../../src/editor/editor-host';
import { ALL_HEADING_KEYS, type Simon42StrategyConfig } from '../../src/types/strategy';
import de from '../../src/translations/de.json';
import en from '../../src/translations/en.json';

const LEGACY_KEYS = ['overview', 'summaries', 'favorites', 'custom_cards', 'areas', 'areas_other', 'weather', 'energy'];
const OPT_IN_KEYS = ['plants', 'agenda', 'todos', 'persons', 'vacuums', 'maintenance'];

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

describe('hidden section headings: editor list', () => {
  it('keeps the existing keys first and in their order', () => {
    expect(ALL_HEADING_KEYS.slice(0, LEGACY_KEYS.length)).toEqual(LEGACY_KEYS);
  });

  it('offers the opt-in sections', () => {
    expect(ALL_HEADING_KEYS.slice(LEGACY_KEYS.length)).toEqual(OPT_IN_KEYS);
  });

  it('has a de and en label for every key', () => {
    for (const key of ALL_HEADING_KEYS) {
      expect(Reflect.get(de.editor, `heading_label_${key}`)).toBeTypeOf('string');
      expect(Reflect.get(en.editor, `heading_label_${key}`)).toBeTypeOf('string');
    }
  });
});

describe('toggleHiddenHeading', () => {
  it('adds a new key next to a previously saved one', () => {
    const { host, fired } = makeHost({ hidden_section_headings: ['areas'] });
    toggleHiddenHeading(host, 'vacuums', true);
    expect(fired.at(-1)?.hidden_section_headings).toEqual(['areas', 'vacuums']);
  });

  it('removes the option again once nothing is hidden', () => {
    const { host, fired } = makeHost({ show_vacuums_section: true, hidden_section_headings: ['vacuums'] });
    toggleHiddenHeading(host, 'vacuums', false);
    expect(fired.at(-1)).toEqual({ show_vacuums_section: true });
  });
});
