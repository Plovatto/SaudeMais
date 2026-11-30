import { i18n } from '@lib/i18n';
import type { AssistantCard, AssistantMessage } from '../assistant-types';
import { formatColumnCell, formatPeriod, formatValue, metricDelta } from './card-format';

const MARKDOWN_MARKS = /[*_]/g;

export const plainText = (text: string) => text.replace(MARKDOWN_MARKS, '');

const lines = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join('\n');

function cardText(card: AssistantCard): string {
  switch (card.type) {
    case 'buttons':
      return '';
    case 'confirm':
      return lines(card.title, ...card.fields.map(({ label, value }) => `${label}: ${value}`));
    case 'result':
      return lines(card.title, card.text);
    case 'list':
      return lines(
        card.title,
        ...card.items.map((item) =>
          ['-', item.title, item.subtitle && `(${item.subtitle})`, item.meta].filter(Boolean).join(' '),
        ),
      );
    case 'metric': {
      const delta = metricDelta(card);
      return lines(
        `${card.title}: ${formatValue(card.value, card.format)}${delta ? ` (${delta.text})` : ''}`,
        formatPeriod(card.current),
        card.previous &&
          i18n.t('assistant:cards.previous', {
            value: formatValue(card.previous.value, card.format),
            period: formatPeriod(card.previous),
          }),
      );
    }
    case 'chart':
      return lines(
        card.title,
        ...card.series.map(
          ({ label, points }) =>
            `${label}: ${points.map((point) => `${point.label} ${formatValue(point.value, card.format)}`).join('; ')}`,
        ),
      );
    case 'table':
      return lines(
        card.title,
        card.columns.map((column) => column.label).join(' | '),
        ...card.rows.map((row) =>
          card.columns.map((column) => formatColumnCell(row[column.key] ?? null, column)).join(' | '),
        ),
      );
    case 'insights':
      return lines(
        `${i18n.t('assistant:cards.insights')} (${formatPeriod(card.period)})`,
        ...card.items.map((item) => `- ${item.title}: ${item.text}`),
      );
  }
}

export const messageText = (message: Pick<AssistantMessage, 'text' | 'cards'>) =>
  [plainText(message.text).trim(), ...message.cards.map(cardText)].filter((part) => part !== '').join('\n\n');
