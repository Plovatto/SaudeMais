import {
  alternateLinks,
  manifestPath,
  ogLocale,
  pageUrl,
  publicPageOf,
  ROBOTS_BLOCKED,
  ROBOTS_INDEXABLE,
  shareImageUrl,
} from '@config/site';
import { LANGUAGES, type Language } from '@lib/i18n';

export interface PageSeo {
  title: string;
  description: string;
  imageAlt: string;
  path: string;
  index: boolean;
  language: Language;
}

function appendElement(tag: 'meta' | 'link', attributes: Record<string, string>): HTMLElement {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  document.head.append(element);
  return element;
}

function ensure(selector: string, tag: 'meta' | 'link', attributes: Record<string, string>): HTMLElement {
  return document.head.querySelector<HTMLElement>(selector) ?? appendElement(tag, attributes);
}

function setMeta(key: 'name' | 'property', name: string, content: string): void {
  ensure(`meta[${key}="${name}"]`, 'meta', { [key]: name }).setAttribute('content', content);
}

function replaceElements(selector: string, tag: 'meta' | 'link', items: Record<string, string>[]): void {
  for (const element of document.head.querySelectorAll(selector)) element.remove();
  for (const attributes of items) appendElement(tag, attributes);
}

function setAlternates(path: string, index: boolean): void {
  const found = index ? publicPageOf(path) : undefined;
  const links = found ? alternateLinks(found.page) : [];
  replaceElements(
    'link[rel="alternate"][hreflang]',
    'link',
    links.map(({ hreflang, href }) => ({ rel: 'alternate', hreflang, href })),
  );
}

export function applyPageSeo({ title, description, imageAlt, path, index, language }: PageSeo): void {
  document.title = title;
  setMeta('name', 'description', description);
  setMeta('name', 'robots', index ? ROBOTS_INDEXABLE : ROBOTS_BLOCKED);
  setMeta('property', 'og:locale', ogLocale(language));
  ensure('link[rel="manifest"]', 'link', { rel: 'manifest' }).setAttribute('href', manifestPath(language));
  replaceElements(
    'meta[property="og:locale:alternate"]',
    'meta',
    LANGUAGES.filter((other) => other !== language).map((other) => ({
      property: 'og:locale:alternate',
      content: ogLocale(other),
    })),
  );
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', description);
  setMeta('property', 'og:image', shareImageUrl(language));
  setMeta('name', 'twitter:image', shareImageUrl(language));
  setMeta('property', 'og:image:alt', imageAlt);
  setMeta('name', 'twitter:image:alt', imageAlt);
  const url = pageUrl(path);
  setMeta('property', 'og:url', url);
  setAlternates(path, index);
  if (!index) {
    document.head.querySelector('link[rel="canonical"]')?.remove();
    return;
  }
  ensure('link[rel="canonical"]', 'link', { rel: 'canonical' }).setAttribute('href', url);
}
