import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Markdown } from './Markdown';

describe('Markdown', () => {
  it('renders bold text, lists and line breaks', () => {
    const { container } = render(
      <Markdown
        text={'Você tem **2 consultas**:\n- Cardiologia\n- Dermatologia\n\nPrimeira linha\nSegunda linha'}
      />,
    );
    expect(screen.getByText('2 consultas').tagName).toBe('STRONG');
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Cardiologia',
      'Dermatologia',
    ]);
    expect(container.querySelectorAll('br')).toHaveLength(1);
  });

  it('keeps numbered lists ordered', () => {
    render(<Markdown text={'1. Escolha a especialidade\n2. Escolha o horário'} />);
    expect(screen.getByRole('list').tagName).toBe('OL');
  });

  it('keeps only the text of links and drops raw HTML', () => {
    const { container } = render(
      <Markdown
        text={'Veja [o site](https://exemplo.com) <a href="https://x.com">aqui</a> <script>alert(1)</script>'}
      />,
    );
    expect(container.querySelector('a')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(container.textContent).toBe('Veja o site aqui alert(1)');
    expect(container.textContent).not.toContain('https://');
  });

  it('drops tags rebuilt from nested fragments', () => {
    const { container } = render(<Markdown text={'oi <<b>script>alert(1)'} />);
    expect(container.textContent).toBe('oi alert(1)');
  });
});
