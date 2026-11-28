import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Heatmap, type HeatmapAxis } from './Heatmap';

const axis = (names: string[]): HeatmapAxis[] =>
  names.map((name) => ({ key: name, label: name, short: name }));

const heatmap = (rows: string[], columns: string[], values: number[][]) => (
  <Heatmap
    label="Procura"
    rowHeader="Dia"
    rows={axis(rows)}
    columns={axis(columns)}
    values={values}
    describe={(value) => `${value} agendamentos`}
    peakLabel="Pico"
  />
);

const focusable = () => screen.getAllByRole('gridcell').filter((cell) => cell.tabIndex === 0);

describe('Heatmap', () => {
  it('keeps one focusable cell inside the grid when the data shrinks', () => {
    const { rerender } = render(
      heatmap(
        ['Seg', 'Ter'],
        ['8h', '9h', '10h'],
        [
          [1, 2, 3],
          [4, 5, 9],
        ],
      ),
    );
    expect(focusable()).toHaveLength(1);
    expect(focusable()[0]).toHaveAccessibleName('9 agendamentos');

    rerender(heatmap(['Seg'], ['8h', '9h'], [[0, 0]]));

    expect(focusable()).toHaveLength(1);
    expect(screen.queryByText(/Ter/)).not.toBeInTheDocument();
  });

  it('jumps to the first and last cell with Ctrl+Home and Ctrl+End', async () => {
    const user = userEvent.setup();
    render(
      heatmap(
        ['Seg', 'Ter'],
        ['8h', '9h', '10h'],
        [
          [7, 2, 3],
          [4, 5, 6],
        ],
      ),
    );
    await user.click(screen.getByRole('gridcell', { name: '5 agendamentos' }));

    await user.keyboard('{Control>}{End}{/Control}');
    expect(screen.getByRole('gridcell', { name: '6 agendamentos' })).toHaveFocus();
    await user.keyboard('{Control>}{Home}{/Control}');
    expect(screen.getByRole('gridcell', { name: '7 agendamentos' })).toHaveFocus();
    expect(focusable()).toHaveLength(1);
  });
});
