import type { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LANDING_SECTION, goToSection, type LandingSection } from '../landing-sections';

interface SectionAnchorProps {
  section: LandingSection;
  className: string;
  onSelect?: (section: LandingSection) => void;
}

const plainClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

export function SectionAnchor({ section, className, onSelect = goToSection }: SectionAnchorProps) {
  const { t } = useTranslation('landing');
  return (
    <a
      href={`#${LANDING_SECTION[section]}`}
      className={className}
      onClick={(event) => {
        if (!plainClick(event)) return;
        event.preventDefault();
        onSelect(section);
      }}
    >
      {t(`nav.${section}`)}
    </a>
  );
}
