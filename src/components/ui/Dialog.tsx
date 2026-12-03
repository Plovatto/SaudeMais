import { memo, useEffect, useEffectEvent, useId, useRef, type ReactNode, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { useMediaQuery } from '@hooks/useMediaQuery';
import { usePresence } from '@hooks/usePresence';
import { SHEET_QUERY, useSheetDrag } from '@hooks/useSheetDrag';
import { closeAnimated, enterContent, stopClosing } from '@lib/close-animated';
import { cx } from '@lib/cx';
import { canTakeFocus } from '@lib/focus';
import { MOTION_MS } from '@lib/motion';
import { endViewTransition } from '@lib/view-transition';
import { softTones } from './styles';
import { CloseButton } from './CloseButton';
import { DialogTitleContext } from './dialog-title';
import { IconSlot } from './IconSlot';
import { SheetGrab } from './SheetGrab';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  tone?: 'role' | 'danger';
  bare?: boolean;
  centered?: boolean;
  placement?: 'center' | 'side' | 'sheet' | 'drawer' | 'start';
  wide?: boolean | 'split';
  closeLabel?: string;
  dismissible?: boolean;
  picker?: boolean;
  tall?: boolean;
  fallbackFocus?: RefObject<HTMLElement | null> | undefined;
  initialFocus?: RefObject<HTMLElement | null>;
  className?: string | undefined;
  children?: ReactNode;
}

const Hold = memo(
  function Hold({ children }: { children: ReactNode; hold: boolean }) {
    return children;
  },
  (_previous, next) => next.hold,
);

export function Dialog({
  open,
  onClose,
  title,
  description,
  icon,
  tone = 'role',
  bare = false,
  centered = false,
  placement = 'center',
  wide = false,
  closeLabel,
  dismissible = true,
  picker = false,
  tall = false,
  fallbackFocus,
  initialFocus,
  className,
  children,
}: DialogProps) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const pressedBackdrop = useRef(false);
  const closingFromProp = useRef(false);
  const titleId = useId();
  const descriptionId = useId();
  const sheetLike = placement === 'sheet' || placement === 'drawer';
  const draggable = useMediaQuery(SHEET_QUERY) && sheetLike;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && dialog.open && closingFromProp.current) {
      closingFromProp.current = false;
      stopClosing(dialog);
    } else if (open && !dialog.open) {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
      endViewTransition();
      enterContent(dialog);
      initialFocus?.current?.focus();
    } else if (!open && dialog.open) {
      closingFromProp.current = true;
      void closeAnimated(dialog);
    }
  }, [open, initialFocus]);

  const presence = usePresence(open, MOTION_MS.slowExit);
  const sheet = useSheetDrag({
    dialogRef: ref,
    active: open && draggable,
    present: presence.mounted && draggable,
    dismissible,
    picker,
    tall,
  });

  const onDialogClose = useEffectEvent(() => {
    if (!dismissible && !closingFromProp.current) {
      ref.current?.showModal();
      return;
    }
    const target = returnFocus.current;
    if (canTakeFocus(target)) target.focus();
    else fallbackFocus?.current?.focus();
    returnFocus.current = null;
    if (closingFromProp.current) closingFromProp.current = false;
    else onClose();
  });

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const listener = () => onDialogClose();
    dialog.addEventListener('close', listener);
    return () => dialog.removeEventListener('close', listener);
  }, []);

  return (
    <dialog
      ref={ref}
      data-motion={placement}
      inert={!open}
      aria-labelledby={titleId}
      {...sheet.dialogProps}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (dismissible) void closeAnimated(ref.current);
      }}
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (dismissible && pressedBackdrop.current && event.target === event.currentTarget)
          void closeAnimated(ref.current);
      }}
      className={cx(
        'border-border bg-surface text-text shadow-overlay scroll-inset m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-[20px] border p-0 [--scroll-inset:20px]',
        sheetLike &&
          'max-sm:rounded-t-sheet max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:pb-[env(safe-area-inset-bottom)] max-sm:[--scroll-inset:var(--radius-sheet)] sm:max-w-md',
        (placement === 'side' || placement === 'drawer') &&
          'max-w-lg lg:me-0 lg:h-dvh lg:max-h-dvh lg:w-full lg:rounded-e-none lg:border-y-0 lg:border-e-0',
        placement === 'drawer' && !wide && 'lg:max-w-[440px]',
        wide && 'sm:max-w-2xl lg:max-w-[760px]',
        wide === 'split' && 'lg:max-w-[1080px]',
        placement === 'start' &&
          'my-0 ms-0 me-auto h-dvh max-h-dvh w-[min(300px,calc(100%-3.5rem))] max-w-none rounded-none rounded-e-[22px] border-0 bg-transparent shadow-[8px_0_32px_-8px_rgb(0_0_0/0.35)]',
        className,
      )}
    >
      {draggable && <SheetGrab {...sheet.grabProps} />}
      <Hold hold={presence.leaving}>
        <DialogTitleContext value={titleId}>
          {bare ? (
            <>
              <h2 id={titleId} className="sr-only">
                {title}
              </h2>
              {children}
            </>
          ) : (
            <div
              className={cx('relative flex flex-col gap-4 p-6 pt-8', centered && 'items-center text-center')}
            >
              {dismissible && (
                <CloseButton
                  label={closeLabel ?? t('actions.close')}
                  onClick={() => void closeAnimated(ref.current)}
                  className="absolute end-2 top-2"
                />
              )}
              {icon && (
                <IconSlot
                  className={cx(
                    'size-12 justify-center rounded-full text-[22px]',
                    softTones[tone === 'danger' ? 'danger' : 'info'],
                  )}
                >
                  {icon}
                </IconSlot>
              )}
              <div data-cascade className="flex flex-col gap-1">
                <h2 id={titleId} className="text-lg font-semibold">
                  {title}
                </h2>
                {description && (
                  <div id={descriptionId} className="text-text-secondary text-sm">
                    {description}
                  </div>
                )}
              </div>
              {children}
            </div>
          )}
        </DialogTitleContext>
      </Hold>
    </dialog>
  );
}
