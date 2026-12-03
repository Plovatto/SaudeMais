import { i18n } from '@lib/i18n';

const browsers: [RegExp, string][] = [
  [/Edg\/|EdgiOS\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Safari\//, 'Safari'],
];

const systems: [RegExp, string][] = [
  [/iPhone|iPad|iPod/, 'iOS'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/Mac OS X|Macintosh/, 'macOS'],
  [/CrOS/, 'ChromeOS'],
  [/Linux/, 'Linux'],
];

const match = (value: string, patterns: [RegExp, string][]) =>
  patterns.find(([pattern]) => pattern.test(value))?.[1];

export function describeUserAgent(userAgent: string | null): string {
  if (!userAgent) return i18n.t('profile:sessions.unknownDevice');
  const browser = match(userAgent, browsers);
  const system = match(userAgent, systems);
  if (browser && system) return i18n.t('profile:sessions.deviceOn', { browser, system });
  return browser ?? system ?? i18n.t('profile:sessions.unknownDevice');
}

const mobileSystems = new Set(['iOS', 'Android']);

export const isMobileUserAgent = (userAgent: string | null) =>
  userAgent !== null && mobileSystems.has(match(userAgent, systems) ?? '');

export function isIosSafariUserAgent(userAgent: string | null, touchPoints = 0): boolean {
  if (userAgent === null) return false;
  const system = match(userAgent, systems);
  const iosDevice = system === 'iOS' || (system === 'macOS' && touchPoints > 1);
  return iosDevice && match(userAgent, browsers) === 'Safari';
}
