import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { MOTION_EASE, MOTION_MS, MOTION_QUERY } from '@lib/motion';
import { stubMatchMedia } from '@/test/match-media';
import { Button } from './Button';
import { Dropdown } from './Dropdown';
import { Pagination } from './Pagination';
import { paginationRange } from './pagination-range';
import { Popover } from './Popover';
import { RadioChips } from './RadioChips';
import { SectionCard } from './SectionCard';
import { Switch } from './Switch';
import { swapEnter, swapExit } from './swap-motion';
import { TabPanel, Tabs } from './Tabs';
import { TOAST_DURATION_MS, ToastProvider } from './ToastProvider';
import { useToast } from './useToast';

describe('Button', () => {
  it('blocks clicks while loading, keeps focus and says it is loading', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Entrar
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Entrar, Carregando' });
    button.focus();
    await user.click(button);

    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).not.toHaveAttribute('disabled');
    expect(button).toHaveFocus();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('does not submit its form while loading, by click or by Enter in a field', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <input aria-label="E-mail" />
        <Button type="submit" loading>
          Entrar
        </Button>
      </form>,
    );

    await user.click(screen.getByRole('button', { name: 'Entrar, Carregando' }));
    await user.type(screen.getByLabelText('E-mail'), 'a{Enter}');

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('stays natively disabled when it is also loading', () => {
    render(
      <Button disabled loading>
        Salvar
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Salvar, Carregando' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('does not submit forms unless asked to', () => {
    render(<Button>Cancelar</Button>);

    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveAttribute('type', 'button');
  });
});

describe('Switch', () => {
  it('reports its state and toggles', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [on, setOn] = useState(false);
      return <Switch checked={on} onCheckedChange={setOn} label="Segunda-feira ativa" />;
    }
    render(<Harness />);
    const toggle = screen.getByRole('switch', { name: 'Segunda-feira ativa' });

    expect(toggle).toHaveAttribute('aria-checked', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
  });

  it('marks itself busy without disabling and ignores clicks while saving', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Switch checked={false} busy onCheckedChange={onCheckedChange} label="Segunda-feira ativa" />);
    const toggle = screen.getByRole('switch', { name: 'Segunda-feira ativa' });

    expect(toggle).toHaveAttribute('aria-busy', 'true');
    expect(toggle).toHaveAttribute('aria-disabled', 'true');
    expect(toggle).not.toHaveAttribute('disabled');
    await user.click(toggle);
    expect(onCheckedChange).not.toHaveBeenCalled();
  });
});

