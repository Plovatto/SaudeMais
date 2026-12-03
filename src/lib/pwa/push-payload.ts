import { localizedPath } from '../../config/site';
import { AREA_BASES, notificationsUrl } from '../../constants/area-paths';
import { DEFAULT_ROLE, type Role } from '../../constants/roles';
import enPwa from '../../locales/en/pwa.json';
import ptPwa from '../../locales/pt/pwa.json';
import { HTML_LANG, isLanguage, type Language } from '../i18n/language';
import { isLocalUrl } from './sw-messages';

export interface PushPayload {
  v: 1;
  id: string | null;
  type: string;
  title: string;
  body: string;
  lang: Language | null;
  role: Role;
  bookingId: string | null;
  createdAt: string | null;
}

export interface PushNotificationOptions extends NotificationOptions {
  renotify: boolean;
  timestamp: number;
}

const FALLBACK_COPY = { pt: ptPwa.push, en: enPwa.push } satisfies Record<Language, object>;

const NOTIFICATION_ICON = '/icon-192.png';
const NOTIFICATION_BADGE = '/badge-96.png';
const FALLBACK_TYPE = 'notification';

const isRole = (value: unknown): value is Role =>
  typeof value === 'string' && Object.hasOwn(AREA_BASES, value);

const textOrNull = (value: unknown) => (typeof value === 'string' && value !== '' ? value : null);

export function parsePushPayload(raw: unknown): PushPayload | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const record = raw as Record<string, unknown>;
  const title = textOrNull(record['title']);
  if (title === null || typeof record['body'] !== 'string') return null;
  return {
    v: 1,
    id: textOrNull(record['id']),
    type: textOrNull(record['type']) ?? FALLBACK_TYPE,
    title,
    body: record['body'],
    lang: isLanguage(record['lang']) ? record['lang'] : null,
    role: isRole(record['role']) ? record['role'] : DEFAULT_ROLE,
    bookingId: textOrNull(record['bookingId']),
    createdAt: textOrNull(record['createdAt']),
  };
}

export const notificationTag = ({ id, type, bookingId, createdAt }: PushPayload) =>
  id ?? `${type}:${bookingId ?? createdAt ?? ''}`;

export const notificationTarget = (role: Role, language: Language) =>
  localizedPath(notificationsUrl(role), language);

export function notificationContent(
  payload: PushPayload | null,
  fallbackLanguage: Language,
  now: number,
): { title: string; options: PushNotificationOptions } {
  const language = payload?.lang ?? fallbackLanguage;
  const copy = FALLBACK_COPY[language];
  const created = payload?.createdAt ? Date.parse(payload.createdAt) : Number.NaN;
  return {
    title: payload?.title ?? copy.fallbackTitle,
    options: {
      body: payload?.body ?? copy.fallbackBody,
      icon: NOTIFICATION_ICON,
      badge: NOTIFICATION_BADGE,
      tag: payload ? notificationTag(payload) : FALLBACK_TYPE,
      renotify: true,
      timestamp: Number.isNaN(created) ? now : created,
      lang: HTML_LANG[language],
      data: { url: notificationTarget(payload?.role ?? DEFAULT_ROLE, language), lang: language },
    },
  };
}

export function notificationClickUrl(data: unknown, fallbackLanguage: Language): string {
  if (typeof data === 'object' && data !== null && 'url' in data && typeof data.url === 'string') {
    if (isLocalUrl(data.url)) return data.url;
  }
  return notificationTarget(DEFAULT_ROLE, fallbackLanguage);
}
