import { useTranslation } from 'react-i18next';
import { LuMoon, LuSun } from 'react-icons/lu';
import { cx } from '@lib/cx';
import { MOTION_EASE, MOTION_MS } from '@lib/motion';
import { setThemePreference, type Theme } from '@lib/theme';
import { withViewTransition } from '@lib/view-transition';
import { useTheme } from '@hooks/useTheme';
import { toolbarButton, type ToolbarTone } from './toolbar-button';

const layer =
  'absolute inset-0 size-full transition-[transform,opacity,filter] duration-(--duration-spring) ease-spring';

const shown = 'rotate-0 scale-100 opacity-100 blur-0';

const hidden = (turn: string) => `${turn} scale-75 opacity-0 blur-[3px]`;

let latestReveal: ViewTransition | undefined;

function applyWithReveal(next: Theme, origin: { x: number; y: number }): void {
  const radius = Math.hypot(
    Math.max(origin.x, window.innerWidth - origin.x),
    Math.max(origin.y, window.innerHeight - origin.y),
  );
  const root = document.documentElement;
  root.dataset.themeReveal = '';
  const transition = withViewTransition(() => setThemePreference(next));
  latestReveal = transition;
  if (!transition) {
    delete root.dataset.themeReveal;
    return;
  }
  const clear = () => {
    if (latestReveal === transition) delete root.dataset.themeReveal;
  };
  void transition.finished.then(clear, clear);
  const reveal = () => {
    root.animate(
      {
        clipPath: [
          `circle(0px at ${origin.x}px ${origin.y}px)`,
          `circle(${radius}px at ${origin.x}px ${origin.y}px)`,
        ],
      },
      {
        duration: MOTION_MS.intro,
        easing: MOTION_EASE.inOut,
        pseudoElement: '::view-transition-new(root)',
      },
    );
  };
  const skipped = () => undefined;
  void transition.ready.then(reveal, skipped);
}

export function ThemeToggle({ tone = 'default' }: { tone?: ToolbarTone }) {
  const dark = useTheme() === 'dark';
  const { t } = useTranslation();
  return (
    <button
      type="button"
      aria-label={t(dark ? 'theme.useLight' : 'theme.useDark')}
      className={toolbarButton(tone)}
      onClick={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        applyWithReveal(dark ? 'light' : 'dark', {
          x: box.left + box.width / 2,
          y: box.top + box.height / 2,
        });
      }}
    >
      <span aria-hidden className="relative block size-[1em]">
        <LuSun className={cx(layer, dark ? shown : hidden('rotate-90'))} />
        <LuMoon
          className={cx(layer, '-inset-[0.0556em] size-[1.1112em]', dark ? hidden('-rotate-90') : shown)}
        />
      </span>
    </button>
  );
}