describe('Tabs', () => {
  function Harness() {
    const [tab, setTab] = useState<'confirmadas' | 'pendentes' | 'historico'>('confirmadas');
    return (
      <>
        <Tabs
          id="agenda"
          label="Agenda"
          value={tab}
          onValueChange={setTab}
          items={[
            { value: 'confirmadas', label: 'Confirmadas' },
            { value: 'pendentes', label: 'A confirmar' },
            { value: 'historico', label: 'Histórico' },
          ]}
        />
        <TabPanel tabsId="agenda" value={tab}>
          Conteúdo {tab}
        </TabPanel>
      </>
    );
  }

  it('brings the selected tab into its own row without scrolling the page', () => {
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
    const scrollLeft = vi.spyOn(Element.prototype, 'scrollLeft', 'set');
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const selected = this.getAttribute('aria-selected') === 'true';
      return DOMRect.fromRect(selected ? { x: 250, width: 70 } : { x: 0, width: 200 });
    });
    render(
      <Tabs
        id="filtros"
        label="Filtros"
        variant="line"
        value="historico"
        onValueChange={() => undefined}
        items={[
          { value: 'confirmadas', label: 'Confirmadas' },
          { value: 'historico', label: 'Histórico' },
        ]}
      />,
    );

    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(scrollLeft).toHaveBeenCalledWith(120);
    vi.restoreAllMocks();
  });

  it('links the selected tab to its panel', () => {
    render(<Harness />);

    expect(screen.getByRole('tab', { name: 'A confirmar' })).not.toHaveAttribute('aria-controls');

    expect(screen.getByRole('tab', { name: 'Confirmadas' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Confirmadas' })).toHaveTextContent('Conteúdo confirmadas');
  });

  it('slides the panel in from the side of the chosen tab but not on the first render', async () => {
    stubMatchMedia((query) => query === MOTION_QUERY);
    const animate = vi.fn((_frames: Keyframe[], _options: KeyframeAnimationOptions) => ({
      finished: Promise.resolve(),
    }));
    Object.defineProperty(HTMLElement.prototype, 'animate', { value: animate, configurable: true });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 320, 40));
    const user = userEvent.setup();
    render(<Harness />);
    expect(animate).not.toHaveBeenCalled();

    await user.click(screen.getByRole('tab', { name: 'Histórico' }));

    await waitFor(() =>
      expect(animate).toHaveBeenCalledWith(
        swapEnter(1),
        expect.objectContaining({ duration: MOTION_MS.cascade, easing: MOTION_EASE.out }),
      ),
    );
    const entered = animate.mock.calls.findIndex(
      ([frames]) => frames[0]?.transform === swapEnter(1)[0]?.transform,
    );
    expect(animate.mock.contexts[entered]).toBe(screen.getByRole('tabpanel'));
    expect(animate).toHaveBeenCalledWith(swapExit(1), expect.anything());

    await user.click(screen.getByRole('tab', { name: 'Confirmadas' }));

    await waitFor(() => expect(animate).toHaveBeenCalledWith(swapEnter(-1), expect.anything()));
    Reflect.deleteProperty(HTMLElement.prototype, 'animate');
    vi.restoreAllMocks();
  });

  it('glides one selected background between chip tabs', async () => {
    const user = userEvent.setup();
    function Chips() {
      const [tab, setTab] = useState<'hoje' | 'semana'>('hoje');
      return (
        <Tabs
          id="periodo"
          label="Período"
          variant="chip"
          value={tab}
          onValueChange={setTab}
          items={[
            { value: 'hoje', label: 'Hoje' },
            { value: 'semana', label: 'Semana' },
          ]}
        />
      );
    }
    render(<Chips />);
    const list = screen.getByRole('tablist', { name: 'Período' });

    expect(list.querySelectorAll('[data-tab-indicator]')).toHaveLength(1);
    expect(screen.getByRole('tab', { name: 'Hoje' })).toHaveClass('bg-transparent', 'text-on-role');
    await user.click(screen.getByRole('tab', { name: 'Semana' }));
    expect(screen.getByRole('tab', { name: 'Semana' })).toHaveClass('bg-transparent');
    expect(screen.getByRole('tab', { name: 'Hoje' })).toHaveClass('bg-surface');
    expect(list.querySelectorAll('[data-tab-indicator]')).toHaveLength(1);
  });

  it('keeps a single tab stop and moves with the arrow keys', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.tab();
    expect(screen.getByRole('tab', { name: 'Confirmadas' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'A confirmar' })).toHaveAttribute('tabindex', '-1');

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Histórico' })).toHaveFocus();
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Conteúdo historico');

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Confirmadas' })).toHaveAttribute('aria-selected', 'true');
  });

  it('moves with the up and down arrows when vertical', async () => {
    const user = userEvent.setup();
    function Vertical() {
      const [tab, setTab] = useState<'um' | 'dois' | 'tres'>('um');
      return (
        <Tabs
          id="perfis"
          label="Perfis"
          variant="list"
          orientation="vertical"
          value={tab}
          onValueChange={setTab}
          items={[
            { value: 'um', label: 'Um', accessory: <span data-testid="accessory" /> },
            { value: 'dois', label: 'Dois' },
            { value: 'tres', label: 'Três' },
          ]}
        />
      );
    }
    render(<Vertical />);

    expect(screen.getByRole('tablist', { name: 'Perfis' })).toHaveAttribute('aria-orientation', 'vertical');
    expect(screen.getByRole('tab', { name: 'Um' })).toContainElement(screen.getByTestId('accessory'));
    await user.click(screen.getByRole('tab', { name: 'Um' }));

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('tab', { name: 'Dois' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Dois' })).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Dois' })).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(screen.getByRole('tab', { name: 'Três' })).toHaveFocus();
  });

  it('keeps the panel still when its swap is turned off', async () => {
    stubMatchMedia((query) => query === MOTION_QUERY);
    const animate = vi.fn(() => ({ finished: Promise.resolve() }));
    Object.defineProperty(HTMLElement.prototype, 'animate', { value: animate, configurable: true });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 320, 40));
    const user = userEvent.setup();
    function Still() {
      const [tab, setTab] = useState<'hoje' | 'semana'>('hoje');
      return (
        <>
          <Tabs
            id="quando"
            label="Quando"
            value={tab}
            onValueChange={setTab}
            items={[
              { value: 'hoje', label: 'Hoje' },
              { value: 'semana', label: 'Semana' },
            ]}
          />
          <TabPanel tabsId="quando" value={tab} swap={false}>
            Conteúdo {tab}
          </TabPanel>
        </>
      );
    }
    render(<Still />);

    await user.click(screen.getByRole('tab', { name: 'Semana' }));

    expect(screen.getByRole('tabpanel', { name: 'Semana' })).toHaveTextContent('Conteúdo semana');
    expect(animate).not.toHaveBeenCalled();
    Reflect.deleteProperty(HTMLElement.prototype, 'animate');
    vi.restoreAllMocks();
  });

  it('centers a fixed-width line indicator under the selected tab', async () => {
    const offsets: Record<string, [number, number]> = { Hoje: [0, 60], Semana: [64, 80] };
    const box = (element: HTMLElement) => offsets[element.textContent] ?? [0, 0];
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
      return box(this)[0];
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return box(this)[1];
    });
    function Line() {
      const [tab, setTab] = useState<'hoje' | 'semana'>('hoje');
      return (
        <Tabs
          id="periodo"
          label="Período"
          variant="line"
          value={tab}
          onValueChange={setTab}
          items={[
            { value: 'hoje', label: 'Hoje' },
            { value: 'semana', label: 'Semana' },
          ]}
        />
      );
    }
    const user = userEvent.setup();
    const { container } = render(<Line />);
    const indicator = () => container.querySelector('[data-tab-indicator]');

    expect(indicator()).toHaveStyle({ translate: '14px 0', width: '32px' });
    expect(indicator()).not.toHaveClass('transition-[translate]');

    await user.click(screen.getByRole('tab', { name: 'Semana' }));
    expect(indicator()).toHaveStyle({ translate: '88px 0', width: '32px' });
    expect(indicator()).toHaveClass('transition-[translate]');
    vi.restoreAllMocks();
  });
});

