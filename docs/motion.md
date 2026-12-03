# Motion

Guide to the animations in Saúde+. Patients, doctors and administrators use the app all day long, so animation exists to guide and give feedback, never to make people wait.

Everything is native: CSS (transitions, keyframes, `@starting-style`), View Transitions (React's `<ViewTransition>`) and the Web Animations API (`element.animate()`). There is no animation library, and there should not be one.

## Where everything lives

| File                        | Contents                                                                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/styles/motion.css`     | Single source: durations, curves, shifts, keyframes, `--animate-*`, the `<dialog>` animation, view transition rules and the reduced motion block |
| `src/lib/motion.ts`         | JS mirror of the scale (`MOTION_MS`, `MOTION_EASE`, `MOTION_SHIFT`) and `motionAllowed()`                                                        |
| `src/styles/tokens.test.ts` | Ensures CSS and JS match and that the scale follows the rules below                                                                              |

No component uses an ad hoc duration or curve. In classes, use `duration-(--duration-base)` and `ease-out`. In WAAPI, use `MOTION_MS.base` and `MOTION_EASE.out`.

## Tokens

### Durations

| Token                | Value             | Use                                       |
| -------------------- | ----------------- | ----------------------------------------- |
| `--duration-instant` | 100ms             | press, toggle                             |
| `--duration-quick`   | 120ms             | frequent switch (schedule day)            |
| `--duration-fast`    | 150ms             | hover, dropdown, switch, checkbox         |
| `--duration-base`    | 220ms             | state change, toast, loaded content       |
| `--duration-slow`    | 300ms             | modal, drawer, screen change              |
| `--duration-*-exit`  | 120 / 180 / 240ms | exits, about 20% faster than the entrance |
| `--duration-spring`  | 360ms             | toast and success spring                  |
| `--duration-shake`   | 300ms             | validation error                          |
| `--duration-chart`   | 900ms             | charts                                    |
| `--duration-intro`   | 600ms             | splash, login and theme reveal (rare)     |

Product interactions never exceed 300ms.

### Curves

| Token            | When                                               |
| ---------------- | -------------------------------------------------- |
| `--ease-out`     | entered or left (default)                          |
| `--ease-in-out`  | was already on screen and changed position or size |
| `--ease-hover`   | color and hover                                    |
| `--ease-spring`  | toast and success feedback only                    |
| `--ease-ambient` | slow decorative loops                              |

`ease-in` is not used in UI. `linear` only for progress bars and shimmer.

### Shifts

`--shift-sm` (4px), `--shift-md` (8px) and `--scale-enter` (0.96). Nothing starts from `scale(0)`. With reduced motion the shifts become zero.

## When to animate

| Frequency                                                              | Decision                              |
| ---------------------------------------------------------------------- | ------------------------------------- |
| More than 100 times a day, keyboard, shortcut, typing                  | Nothing                               |
| Dozens of times a day (changing the schedule day, filters, pagination) | Minimal: 120ms cross-fade, no stagger |
| Occasional (modal, drawer, toast, screen change)                       | Standard animation                    |
| Rare (first dashboard load, success)                                   | Light stagger and spring              |

Other rules:

- Animate only `transform`, `opacity` and, sparingly, `filter` and `clip-path`. Accordion height uses `grid-template-rows`.
- Paired elements share the same timing: modal and backdrop, switch track and thumb.
- Popovers and dropdowns grow from their trigger (`origin-*`). Modals stay centered.
- Hover only with `can-hover:`, which requires `(hover: hover) and (pointer: fine)`.
- For something that can fire twice in a row, prefer a transition over a keyframe: a transition resumes from the current value.

## Ready-made pieces

Use these pieces instead of writing animation in the screen.

| Piece                             | Purpose                                                                                                                                                                                                        |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RoleLayout`                      | Screen change with `<ViewTransition>`. The new page fades in after a short delay. Sidebar, top bar, dock, action bar and the assistant button stay still.                                                      |
| `Morph`                           | Element shared between two screens. Give it the same `name` on both, unique on the screen (e.g. `patientMorph('detail', id)`).                                                                                 |
| `Loaded` / `Swap`                 | Switch from skeleton to content, or between states, with a calm cross-fade. `Loaded` uses `useDelayedLoading`: the skeleton stays invisible for the first 150ms and, if it shows up, stays for at least 300ms. |
| `Dialog` / `Drawer`               | Native `<dialog>` with `@starting-style`. `closeAnimated` runs the exit with WAAPI where the browser does not animate `overlay`/`display` (Firefox, Safari).                                                   |
| `AnimatedList`                    | Enter, exit and reorder with FLIP. Stagger only on the first load (up to 6 steps of 40ms). Use `appear={false}` when the list is remounted by a frequent action.                                               |
| `AnimatedNumber`                  | Changing number: short swap with `tabular-nums`.                                                                                                                                                               |
| `ToastProvider`                   | Toast with a spring entrance, FLIP stacking and swipe to dismiss (`useSwipeDismiss`).                                                                                                                          |
| `stagger()` / `staggerChildren()` | Light cascade for first-load sections.                                                                                                                                                                         |
| `usePresence`                     | Keeps something mounted during its exit.                                                                                                                                                                       |

## Examples

Content that loads:

```tsx
<Loaded when={!query.isPending} fallback={<ListSkeleton />}>
  <List items={query.data} />
</Loaded>
```

A name that flies from one screen to another:

```tsx
<Morph name={patientMorph('detail', appointment.id)}>
  <h2>{appointment.patient.fullName}</h2>
</Morph>
```

WAAPI animation using the tokens:

```ts
if (motionAllowed()) {
  element.animate(
    [
      { opacity: 0, transform: `translateY(${MOTION_SHIFT.sm}px)` },
      { opacity: 1, transform: 'none' },
    ],
    {
      duration: MOTION_MS.base,
      easing: MOTION_EASE.out,
    },
  );
}
```

## Landing page (marketing exception)

The public landing page is seen once, not used all day, so it may run slower and more theatrical than the product. The exception is fenced in:

- The tokens live only in `src/features/landing/landing-motion.css`, all prefixed `--lp-`, and are mirrored in `src/features/landing/landing-motion.ts` (`LANDING_MS`). `motion.css` and `index.css` never contain them, and `landing-motion.test.ts` keeps CSS and JS in sync.
- Only the landing imports that stylesheet. Controls on the page (press, hover, Drawer, FAQ) keep the product tokens and the 300ms ceiling.
- Hidden states exist only under `prefers-reduced-motion: no-preference`; with reduced motion everything is already in its final state.

| Token                       | Value                           | Use                             |
| --------------------------- | ------------------------------- | ------------------------------- |
| `--lp-ease-reveal`          | `cubic-bezier(0.16, 1, 0.3, 1)` | every landing reveal            |
| `--lp-duration-reveal`      | 900ms                           | opacity and blur of a reveal    |
| `--lp-duration-reveal-move` | 1100ms                          | transform and title clip-path   |
| `--lp-duration-device`      | 1400ms                          | phone mock entrance             |
| `--lp-duration-draw`        | 1600ms                          | ECG line drawing                |
| `--lp-stagger`              | 80ms (index capped at 5)        | delay between revealed siblings |
| `--lp-stagger-item`         | 90ms                            | rows inside the mocks           |
| `--lp-shift-reveal`         | 28px                            | reveal travel                   |
| `--lp-blur-reveal`          | 8px                             | reveal blur                     |
| `--lp-scale-reveal`         | 0.985                           | reveal start scale              |
| `--lp-cycle-tabs`           | 7000ms                          | feature tabs autoplay step      |
| `--lp-cycle-demo`           | 6000ms                          | bento demo step                 |
| `--lp-spotlight`            | 420px                           | pointer spotlight radius        |
| `--lp-tilt-max`             | 6deg                            | card tilt limit                 |

Hooks: `useInView` (`src/hooks`) wraps IntersectionObserver; `useScrollReveal` marks `[data-reveal]` children `hidden` or `shown` once and skips what is already on screen; `useCycle` steps through durations only while active and visible and stops after `rounds` laps; `useCardTilt` writes `--lp-mx`, `--lp-my` and `--lp-rx`/`--lp-ry` (-1 to 1) from rAF on fine pointers; `useEntranceOnce` plays the hero entrance once per session. Without IntersectionObserver or with reduced motion nothing is hidden. Loops stop after a few cycles (WCAG 2.2.2) and `[data-paused]` pauses CSS animations. Stop an animation by cancelling it, never with `animation: none`. The page may not use `<style>` elements or `setAttribute('style', ...)`: the CSP is `style-src 'self'`.

The bento cards override `--lp-tilt-max` to 3deg on `[data-lp-bento]`, so the larger cards lean half as far as the hero phone.

## Reduced motion

With `prefers-reduced-motion: reduce`, durations become practically zero, shifts become zero and view transitions do not run. The content keeps working, just without movement. All JS animation code checks `motionAllowed()` before animating.

## Known pitfalls

- Tailwind drops `@keyframes` inside `@theme` that no `--animate-*` uses. Keyframes used only by view transitions stay outside `@theme`.
- React does not start a view transition for updates coming from `popstate`. The browser back button changes screens without animation. The app's "Voltar" links do animate.
- `<ViewTransition>` only fires on updates inside a transition (`startTransition`, router navigation). A regular state change, such as a query response, does not fire it. That is why lists and loading use FLIP and `Swap`.
- To stop a CSS animation, cancel the object (`getAnimations()` and `cancel()`). Toggling `animation: none` makes it restart from zero.
- Two `Morph` with the same `name` mounted at the same time cancel the whole transition.
