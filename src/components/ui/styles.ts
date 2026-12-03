import { cx } from '@lib/cx';

export const softTones = {
  info: 'bg-role-soft text-role-text',
  accent: 'bg-info-soft text-info',
  success: 'bg-success-soft text-success-text',
  warning: 'bg-warning-soft text-warning-text',
  danger: 'bg-danger-soft text-danger-text',
  neutral: 'bg-surface-strong text-text-secondary',
};

export type SoftTone = keyof typeof softTones;

export const hoverRing =
  'can-hover:shadow-[0_0_0_3px_color-mix(in_oklab,var(--hover-tint,var(--role-strong))_16%,transparent),0_2px_8px_-3px_color-mix(in_oklab,var(--hover-tint,var(--role-strong))_32%,transparent)]';

const dangerHoverTint = '[--hover-tint:var(--danger-strong)]';

export const disabledState = 'unavailable:cursor-not-allowed unavailable:opacity-45 unavailable:shadow-none';

export const CARD_FOOTER_HEIGHT = 49;

export const buttonVariants = {
  primary: cx(
    'border border-transparent bg-role-strong text-on-role shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(16_42_41/0.12),0_4px_12px_-4px_var(--role-soft-strong)] can-hover:bg-role-strong-hover',
    hoverRing,
  ),
  secondary: cx(
    'border border-border-strong bg-surface text-text shadow-button can-hover:border-border-field can-hover:bg-surface-muted',
    hoverRing,
  ),
  ghost: 'border border-transparent text-role-text can-hover:bg-role-soft',
  'role-outline': cx(
    'border border-role-strong bg-transparent text-role-text can-hover:bg-role-soft',
    hoverRing,
  ),
  soft: cx('border border-transparent can-hover:bg-role-soft-strong', softTones.info),
  danger: cx(
    'border border-transparent bg-danger-strong text-on-danger shadow-button can-hover:bg-danger-strong-hover',
    hoverRing,
    dangerHoverTint,
  ),
  'danger-outline': cx(
    'border border-border-strong bg-surface text-danger-text shadow-button can-hover:border-danger can-hover:bg-danger-soft',
    hoverRing,
    dangerHoverTint,
  ),
  'danger-ghost': 'border border-transparent text-danger-text can-hover:bg-danger-soft',
  'danger-soft-outline':
    'border border-[color-mix(in_oklab,var(--danger)_35%,var(--border-strong))] bg-surface text-danger-text can-hover:bg-danger-soft',
  'success-outline':
    'border border-success bg-success-soft text-success-text can-hover:border-success-strong',
};

export type ButtonVariant = keyof typeof buttonVariants;

const buttonSizes = {
  sm: 'min-h-10 rounded-field px-3 text-[0.8125rem] font-semibold lg:min-h-8',
  md: 'min-h-11 rounded-field px-4 text-sm font-semibold lg:min-h-10',
  lg: 'min-h-[50px] rounded-tile px-6 text-[0.9375rem] font-semibold lg:min-h-12',
};

export interface ButtonStyle {
  variant?: ButtonVariant | undefined;
  size?: keyof typeof buttonSizes | undefined;
  fullWidth?: boolean | undefined;
}

export function buttonClass({ variant = 'primary', size = 'md', fullWidth = false }: ButtonStyle): string {
  return cx(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap transition-[background-color,border-color,box-shadow,scale] duration-(--duration-fast) ease-out select-none pressable:scale-97',
    disabledState,
    buttonVariants[variant],
    buttonSizes[size],
    fullWidth && 'w-full',
  );
}

export const lift =
  'transition-[translate,scale,box-shadow,border-color,background-color] duration-(--duration-base) ease-out can-hover:-translate-y-0.5 pressable:scale-97';

export const interactiveCard = cx('shadow-card can-hover:border-role-soft-strong', hoverRing);

export const pressableTile = cx(
  interactiveCard,
  'border-border bg-surface rounded-tile border transition-[border-color,box-shadow] duration-(--duration-base) ease-out',
);

export const squareButton = cx(
  'relative inline-flex size-11 shrink-0 lg:size-10 items-center justify-center rounded-field transition-colors duration-(--duration-fast)',
  disabledState,
);

export const iconButton = cx(
  squareButton,
  'text-text-secondary can-hover:bg-surface-strong can-hover:text-text aria-expanded:bg-surface-strong aria-expanded:text-text',
);

export const inlinePill = (active: boolean) =>
  cx(
    'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-semibold whitespace-nowrap transition-colors duration-(--duration-fast) max-sm:h-9 max-sm:border',
    active
      ? 'bg-role-soft text-role-text max-sm:border-role-strong max-sm:bg-surface max-sm:shadow-button'
      : 'text-text-secondary can-hover:bg-surface-muted can-hover:text-text max-sm:border-border-strong max-sm:bg-surface max-sm:shadow-button',
  );

export const fieldIcon = cx(softTones.info, 'size-7 justify-center rounded-[8px] text-base');

export const controlInput =
  'min-w-0 flex-1 bg-transparent py-2.5 text-[0.9375rem] outline-none focus-visible:outline-none disabled:cursor-not-allowed lg:text-sm';

export function controlBox(invalid: boolean): string {
  return cx(
    'flex min-h-11 items-center gap-2.5 rounded-tile border bg-surface px-3 text-text shadow-field transition-[border-color,box-shadow] duration-(--duration-fast) lg:min-h-[42px] has-[:is(input,textarea):focus-visible]:border-role-strong has-[:is(input,textarea):focus-visible]:outline-2 has-[:is(input,textarea):focus-visible]:outline-offset-2 has-[:is(input,textarea):focus-visible]:outline-focus has-[:is(input,textarea):focus-visible]:shadow-[0_0_0_3px_var(--role-soft-strong)] has-[:is(input,textarea):disabled]:cursor-not-allowed has-[:is(input,textarea):disabled]:bg-surface-muted has-[:is(input,textarea):disabled]:shadow-none has-[:is(input,textarea):disabled]:opacity-60',
    invalid
      ? 'border-danger shadow-[0_0_0_3px_var(--danger-soft)]'
      : 'border-border-strong can-hover:border-border-field',
  );
}

