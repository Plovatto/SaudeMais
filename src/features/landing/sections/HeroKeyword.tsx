import { useState, type AnimationEvent } from 'react';
import { useTranslation } from 'react-i18next';

const HERO_KEYWORDS = ['appointments', 'exams', 'prescriptions', 'reminders'] as const;

export function HeroKeyword() {
  const { t } = useTranslation('landing');
  const [index, setIndex] = useState(0);
  const keyword = HERO_KEYWORDS[index] ?? HERO_KEYWORDS[0];

  const advance = (event: AnimationEvent<HTMLSpanElement>) => {
    if (event.target === event.currentTarget) setIndex((current) => (current + 1) % HERO_KEYWORDS.length);
  };

  return (
    <span aria-hidden data-lp-keyword-line className="block">
      <span data-lp-keyword onAnimationIteration={advance}>
        {t(`hero.keywords.${keyword}`)}
      </span>
    </span>
  );
}
