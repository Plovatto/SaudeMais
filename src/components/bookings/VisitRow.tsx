import type { ReactNode } from 'react';
import { ListRow } from '@components/ui';
import { DateTile } from './DateTile';

export type VisitRowTarget =
  { to: string; onSelect?: undefined } | { to?: undefined; onSelect: () => void; opensDialog?: boolean };

export type VisitRowProps = {
  startsAt: string;
  muted: boolean;
  title: ReactNode;
  meta: ReactNode;
  trailing: ReactNode;
  selected?: boolean;
} & VisitRowTarget;

export function VisitRow(props: VisitRowProps) {
  const { startsAt, muted, title, meta, trailing, selected = false } = props;
  const content = {
    selected,
    leading: <DateTile startsAt={startsAt} muted={muted} />,
    title,
    meta,
    trailing,
  };
  return props.to !== undefined ? (
    <ListRow to={props.to} {...content} />
  ) : (
    <ListRow onClick={props.onSelect} aria-haspopup={props.opensDialog ? 'dialog' : undefined} {...content} />
  );
}
