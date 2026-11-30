import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { MOTION_MS, MOTION_QUERY } from '@lib/motion';
import { stubMatchMedia } from '@/test/match-media';
import { ConfirmDialog } from './ConfirmDialog';
import { Dialog } from './Dialog';
import { Menu } from './Menu';
import { Popover } from './Popover';

function Harness({ onClose = () => undefined }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Agendar
      </button>
      <Dialog
        open={open}
        onClose={() => {
          setOpen(false);
          onClose();
        }}
        title="Exame agendado!"
        description="Seu exame foi agendado com sucesso!"
      >
        <button type="button">Ver detalhes</button>
      </Dialog>
    </>
  );
}

async function openDialog() {
  const user = userEvent.setup();
  const onClose = vi.fn();
  render(<Harness onClose={onClose} />);
  await user.click(screen.getByRole('button', { name: 'Agendar' }));
  return { user, onClose, dialog: screen.getByRole('dialog', { name: 'Exame agendado!' }) };
}

function RetiredOpenerHarness({ retire }: { retire: (opener: HTMLElement) => void }) {
  const [open, setOpen] = useState(false);
  const fallback = useRef<HTMLParagraphElement>(null);
  return (
    <>
      <p ref={fallback} tabIndex={-1}>
        Aviso
      </p>
      <span>
        <button type="button" onClick={() => setOpen(true)}>
          Agendar
        </button>
      </span>
      <Dialog open={open} onClose={() => setOpen(false)} title="Exame agendado!" fallbackFocus={fallback}>
        <button
          type="button"
          onClick={() => {
            const opener = screen.getByRole('button', { name: 'Agendar', hidden: true });
            retire(opener);
            setOpen(false);
          }}
        >
          Concluir
        </button>
      </Dialog>
    </>
  );
}

