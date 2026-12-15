import { afterEach, describe, expect, it } from 'vitest';

import { localize, setupLocalize } from '../../src/utils/localize';
import type { HomeAssistant } from '../../src/types/homeassistant';

function hassWithLanguage(language: string): HomeAssistant {
  return { locale: { language }, language } as unknown as HomeAssistant;
}

describe('localize', () => {
  afterEach(() => {
    setupLocalize(hassWithLanguage('en'));
  });

  it('returns Slovak texts for language sk (#548)', () => {
    setupLocalize(hassWithLanguage('sk'));
    expect(localize('views.lights')).toBe('Svetlá');
    expect(localize('views.overview')).toBe('Prehľad');
  });

  it('returns Arabic texts for language ar', () => {
    setupLocalize(hassWithLanguage('ar'));
    expect(localize('views.lights')).toBe('الأضواء');
    expect(localize('views.overview')).toBe('نظرة عامة');
    expect(localize('summary.security_unverified')).toBe('يتعذّر التحقق من حالة الأمان');
  });
});
