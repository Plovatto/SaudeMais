import { describe, expect, it } from 'vitest';
import { areas } from '@constants/areas';
import { PWA_SHORTCUTS, START_URL_PATH } from './pwa';
import { PUBLIC_PAGE } from './site';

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

describe('PWA launch', () => {
  it('opens the installed app on the sign-in page', () => {
    expect(START_URL_PATH).toBe(PUBLIC_PAGE.login);
  });
});
