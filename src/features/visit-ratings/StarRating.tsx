import { useId, useState, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { LuStar } from 'react-icons/lu';
import { FieldError } from '@components/ui';
import { cx } from '@lib/cx';
import { MAX_SCORE } from './rating-api';

const SCORES = Array.from({ length: MAX_SCORE }, (_, index) => index + 1);

const STAR_STAGGER_MS = 40;

const levelKey = (score: number) => `stars.levels.${score}` as `stars.levels.${1 | 2 | 3 | 4 | 5}`;

function Star({
  filled,
  preview = false,
  delay,
  className,
}: {
  filled: boolean;
  preview?: boolean;
  delay?: number | undefined;
  className?: string;
}) {
  return (
    <LuStar
      aria-hidden
      style={delay === undefined ? undefined : { animationDelay: `${delay}ms` }}
      className={cx(
        'transition-colors duration-(--duration-fast)',
        filled && (preview ? 'fill-warning/30 text-warning' : 'fill-warning text-warning'),
        !filled && 'text-border-strong fill-transparent',
        className,
      )}
    />
  );
}

export interface StarRatingProps {
  value: number | undefined;
  onChange: (score: number) => void;
  error?: string | undefined;
  ref?: Ref<HTMLInputElement>;
}

export function StarRating({ value, onChange, error, ref }: StarRatingProps) {
  const { t } = useTranslation('ratings');
  const name = useId();
  const errorId = `${name}-error`;
  const levelId = `${name}-level`;
  const [preview, setPreview] = useState<number | null>(null);
  const shown = preview ?? value ?? 0;
  const previewing = preview !== null && preview !== value;
  return (
    <fieldset
      className="border-border bg-surface-muted rounded-card flex flex-col items-center gap-1 border px-4 pt-4 pb-3.5"
      aria-describedby={cx(levelId, error && errorId) || undefined}
    >
      <legend className="sr-only">{t('stars.legend')}</legend>
      <p aria-hidden className="text-text-muted text-xs font-semibold">
        {t('stars.legend')}
      </p>
      <div className="flex items-center gap-1" onPointerLeave={() => setPreview(null)}>
        {SCORES.map((score) => (
          <label
            key={score}
            onPointerEnter={(event) => event.pointerType === 'mouse' && setPreview(score)}
            className="has-[:focus-visible]:outline-focus grid size-12 cursor-pointer place-items-center rounded-full transition-transform duration-(--duration-fast) active:scale-90 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2"
          >
            <input
              ref={score === 1 ? ref : undefined}
              type="radio"
              name={name}
              value={score}
              checked={value === score}
              aria-invalid={error ? true : undefined}
              onChange={() => {
                setPreview(null);
                onChange(score);
              }}
              className="sr-only"
            />
            <span className="sr-only">{t('stars.label', { count: score })}</span>
            <Star
              key={value !== undefined && score <= value ? `on-${value}` : 'off'}
              filled={score <= shown}
              preview={previewing}
              delay={value !== undefined && score <= value ? (score - 1) * STAR_STAGGER_MS : undefined}
              className={cx('size-9', value !== undefined && score <= value && 'motion-safe:animate-badge')}
            />
          </label>
        ))}
      </div>
      <p
        key={shown}
        aria-hidden
        className={cx(
          'motion-safe:animate-fade min-h-5 text-sm',
          shown > 0 ? 'text-warning-text font-semibold' : 'text-text-secondary',
        )}
      >
        {shown > 0 ? t(levelKey(shown)) : t('stars.pick')}
      </p>
      <p id={levelId} aria-live="polite" className="sr-only">
        {value ? t(levelKey(value)) : t('stars.pick')}
      </p>
      <FieldError id={errorId}>{error}</FieldError>
    </fieldset>
  );
}

export function Stars({ score, className }: { score: number; className?: string }) {
  const { t } = useTranslation('ratings');
  return (
    <span
      role="img"
      aria-label={t('stars.rated', { score })}
      className={cx('inline-flex gap-0.5', className)}
    >
      {SCORES.map((star) => (
        <Star key={star} filled={star <= score} className="size-4" />
      ))}
    </span>
  );
}
