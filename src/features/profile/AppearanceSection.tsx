import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck } from 'react-icons/lu';
import { SectionCard } from '@components/ui';
import { currentLanguage, HTML_LANG, LANGUAGE_NAMES, LANGUAGES } from '@lib/i18n';
import { cx } from '@lib/cx';
import { setThemePreference, THEME_OPTIONS, type Theme, type ThemePreference } from '@lib/theme';
import { useThemePreference } from '@hooks/useTheme';
import { useSelectLanguage } from '@hooks/useLanguagePreference';

const mockColors = {
  light: { background: 'bg-surface-strong', line: 'bg-surface' },
  dark: { background: 'bg-canvas', line: 'bg-surface-muted' },
};

function Mock({ theme, className }: { theme: Theme; className?: string }) {
  return (
    <span
      data-theme={theme}
      className={cx(
        mockColors[theme].background,
        'border-border absolute inset-0 flex flex-col gap-[5px] rounded-[9px] border p-[9px]',
        className,
      )}
    >
      <i className="bg-role block h-[7px] w-[38%] rounded" />
      {[0, 1].map((line) => (
        <b key={line} className={cx(mockColors[theme].line, 'block h-[11px] rounded')} />
      ))}
    </span>
  );
}

function Preview({ value }: { value: ThemePreference }) {
  return (
    <span aria-hidden className="relative block h-[58px] sm:h-[68px]">
      <Mock theme={value === 'dark' ? 'dark' : 'light'} />
      {value === 'system' && (
        <Mock theme="dark" className="[clip-path:polygon(65%_0,100%_0,100%_100%,35%_100%)]" />
      )}
    </span>
  );
}

interface ChoiceProps {
  name: string;
  value: string;
  label: string;
  checked: boolean;
  onChange: () => void;
  lang?: string;
  children?: ReactNode;
}

function Choice({ name, value, label, checked, onChange, lang, children }: ChoiceProps) {
  return (
    <label
      className={cx(
        'bg-surface has-[:focus-visible]:outline-focus flex cursor-pointer flex-col gap-2.5 rounded-[14px] border p-2 transition-[border-color,box-shadow] duration-(--duration-fast) has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 sm:p-2.5',
        checked
          ? 'border-role-strong shadow-[0_0_0_1px_var(--role-strong),0_6px_16px_-8px_var(--role-glow)]'
          : 'border-border-strong shadow-field can-hover:border-border-field',
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      {children}
      <span className="text-text flex min-h-[18px] items-center justify-between gap-2 text-[0.8125rem] font-semibold sm:text-[0.84375rem]">
        <span lang={lang}>{label}</span>
        {checked && (
          <span
            aria-hidden
            className="bg-role-strong text-on-role motion-safe:animate-pop grid size-[18px] place-items-center rounded-full [&_svg]:size-[11px]"
          >
            <LuCheck strokeWidth={3} />
          </span>
        )}
      </span>
    </label>
  );
}

function ThemeChoice() {
  const { t } = useTranslation();
  const preference = useThemePreference();
  return (
    <fieldset className="grid grid-cols-3 gap-2.5">
      <legend className="sr-only">{t('theme.label')}</legend>
      {THEME_OPTIONS.map((option) => (
        <Choice
          key={option.value}
          name="theme"
          value={option.value}
          label={t(option.label)}
          checked={preference === option.value}
          onChange={() => setThemePreference(option.value)}
        >
          <Preview value={option.value} />
        </Choice>
      ))}
    </fieldset>
  );
}

function LanguageChoice() {
  const { t } = useTranslation();
  const select = useSelectLanguage();
  const current = currentLanguage();
  return (
    <fieldset className="grid grid-cols-2 gap-2.5">
      <legend className="sr-only">{t('language.label')}</legend>
      {LANGUAGES.map((language) => (
        <Choice
          key={language}
          name="language"
          value={language}
          label={LANGUAGE_NAMES[language]}
          lang={HTML_LANG[language]}
          checked={current === language}
          onChange={() => select(language)}
        />
      ))}
    </fieldset>
  );
}

export function AppearanceSection() {
  const { t } = useTranslation();
  return (
    <>
      <SectionCard title={t('language.label')}>
        <LanguageChoice />
      </SectionCard>
      <SectionCard title={t('theme.appearance')}>
        <ThemeChoice />
      </SectionCard>
    </>
  );
}
