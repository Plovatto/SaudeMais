import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { stubMatchMedia } from '@/test/match-media';
import { ResultImages } from './ResultImages';

const images = [
  {
    url: 'https://files.example.com/a.png?signature=1',
    contentType: 'image/png' as const,
    sizeBytes: 100,
    description: 'Ilustração de uma radiografia de tórax.',
  },
  {
    url: 'https://files.example.com/b.png?signature=2',
    contentType: 'image/png' as const,
    sizeBytes: 200,
    description: 'Ilustração de uma radiografia de perfil.',
  },
];

describe('ResultImages', () => {
  it('renders nothing when the result has no images', () => {
    const { container } = render(<ResultImages images={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows each image lazily with its alternative text', () => {
    render(<ResultImages images={images} />);

    const thumbnails = screen.getAllByRole('img');
    expect(thumbnails.map((image) => image.getAttribute('alt'))).toEqual(
      images.map((image) => image.description),
    );
    for (const image of thumbnails) expect(image).toHaveAttribute('loading', 'lazy');
    expect(screen.getAllByRole('button')).toHaveLength(images.length);
  });

  it('enlarges the chosen image in a dialog', async () => {
    stubMatchMedia(() => false);
    render(<ResultImages images={images} />);

    await userEvent.click(screen.getAllByRole('button')[1] as HTMLElement);

    const dialog = await screen.findByRole('dialog');
    expect(dialog.querySelector('img')).toHaveAttribute('src', images[1]?.url);
  });
});
