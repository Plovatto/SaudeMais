import type { ComponentProps, ReactNode } from 'react';
import { LuChevronRight } from 'react-icons/lu';
import { Link } from 'react-router';
import { LEVEL_ROW } from '@hooks/useLevelColumns';
import { cx } from '@lib/cx';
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
  className?: string;
  titleClassName?: string;
  metaClassName?: string;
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
}

type ListRowProps = RowContent &
  (
    | ({ to: string } & Omit<ComponentProps<typeof Link>, 'to' | 'children' | 'title'>)
    | ({ to?: undefined } & Omit<ComponentProps<'button'>, 'children' | 'title'>)
  );

const rowClass = (selected: boolean) =>
  cx(
    selectableRow(selected),
    'flex w-full min-w-0 items-center gap-3.5 px-4 py-3.5 text-start lg:px-5',
    LEVEL_ROW,
  );

export function ListRow({
  leading,
  title,
  meta,
  trailing,
  selected = false,
  className,
  ...props
}: ListRowProps) {
  const content = (
    <>
      {leading}
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3.5 gap-y-1.5">
        <RowText
          title={title}
          meta={meta}
          className="basis-44"
          titleClassName="block text-sm/[1.35] break-words"
          metaClassName="block break-words tabular-nums"
        />
        {trailing && <span className="flex flex-wrap items-center gap-2">{trailing}</span>}
      </span>
      <Chevron />
    </>
  );
  if (props.to !== undefined) {
    return (
      <Link {...props} className={cx(rowClass(selected), className)}>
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
      className={cx(rowClass(selected), className)}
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
  return <p className="text-text-muted px-4 py-6 text-center text-[0.8125rem] lg:px-5">{children}</p>;
}

export function ListPlaceholder({ pending, message }: { pending: boolean; message: string }) {
  return pending ? <ListSkeleton /> : <ListMessage>{message}</ListMessage>;
}