describe('RadioChips', () => {
  it('brings the checked chip into its own row without scrolling the page', () => {
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
    const scrollLeft = vi.spyOn(Element.prototype, 'scrollLeft', 'set');
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const checked = this.tagName === 'LABEL' && this.querySelector('input:checked') !== null;
      return DOMRect.fromRect(checked ? { x: 230, width: 60 } : { x: 0, width: 200 });
    });
    render(
      <RadioChips
        scroll
        legend="Período"
        value="365"
        onValueChange={() => undefined}
        options={[
          { value: '7', label: '7 dias' },
          { value: '365', label: '12 meses' },
        ]}
      />,
    );

    expect(screen.getByRole('radio', { name: '12 meses' })).toBeChecked();
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(scrollLeft).toHaveBeenCalledWith(90);
    vi.restoreAllMocks();
  });
});

describe('Pagination', () => {
  it.each([
    [1, 5, [1, 2, 3, 4, 5]],
    [2, 20, [1, 2, 3, 4, 5, 'gap', 20]],
    [10, 20, [1, 'gap', 9, 10, 11, 'gap', 20]],
    [19, 20, [1, 'gap', 16, 17, 18, 19, 20]],
  ])('shows a compact range around page %i of %i', (page, total, expected) => {
    expect(paginationRange(page, total)).toEqual(expected);
  });

  it('marks the current page and blocks moving past the edges without losing focus', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination page={1} totalPages={3} onPageChange={onPageChange} />);
    const previous = screen.getByRole('button', { name: 'Página anterior' });

    expect(screen.getByRole('button', { name: 'Página 1' })).toHaveAttribute('aria-current', 'page');
    expect(previous).toHaveAttribute('aria-disabled', 'true');
    await user.click(previous);
    expect(previous).toHaveFocus();
    expect(onPageChange).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Próxima página' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('treats a page past the end as the last page', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination page={5} totalPages={2} onPageChange={onPageChange} />);

    expect(screen.getByRole('button', { name: 'Página 2' })).toHaveAttribute('aria-current', 'page');
    await user.click(screen.getByRole('button', { name: 'Página anterior' }));
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it('keeps a single page visible with both arrows unavailable', () => {
    render(<Pagination page={1} totalPages={1} onPageChange={() => undefined} />);

    expect(screen.getByRole('button', { name: 'Página 1' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Página anterior' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'Próxima página' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('renders nothing without pages', () => {
    const { container } = render(<Pagination page={1} totalPages={0} onPageChange={() => undefined} />);

    expect(container).toBeEmptyDOMElement();
  });
});

describe('Popover', () => {
  it('opens a labelled panel and closes with Escape, returning focus', async () => {
    const user = userEvent.setup();
    render(
      <Popover label="Notificações, 3 não lidas" title="Notificações" icon={<span />}>
        <p>Consulta confirmada</p>
      </Popover>,
    );
    const trigger = screen.getByRole('button', { name: 'Notificações, 3 não lidas' });

    await user.click(trigger);
    const panel = screen.getByRole('dialog', { name: 'Notificações' });
    expect(panel).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('{Escape}');
    expect(panel).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});

describe('Popover links', () => {
  it('closes when a link inside it is followed', async () => {
    const user = userEvent.setup();
    render(
      <Popover label="Notificações" title="Notificações" icon={<span />}>
        <a href="#agendados">Ver agendamento</a>
      </Popover>,
    );

    await user.click(screen.getByRole('button', { name: 'Notificações' }));
    await user.click(screen.getByRole('link', { name: 'Ver agendamento' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('Toast', () => {
  function Trigger() {
    const { show } = useToast();
    return (
      <button type="button" onClick={() => show({ message: 'Consulta cancelada', tone: 'success' })}>
        Cancelar consulta
      </button>
    );
  }

  it('announces the message in a live region and hides it after a while', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar consulta' }));
    expect(screen.getByRole('status')).toHaveTextContent('Consulta cancelada');

    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS);
    });
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    vi.useRealTimers();
  });

  it('waits while the pointer is over it', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar consulta' }));
    const toast = screen.getByText('Consulta cancelada').closest('div');
    if (toast) fireEvent.pointerEnter(toast);
    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS * 2);
    });
    expect(screen.getByRole('status')).toHaveTextContent('Sucesso: Consulta cancelada');
    vi.useRealTimers();
  });

  it('keeps errors until they are closed and announces them as alerts', () => {
    vi.useFakeTimers();
    function ErrorTrigger() {
      const { show } = useToast();
      return (
        <button type="button" onClick={() => show({ message: 'Não foi possível salvar', tone: 'danger' })}>
          Salvar
        </button>
      );
    }
    render(
      <ToastProvider>
        <ErrorTrigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS * 3);
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Erro: Não foi possível salvar');
    vi.useRealTimers();
  });

  it('keeps a persistent message with its action until it is closed', () => {
    vi.useFakeTimers();
    const onUpdate = vi.fn();
    function PersistentTrigger() {
      const { show } = useToast();
      return (
        <button
          type="button"
          onClick={() =>
            show({
              message: 'Nova versão',
              persistent: true,
              action: { label: 'Atualizar', onClick: onUpdate },
            })
          }
        >
          Avisar
        </button>
      );
    }
    render(
      <ToastProvider>
        <PersistentTrigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Avisar' }));
    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS * 3);
    });
    expect(screen.getByRole('status')).toHaveTextContent('Nova versão');
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar' }));
    expect(onUpdate).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });

  it('keeps an error visible when newer messages arrive', () => {
    function Burst() {
      const { show } = useToast();
      return (
        <button
          type="button"
          onClick={() => {
            show({ message: 'Falha ao salvar', tone: 'danger' });
            for (const n of [1, 2, 3, 4]) show({ message: `Aviso ${n}` });
          }}
        >
          Disparar
        </button>
      );
    }
    render(
      <ToastProvider>
        <Burst />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Disparar' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Falha ao salvar');
    expect(screen.getByRole('status')).not.toHaveTextContent('Aviso 1');
    expect(screen.getByRole('status')).toHaveTextContent('Aviso 4');
  });

  it('can be dismissed right away', async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Cancelar consulta' }));
    await user.click(screen.getByRole('button', { name: 'Fechar aviso' }));

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('slides back toward its edge before leaving when motion is allowed', async () => {
    stubMatchMedia((query) => query === MOTION_QUERY);
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Cancelar consulta' }));
    await user.click(screen.getByRole('button', { name: 'Fechar aviso' }));

    const toast = screen.getByText('Consulta cancelada').closest('div');
    expect(toast).toHaveAttribute('inert');
    expect(toast).toHaveClass('motion-safe:animate-toast-out', 'lg:motion-safe:animate-toast-out-down');
  });

  it('returns focus and still leaves when the exit animation never ends', () => {
    vi.useFakeTimers();
    stubMatchMedia((query) => query === MOTION_QUERY);
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    const trigger = screen.getByRole('button', { name: 'Cancelar consulta' });

    fireEvent.click(trigger);
    trigger.focus();
    const close = screen.getByRole('button', { name: 'Fechar aviso' });
    close.focus();
    fireEvent.click(close);

    expect(trigger).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('Consulta cancelada');
    act(() => {
      vi.advanceTimersByTime(MOTION_MS.baseExit);
    });
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    vi.useRealTimers();
  });

  it('moves focus to the main content when the previous element is gone', async () => {
    function OneShot() {
      const { show } = useToast();
      const [sent, setSent] = useState(false);
      if (sent) return null;
      return (
        <button
          type="button"
          onClick={() => {
            show({ message: 'Consulta cancelada', tone: 'success' });
            setSent(true);
          }}
        >
          Cancelar consulta
        </button>
      );
    }
    const user = userEvent.setup();
    render(
      <>
        <main tabIndex={-1}>Conteúdo</main>
        <ToastProvider>
          <OneShot />
        </ToastProvider>
      </>,
    );

    await user.click(screen.getByRole('button', { name: 'Cancelar consulta' }));
    await user.click(screen.getByRole('button', { name: 'Fechar aviso' }));

    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('requires the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Trigger />)).toThrow(/ToastProvider/);
    vi.restoreAllMocks();
  });
});

describe('SectionCard', () => {
  it('marks an optional section in the title and keeps a two-part action together', () => {
    render(
      <SectionCard
        title="Observação"
        optional
        action={
          <>
            <span>2 consultas</span>
            <a href="/agenda">Ver tudo</a>
          </>
        }
      >
        <p>Conteúdo</p>
      </SectionCard>,
    );

    expect(screen.getByRole('region', { name: 'Observação (opcional)' })).toBeVisible();
    expect(screen.getByText('(opcional)')).toHaveClass('font-normal');
    const count = screen.getByText('2 consultas');
    expect(count.parentElement).toContainElement(screen.getByRole('link', { name: 'Ver tudo' }));
    expect(count.parentElement).toHaveClass('shrink-0');
  });
});

describe('Dropdown', () => {
  it('lists grouped options under accessible headings and moves across groups with the arrows', async () => {
    const user = userEvent.setup();
    stubMatchMedia(() => true);
    render(
      <Dropdown
        label="Ação"
        placeholder="Todas"
        value=""
        onChange={vi.fn()}
        options={[
          { value: '', label: 'Todas' },
          { value: 'a', label: 'Criar', group: 'Contas' },
          { value: 'b', label: 'Apagar', group: 'Contas' },
          { value: 'c', label: 'Abrir', group: 'Unidades' },
        ]}
      />,
    );

    await user.click(screen.getByRole('button', { name: /^Ação/ }));

    const list = await screen.findByRole('listbox', { name: 'Ação' });
    expect(within(screen.getByRole('group', { name: 'Contas' })).getAllByRole('option')).toHaveLength(2);
    expect(within(screen.getByRole('group', { name: 'Unidades' })).getAllByRole('option')).toHaveLength(1);
    expect(within(list).getByRole('option', { name: 'Todas' })).toHaveFocus();
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(within(list).getByRole('option', { name: 'Abrir' })).toHaveFocus();
  });
});
