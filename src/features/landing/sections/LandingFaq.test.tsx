import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '@lib/i18n';
import { LandingFaq } from './LandingFaq';

const FIRST = 'Preciso instalar alguma coisa?';
const SECOND = 'Quem pode ver meus dados?';

const summaryOf = (question: string) => {
  const summary = screen.getByText(question);
  if (summary.tagName !== 'SUMMARY') throw new Error(`Summary for ${question} not found`);
  return summary;
};

const detailsOf = (question: string) => summaryOf(question).closest('details');

beforeEach(async () => {
  await i18n.loadNamespaces('landing');
});

describe('landing faq', () => {
  it('opens one question at a time', async () => {
    const user = userEvent.setup();
    render(<LandingFaq />);

    await user.tab();
    expect(summaryOf(FIRST)).toHaveFocus();
    await user.tab();
    expect(summaryOf(SECOND)).toHaveFocus();

    await user.click(summaryOf(FIRST));
    await waitFor(() => expect(detailsOf(FIRST)).toHaveAttribute('open'));

    await user.click(summaryOf(SECOND));
    await waitFor(() => expect(detailsOf(SECOND)).toHaveAttribute('open'));
    await waitFor(() => expect(detailsOf(FIRST)).not.toHaveAttribute('open'));
    const section = screen.getByRole('region', { name: 'Dúvidas frequentes.' });
    expect(section.querySelectorAll('details[open]')).toHaveLength(1);
  });
});
