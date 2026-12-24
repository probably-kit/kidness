import { useEffect } from 'react';
import { publicMetadata, type Page, type PageMetadata } from '../../../shared/src/metadata.js';
import type { Locale } from '../../../shared/src/locale.js';

export function browserMetadata(locale: Locale, page: Page | { id: string; name: string }): PageMetadata {
  const fallback = new URL(import.meta.env.BASE_URL, window.location.origin);
  const base = new URL(document.documentElement.dataset.siteBase ?? fallback);
  return publicMetadata(locale, page, base, { preview: import.meta.env.VITE_PAGES === 'true' });
}

export function useRouteMetadata(metadata: PageMetadata | undefined): void {
  useEffect(() => {
    if (!metadata) return;
    document.documentElement.lang = metadata.locale;
    document.title = metadata.title;
    setMeta('description', metadata.description);
    setMeta('robots', metadata.noindex ? 'noindex' : undefined);
    for (const link of document.head.querySelectorAll('link[rel="canonical"], link[rel="alternate"][hreflang]')) {
      link.remove();
    }
    if (metadata.canonical) appendLink('canonical', metadata.canonical);
    if (metadata.alternates) {
      for (const [locale, url] of Object.entries(metadata.alternates)) appendLink('alternate', url, locale);
    }
  }, [metadata]);
}

function setMeta(name: 'description' | 'robots', content?: string) {
  const existing = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (content === undefined) {
    existing?.remove();
    return;
  }
  const element = existing ?? document.createElement('meta');
  element.name = name;
  element.content = content;
  if (!existing) document.head.append(element);
}

function appendLink(rel: 'canonical' | 'alternate', href: string, hreflang?: string) {
  const link = document.createElement('link');
  link.rel = rel;
  link.href = href;
  if (hreflang) link.hreflang = hreflang;
  document.head.append(link);
}

