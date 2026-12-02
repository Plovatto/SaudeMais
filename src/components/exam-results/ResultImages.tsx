import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog } from '@components/ui/Dialog';
import type { Version } from './ResultVersion';

export function ResultImages({ images }: { images: Version['images'] }) {
  const { t } = useTranslation('results');
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  if (images.length === 0) return null;
  const selected = images[openIndex ?? 0];
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-text text-sm font-semibold">{t('images.title')}</h3>
      <ul className="flex flex-wrap gap-3">
        {images.map((image, index) => (
          <li key={image.url}>
            <button
              type="button"
              onClick={() => setOpenIndex(index)}
              aria-label={t('images.open', { description: image.description })}
              className="rounded-field focus-visible:outline-focus block cursor-zoom-in overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <img
                src={image.url}
                alt={image.description}
                loading="lazy"
                decoding="async"
                width={128}
                height={128}
                className="size-32 object-cover"
              />
            </button>
          </li>
        ))}
      </ul>
      <p className="text-text-secondary text-xs">{t('images.note')}</p>
      <Dialog open={openIndex !== null} onClose={() => setOpenIndex(null)} title={t('images.title')} wide>
        {selected && (
          <img
            src={selected.url}
            alt={selected.description}
            className="rounded-field mx-auto max-h-[70dvh] w-auto max-w-full"
          />
        )}
      </Dialog>
    </section>
  );
}
