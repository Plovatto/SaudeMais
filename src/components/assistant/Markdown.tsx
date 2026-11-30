import { Fragment, type ReactNode } from 'react';

type Block = { kind: 'paragraph'; lines: string[] } | { kind: 'list'; ordered: boolean; items: string[] };

const BULLET = /^\s*[-*•]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;
const LINK = /!?\[([^\]]*)\]\([^)]*\)/g;
const TAG = /<\/?[a-z][^>]*>/gi;
const BOLD = /\*\*(.+?)\*\*|__(.+?)__/g;

function clean(text: string): string {
  let result = text.replace(LINK, '$1');
  let previous: string;
  do {
    previous = result;
    result = result.replace(TAG, '');
  } while (result !== previous);
  return result;
}

function blocksOf(text: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of clean(text).split('\n')) {
    const line = raw.trimEnd();
    const bullet = BULLET.exec(line);
    const numbered = bullet ? null : NUMBERED.exec(line);
    const item = bullet?.[1] ?? numbered?.[1];
    const last = blocks.at(-1);
    if (item !== undefined) {
      const ordered = numbered !== null;
      if (last?.kind === 'list' && last.ordered === ordered) last.items.push(item);
      else blocks.push({ kind: 'list', ordered, items: [item] });
    } else if (line.trim() === '') {
      if (last?.kind === 'paragraph' && last.lines.length > 0) blocks.push({ kind: 'paragraph', lines: [] });
    } else if (last?.kind === 'paragraph') {
      last.lines.push(line);
    } else {
      blocks.push({ kind: 'paragraph', lines: [line] });
    }
  }
  return blocks.filter((block) => (block.kind === 'paragraph' ? block.lines.length > 0 : true));
}

function inline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const match of text.matchAll(BOLD)) {
    if (match.index > cursor) nodes.push(text.slice(cursor, match.index));
    nodes.push(
      <strong key={match.index} className="font-semibold">
        {match[1] ?? match[2]}
      </strong>,
    );
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

export function Markdown({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-2">
      {blocksOf(text).map((block, index) => {
        if (block.kind === 'paragraph')
          return (
            <p key={`p-${index}`}>
              {block.lines.map((line, row) => (
                <Fragment key={row}>
                  {row > 0 && <br />}
                  {inline(line)}
                </Fragment>
              ))}
            </p>
          );
        const items = block.items.map((item, row) => (
          <li key={row} className="ps-0.5 not-last:mb-1">
            {inline(item)}
          </li>
        ));
        return block.ordered ? (
          <ol key={`l-${index}`} className="marker:text-text-muted list-decimal ps-5">
            {items}
          </ol>
        ) : (
          <ul key={`l-${index}`} className="marker:text-text-muted list-disc ps-5">
            {items}
          </ul>
        );
      })}
    </div>
  );
}
