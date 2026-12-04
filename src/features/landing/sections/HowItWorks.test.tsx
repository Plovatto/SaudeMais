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

  it('keeps the plain sentence as the heading name around the accent words', () => {
    render(<HowItWorks />);

    const heading = screen.getByRole('heading', { level: 2, name: 'Comece em três passos.' });
    expect(heading.querySelector('[data-lp-accent]')).toHaveTextContent('três passos.');
  });

  it('keeps the step numbers out of the accessibility tree', () => {
    render(<HowItWorks />);

    const list = screen.getByRole('list');
    expect(list.querySelectorAll('[data-lp-node]')).toHaveLength(3);
    for (const node of list.querySelectorAll('[data-lp-node]'))
      expect(node.closest('[aria-hidden="true"]')).not.toBeNull();
  });
});
