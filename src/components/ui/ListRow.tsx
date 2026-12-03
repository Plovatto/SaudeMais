import type { ComponentProps, ReactNode } from 'react';
import { LuChevronRight } from 'react-icons/lu';
import { Link } from 'react-router';
import { LEVEL_ROW } from '@hooks/useLevelColumns';
import { cx } from '@lib/cx';
import { EmptyState } from './EmptyState';
import { Skeleton } from './Skeleton';
import { sectionPad, selectableRow } from './styles';

export function Chevron({ className }: { className?: string }) {
  return (
    <LuChevronRight
      aria-hidden
      className={cx(
        'text-text-muted size-4 shrink-0 transition-transform duration-(--duration-fast) group-hover:translate-x-0.5',
        className,
      )}
    />
  );
}

interface RowTextProps {
  title: ReactNode;
  meta: ReactNode;
  className?: string | undefined;
  titleClassName?: string | undefined;
  metaClassName?: string | undefined;
}

const rowTitle = 'text-text text-sm font-semibold';
const rowMeta = 'text-text-secondary text-[0.8125rem]';

export function RowText({ title, meta, className, titleClassName, metaClassName }: RowTextProps) {
  return (
    <span data-row-text className={cx('flex min-w-0 flex-1 flex-col gap-0.5', className)}>
      <span className={cx(rowTitle, titleClassName)}>{title}</span>
      <span className={cx(rowMeta, metaClassName)}>{meta}</span>
    </span>
  );
}

type SettingRowProps = RowTextProps & {
  as?: 'div' | 'li';
  leading?: ReactNode;
  trailing?: ReactNode;
  className?: string;
};

export function SettingRow({ as: Tag = 'div', leading, trailing, className, ...text }: SettingRowProps) {
  return (
    <Tag className={cx('flex items-center', className)}>
      {leading}
      <RowText {...text} />
      {trailing}
    </Tag>
  );
}

interface RowContent {
  leading: ReactNode;
  title: ReactNode;
  meta: ReactNode;
  trailing?: ReactNode;
  selected?: boolean;
  fixed?: boolean;
  compact?: boolean;
}

type ListRowProps = RowContent &
  (
    | ({ to: string } & Omit<ComponentProps<typeof Link>, 'to' | 'children' | 'title'>)
    | ({ to?: undefined } & Omit<ComponentProps<'button'>, 'children' | 'title'>)
  );

const rowClass = (selected: boolean, fixed: boolean, compact: boolean) =>
  cx(
    selectableRow(selected),
    'flex w-full min-w-0 items-center gap-3.5 px-4 text-start lg:px-5',
    LEVEL_ROW,
    fixed
      ? cx(
          'overflow-hidden',
          compact
            ? 'min-h-[calc(--spacing(16)+var(--row-extra,0px))] py-2.5'
            : 'min-h-[calc(--spacing(22)+var(--row-extra,0px))] py-4',
        )
      : 'py-3.5',
  );

export function ListRow({
  leading,
  title,
  meta,
  trailing,
  selected = false,
  fixed = true,
  compact = false,
  className,
  ...props
}: ListRowProps) {
  const content = (
    <>
      {leading}
      <span className="@container/row flex min-w-0 flex-1">
        <span
          className={cx(
            'flex min-w-0 flex-1 items-center gap-x-3.5',
            trailing
              ? '@max-[24rem]/row:flex-col @max-[24rem]/row:items-start @max-[24rem]/row:gap-2.5'
              : undefined,
          )}
        >
          <RowText
            title={title}
            meta={meta}
            className={cx('w-full', trailing ? '@max-[24rem]/row:gap-1' : undefined)}
            titleClassName={fixed ? 'line-clamp-1 text-sm/[1.35] break-words' : undefined}
            metaClassName={
              fixed
                ? cx(
                    'line-clamp-2 text-[0.8125rem]/[1.4] break-words tabular-nums',
                    trailing ? '@max-[24rem]/row:line-clamp-1' : undefined,
                  )
                : undefined
            }
          />
          {trailing && <span className="flex shrink-0 items-center gap-2">{trailing}</span>}
        </span>
      </span>
      <Chevron />
    </>
  );
  if (props.to !== undefined) {
    return (
      <Link {...props} className={cx(rowClass(selected, fixed, compact), className)}>
        {content}
      </Link>
    );
  }
  const { to: _to, ...buttonProps } = props;
  return (
    <button
      type="button"
      aria-current={selected ? 'true' : undefined}
      {...buttonProps}
      className={cx(rowClass(selected, fixed, compact), className)}
    >
      {content}
    </button>
  );
}

export function ListSkeleton() {
  return (
    <div className={cx('flex flex-col gap-3', sectionPad)}>
      <Skeleton className="h-12" />
      <Skeleton className="h-12" />
    </div>
  );
}

export function ListMessage({ children }: { children: ReactNode }) {
  return <p className="text-text-muted my-auto px-4 py-6 text-center text-[0.8125rem] lg:px-5">{children}</p>;
}

export interface ListPlaceholderProps {
  pending: boolean;
  message: string;
  icon?: ReactNode;
}

export function ListPlaceholder({ pending, message, icon }: ListPlaceholderProps) {
  if (pending) return <ListSkeleton />;
  return icon ? (
    <EmptyState icon={icon} title={message} className="my-auto" />
  ) : (
    <ListMessage>{message}</ListMessage>
  );
}
