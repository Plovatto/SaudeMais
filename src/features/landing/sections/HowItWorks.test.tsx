import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '@lib/i18n';
import { HowItWorks } from './HowItWorks';

beforeEach(async () => {
  await i18n.loadNamespaces('landing');
});

describe('how it works', () => {
  it('lists the three steps in order', () => {
    render(<HowItWorks />);

    const section = screen.getByRole('region', { name: 'Comece em três passos.' });
    const list = within(section).getByRole('list');
    expect(list.tagName).toBe('OL');
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((step) => within(step).getByRole('heading', { level: 3 }).textContent),
    ).toEqual(['Crie sua conta', 'Marque sua consulta', 'Acompanhe tudo']);
  });
});
