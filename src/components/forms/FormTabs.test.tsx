import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { FormTabs, type FormTab } from './FormTabs';

const tabs = (invalid: boolean): FormTab[] => [
  { value: 'dados', label: 'Dados', content: <input aria-label="Nome" /> },
  {
    value: 'horarios',
    label: 'Horários',
    invalid,
    content: <input aria-label="Abre" aria-invalid={invalid || undefined} />,
  },
];

describe('FormTabs', () => {
  it('opens the invalid tab and focuses its field on every failed attempt', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<FormTabs id="form" label="Seções" tabs={tabs(false)} attempt={0} />);
    rerender(<FormTabs id="form" label="Seções" tabs={tabs(true)} attempt={1} />);

    expect(screen.getByRole('tab', { name: 'Horários' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('tab', { name: 'Dados' }));
    expect(screen.getByRole('tab', { name: 'Dados' })).toHaveAttribute('aria-selected', 'true');

    rerender(<FormTabs id="form" label="Seções" tabs={tabs(true)} attempt={2} />);

    expect(screen.getByRole('tab', { name: 'Horários' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('textbox', { name: 'Abre' })).toHaveFocus();
  });

  it('keeps the chosen tab while nothing is invalid', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<FormTabs id="form" label="Seções" tabs={tabs(false)} attempt={0} />);
    await user.click(screen.getByRole('tab', { name: 'Horários' }));

    rerender(<FormTabs id="form" label="Seções" tabs={tabs(false)} attempt={1} />);

    expect(screen.getByRole('tab', { name: 'Horários' })).toHaveAttribute('aria-selected', 'true');
  });
});