describe('Dialog', () => {
  it('opens as a labelled and described modal', async () => {
    const { dialog } = await openDialog();

    expect(dialog).toHaveAttribute('open');
    expect(dialog).toHaveAccessibleDescription('Seu exame foi agendado com sucesso!');
  });

  it('moves focus inside when it opens', async () => {
    const { dialog } = await openDialog();

    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });

  it('closes from the close button and returns focus to what opened it', async () => {
    const { user, onClose, dialog } = await openDialog();

    await user.click(screen.getByRole('button', { name: 'Fechar' }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(dialog).not.toHaveAttribute('open');
    expect(screen.getByRole('button', { name: 'Agendar' })).toHaveFocus();
  });

  it.each([
    ['became disabled', (opener: HTMLElement) => opener.toggleAttribute('disabled', true)],
    [
      'is inside a row on its way out',
      (opener: HTMLElement) => opener.parentElement?.toggleAttribute('inert', true),
    ],
  ])('moves focus to the fallback when the opener %s', async (_case, retire) => {
    const user = userEvent.setup();
    render(<RetiredOpenerHarness retire={retire} />);
    await user.click(screen.getByRole('button', { name: 'Agendar' }));

    await user.click(screen.getByRole('button', { name: 'Concluir' }));

    expect(screen.getByText('Aviso')).toHaveFocus();
  });

  it('keeps the closed dialog inert while it plays its exit', async () => {
    const { user, dialog } = await openDialog();
    expect(dialog).not.toHaveAttribute('inert');

    await user.click(screen.getByRole('button', { name: 'Fechar' }));

    expect(dialog).toHaveAttribute('inert');
  });

  it('closes when the backdrop is clicked, but not when clicking its content', async () => {
    const { user, onClose, dialog } = await openDialog();

    await user.click(screen.getByText('Seu exame foi agendado com sucesso!'));
    expect(onClose).not.toHaveBeenCalled();

    await user.click(dialog);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('does not report a close the parent asked for', () => {
    const onClose = vi.fn();
    const { rerender } = render(<Dialog open onClose={onClose} title="Cancelar consulta" />);

    rerender(<Dialog open={false} onClose={onClose} title="Cancelar consulta" />);

    expect(screen.getByRole('dialog', { hidden: true })).not.toHaveAttribute('open');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('lets Escape close a menu inside it without closing the dialog too', async () => {
    const user = userEvent.setup();
    render(
      <Dialog open onClose={() => undefined} title="Ações">
        <Menu label="Mais ações" items={[{ label: 'Editar', onSelect: () => undefined }]} />
      </Dialog>,
    );
    await user.click(screen.getByRole('button', { name: 'Mais ações' }));

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    const item = screen.getByRole('menuitem', { name: 'Editar' });
    act(() => {
      item.dispatchEvent(escape);
    });

    expect(escape.defaultPrevented).toBe(true);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('leaves Escape to a dialog opened from a popover that is still open behind it', async () => {
    const user = userEvent.setup();
    function OpenFromPopover() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Popover label="Notificações" title="Notificações" icon={<span />}>
            <button type="button" onClick={() => setOpen(true)}>
              Detalhes
            </button>
          </Popover>
          <Dialog open={open} onClose={() => setOpen(false)} title="Detalhes" />
        </>
      );
    }
    render(<OpenFromPopover />);
    await user.click(screen.getByRole('button', { name: 'Notificações' }));
    await user.click(screen.getByRole('button', { name: 'Detalhes' }));

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    const closeButton = screen.getByRole('button', { name: 'Fechar' });
    act(() => {
      closeButton.dispatchEvent(escape);
    });

    expect(escape.defaultPrevented).toBe(false);
    expect(screen.getByRole('dialog', { name: 'Notificações' })).toBeInTheDocument();
  });

  it('closes only the top-most of two nested dialogs on Escape', () => {
    const closeParent = vi.fn();
    render(
      <Dialog open onClose={closeParent} title="Consulta">
        <Dialog open onClose={() => undefined} title="Receita" />
      </Dialog>,
    );
    const parent = screen.getByRole('dialog', { name: 'Consulta', hidden: true });
    const child = screen.getByRole('dialog', { name: 'Receita', hidden: true });

    const cancel = new Event('cancel', { cancelable: true });
    act(() => {
      child.dispatchEvent(cancel);
    });

    expect(cancel.defaultPrevented).toBe(true);
    expect(parent).toHaveAttribute('open');
    expect(closeParent).not.toHaveBeenCalled();
  });

  it('reports a native close, as triggered by the Escape key', async () => {
    const { onClose, dialog } = await openDialog();

    (dialog as HTMLDialogElement).close();

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('keeps a confirmation open while its action is being sent', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Registrar falta?"
        description="Esse registro não pode ser desfeito."
        confirmLabel="Registrar falta"
        onConfirm={() => undefined}
        onClose={onClose}
        loading
      />,
    );
    const dialog = screen.getByRole('dialog', { name: 'Registrar falta?' });

    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Fechar' })).not.toBeInTheDocument();
    const cancel = new Event('cancel', { cancelable: true });
    act(() => {
      dialog.dispatchEvent(cancel);
    });
    expect(cancel.defaultPrevented).toBe(true);
    await user.pointer({ keys: '[MouseLeft]', target: dialog });

    expect(dialog).toHaveAttribute('open');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('reopens when the browser force-closes a dialog that cannot be dismissed', () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Chave da integração" dismissible={false}>
        <button type="button">Já copiei</button>
      </Dialog>,
    );
    const dialog = screen.getByRole<HTMLDialogElement>('dialog', { name: 'Chave da integração' });

    act(() => {
      dialog.close();
    });

    expect(dialog).toHaveAttribute('open');
    expect(screen.getByRole('button', { name: 'Já copiei' })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('Dialog motion', () => {
  function Detail({ open }: { open: boolean }) {
    const [item, setItem] = useState<string | null>('Hemograma');
    return (
      <>
        <button type="button" onClick={() => setItem(null)}>
          Limpar
        </button>
        <Dialog open={open && item !== null} onClose={() => setItem(null)} title="Detalhe" placement="drawer">
          {item && <p>{item}</p>}
        </Dialog>
      </>
    );
  }

  it('tells the stylesheet how it enters and leaves', () => {
    render(<Detail open />);
    expect(screen.getByRole('dialog', { name: 'Detalhe' })).toHaveAttribute('data-motion', 'drawer');
  });

  it('keeps showing its content while it leaves, then lets it go', () => {
    vi.useFakeTimers();
    stubMatchMedia((query) => query === MOTION_QUERY);
    render(<Detail open />);
    act(() => {
      screen.getByRole('button', { name: 'Limpar', hidden: true }).click();
    });
    expect(screen.getByText('Hemograma')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(MOTION_MS.slowExit);
    });
    expect(screen.queryByText('Hemograma')).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it('lets the content go at once when motion is reduced', () => {
    stubMatchMedia((query) => query === '(prefers-reduced-motion: reduce)');
    render(<Detail open />);
    act(() => {
      screen.getByRole('button', { name: 'Limpar', hidden: true }).click();
    });
    expect(screen.queryByText('Hemograma')).not.toBeInTheDocument();
  });
});
