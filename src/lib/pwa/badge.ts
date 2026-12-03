interface BadgeNavigator {
  setAppBadge?: () => Promise<void>;
  clearAppBadge?: () => Promise<void>;
}

const badgeNavigator = (): BadgeNavigator => globalThis.navigator;

export const setAppBadge = (): Promise<void> =>
  badgeNavigator()
    .setAppBadge?.()
    .catch(() => undefined) ?? Promise.resolve();

export const clearAppBadge = (): Promise<void> =>
  badgeNavigator()
    .clearAppBadge?.()
    .catch(() => undefined) ?? Promise.resolve();
