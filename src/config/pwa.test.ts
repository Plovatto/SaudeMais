import { describe, expect, it } from 'vitest';
import { areas } from '@constants/areas';
import { PWA_SHORTCUTS } from './pwa';

describe('PWA shortcuts', () => {
  it('open pages of the patient area whose title is the shortcut name', () => {
    for (const { page, path } of PWA_SHORTCUTS) {
      const found = areas.patient.pages.find(
        (candidate) => `${areas.patient.base}/${candidate.path}` === path,
      );
      expect(found?.title, path).toBe(`pages.${page}`);
    }
  });
});
