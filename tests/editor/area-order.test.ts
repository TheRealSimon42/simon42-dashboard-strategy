import { describe, expect, it } from 'vitest';
import { moveArea, resolveAreaOrder } from '../../src/editor/area-order';
import type { AreaRegistryEntry } from '../../src/types/registries';

function area(area_id: string, name: string): AreaRegistryEntry {
  return { area_id, name } as AreaRegistryEntry;
}

const AREAS = [area('kueche', 'Küche'), area('bad', 'Bad'), area('flur', 'Flur'), area('neu', 'Abstellraum')];

describe('resolveAreaOrder', () => {
  it('appends areas created after the order was saved (#531)', () => {
    expect(resolveAreaOrder(AREAS, ['kueche', 'flur'])).toEqual(['kueche', 'flur', 'neu', 'bad']);
  });

  it('lists areas alphabetically without a configured order', () => {
    expect(resolveAreaOrder(AREAS, [])).toEqual(['neu', 'bad', 'flur', 'kueche']);
  });

  it('drops deleted areas and duplicates', () => {
    expect(resolveAreaOrder(AREAS, ['weg', 'bad', 'bad', 'kueche', 'flur', 'neu'])).toEqual(['bad', 'kueche', 'flur', 'neu']);
  });
});

describe('moveArea', () => {
  it('moves a new area to the top (#531)', () => {
    const order = resolveAreaOrder(AREAS, ['kueche', 'flur', 'bad']);
    expect(moveArea(order, 'neu', 'kueche')).toEqual(['neu', 'kueche', 'flur', 'bad']);
  });

  it('moves an area down to the position of the target', () => {
    expect(moveArea(['a', 'b', 'c'], 'a', 'c')).toEqual(['b', 'c', 'a']);
  });

  it('returns null when nothing moves', () => {
    expect(moveArea(['a', 'b'], 'a', 'a')).toBeNull();
    expect(moveArea(['a', 'b'], 'x', 'a')).toBeNull();
  });
});