export function floatingPanel(
  align: 'start' | 'end',
  side: 'top' | 'bottom' = 'bottom',
  leaving = false,
): string {
  return cx(
    'absolute z-40 max-h-(--floating-room,100dvh) scroll-inset overflow-y-auto overscroll-contain rounded-card border border-border bg-surface text-text shadow-overlay',
    side === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
    leaving
      ? cx(
          'pointer-events-none',
          side === 'top' ? 'motion-safe:animate-lift-out' : 'motion-safe:animate-drop-out',
        )
      : side === 'top'
        ? 'motion-safe:animate-lift'
        : 'motion-safe:animate-drop',
    align === 'end' ? 'end-0' : 'start-0',
    side === 'top'
      ? align === 'end'
        ? 'origin-bottom-right'
        : 'origin-bottom-left'
      : align === 'end'
        ? 'origin-top-right'
        : 'origin-top-left',
  );
}

export const pill = {
  base: 'min-h-9 rounded-full border px-3.5 text-[0.8125rem] font-semibold transition-colors duration-(--duration-fast) lg:min-h-8',
  selected: 'border-role-strong bg-role-strong text-on-role',
  idle: 'border-border-strong bg-surface text-text-secondary can-hover:border-role-strong can-hover:text-role-text',
  thumb: 'rounded-full border border-role-strong bg-role-strong',
  onThumb:
    'relative z-2 border-transparent bg-transparent text-on-role forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none',
};

export const segment = {
  track: 'border-border bg-surface shadow-field rounded-full border p-[3px]',
  item: 'has-[:focus-visible]:outline-focus pressable:scale-97 relative flex min-h-11 cursor-pointer items-center justify-center rounded-full text-[0.8125rem] font-semibold whitespace-nowrap transition-[color,scale,background-color,box-shadow] duration-(--duration-fast) ease-out has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 lg:min-h-8',
  thumb: 'bg-role-strong rounded-full shadow-[0_4px_10px_-4px_var(--role-glow)]',
  selected: 'text-on-role forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none',
  idle: 'text-text-secondary can-hover:text-text',
};

export const tile = cx(
  softTones.info,
  'inline-grid size-9 shrink-0 place-items-center rounded-field [&_svg]:size-[18px]',
);

export const quote =
  'text-text-secondary border-border-strong border-s-2 ps-3 text-sm/relaxed break-words whitespace-pre-line';

export const tileLarge = cx(tile, 'size-10 rounded-[12px] [&_svg]:size-[18px]');

export const sectionPad = 'p-4 lg:p-5';

export const ghostEnd = '-me-3';

export const groupHeader = 'border-border bg-surface-muted border-b px-4 py-2.5 lg:px-5';

export const headerBar = 'flex min-h-14 items-center gap-x-3 px-4 lg:px-5';

export const footerBar = 'border-border bg-surface-muted rounded-b-card border-t';

export const pinnedFooter = 'sticky bottom-0 z-10 max-sm:*:*:rounded-none';

export const hitArea =
  'relative after:absolute after:-inset-x-1 after:top-1/2 after:h-11 after:-translate-y-1/2';

export const textLink =
  'text-role-text can-hover:decoration-2 font-medium underline decoration-1 underline-offset-2';

export const sheenSweep =
  'relative isolate overflow-hidden before:pointer-events-none before:absolute before:inset-y-0 before:start-0 before:-z-10 before:w-2/5 before:-translate-x-[150%] before:-skew-x-12 before:bg-linear-to-r before:from-transparent before:via-white/25 before:to-transparent';

export const overline = 'text-[0.6875rem] font-semibold tracking-[0.06em] text-text-muted uppercase';

export const rowGroupHeader = cx(groupHeader, overline, 'border-b-0');

export const dataTable = {
  frame: 'px-1.5 pb-2 sm:px-3 lg:px-5',
  table: 'w-full border-separate border-spacing-0 text-[0.8125rem]',
  cell: 'px-2 sm:px-2.5 lg:px-3',
  scroll: 'overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
  head: cx(overline, 'border-border border-b py-2.5 whitespace-nowrap'),
  row: 'group transition-colors duration-(--duration-fast) can-hover:bg-surface-muted [&>*]:border-border [&>*]:border-b [&:last-child>*]:border-b-0',
  body: 'text-text py-3',
  zero: 'text-text-muted',
  total:
    'text-text font-[650] [&>*]:bg-surface-muted [&>*]:py-3 [&>*:first-child]:rounded-s-field [&>*:last-child]:rounded-e-field',
};

export const brandSurface =
  'bg-role-deep bg-[radial-gradient(120%_60%_at_0%_0%,rgb(255_255_255/0.08),transparent_60%),radial-gradient(circle,rgb(255_255_255/0.06)_1px,transparent_1.4px)] bg-size-[100%_100%,18px_18px] text-white [--focus:#fff]';

export const selectableRow = (selected: boolean) =>
  cx(
    'group relative transition-colors duration-(--duration-fast)',
    selected
      ? 'bg-role-soft/60 before:bg-role-strong before:absolute before:inset-y-2.5 before:start-0 before:w-[3px] before:rounded-e-[3px]'
      : 'can-hover:bg-surface-muted',
  );
