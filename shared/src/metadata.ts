import { defaultLocale, locales, type Locale } from "./locale.js";
import { brandedTitle, type PublicMessages } from "./messages.js";

type MetadataMessages = Pick<PublicMessages, "nav" | "homeTitle" | "descriptions">
  & Pick<PublicMessages["request"], "notFound">;

export const metadataMessages = {
  fi: {
    nav: {
      home: "Etusivu",
      about: "Meistä",
      kittens: "Pennut",
      breed: "Rotu ja terveys",
      whyUs: "Miksi me?",
      contact: "Yhteystiedot",
    },
    homeTitle: "KidNess-kissala",
    descriptions: {
      home: "Tutustu KidNess-kissalaan ja Scottish Straight -pentuihin Suomessa.",
      about: "Tutustu KidNess-kissalan arkeen ja kissojen hoitoon.",
      kittens: "Katso KidNessin pennut ja niiden varaustilanne.",
      detail: ({ name }) => `${name} – kuvat ja tiedot KidNess-kissalassa.`,
      breed: "Lue Scottish Straight -rodusta, terveydestä ja hoidosta.",
      whyUs: "Lue, mitä saat pennun mukana KidNess-kissalasta.",
      contact: "KidNess-kissalan yhteystiedot.",
    },
    notFound: "Sivua ei löytynyt",
  },
  en: {
    nav: {
      home: "Home",
      about: "About us",
      kittens: "Kittens",
      breed: "Breed and health",
      whyUs: "Why us?",
      contact: "Contact",
    },
    homeTitle: "KidNess Cattery",
    descriptions: {
      home: "Meet KidNess Cattery and its Scottish Straight kittens in Finland.",
      about: "Read about daily life and cat care at KidNess.",
      kittens: "See the KidNess kittens and their availability.",
      detail: ({ name }) => `Photos and details of ${name} at KidNess Cattery.`,
      breed: "Learn about the Scottish Straight breed, health and care.",
      whyUs: "Find out what comes with a kitten from KidNess.",
      contact: "Contact details for KidNess Cattery.",
    },
    notFound: "Page not found",
  },
  ru: {
    nav: {
      home: "Главная",
      about: "О нас",
      kittens: "Котята",
      breed: "Порода и здоровье",
      whyUs: "Почему мы?",
      contact: "Контакты",
    },
    homeTitle: "Питомник KidNess",
    descriptions: {
      home: "Познакомьтесь с питомником KidNess и шотландскими прямоухими котятами в Финляндии.",
      about: "Узнайте о жизни кошек и уходе за ними в питомнике KidNess.",
      kittens: "Посмотрите котят KidNess и узнайте, кто из них свободен.",
      detail: ({ name }) => `${name} — фотографии и сведения о котёнке из питомника KidNess.`,
      breed: "Узнайте о шотландских прямоухих кошках, их здоровье и уходе за ними.",
      whyUs: "Узнайте, что вы получите вместе с котёнком из KidNess.",
      contact: "Контакты питомника KidNess.",
    },
    notFound: "Страница не найдена",
  },
} satisfies Record<Locale, MetadataMessages>;

export const pagePaths = {
  home: '',
  about: 'about',
  kittens: 'kittens',
  breed: 'breed',
  whyUs: 'why-us',
  contact: 'contact',
} as const;

export type Page = keyof typeof pagePaths;

export const adminTitles = {
  login: 'Вход',
  list: 'Котята',
  create: 'Новый котёнок',
  edit: 'Редактирование котёнка',
};

export interface PageMetadata {
  locale: Locale;
  title: string;
  description?: string;
  canonical?: string;
  alternates?: Record<Locale | 'x-default', string>;
  noindex?: boolean;
}

export function publicMetadata(
  locale: Locale,
  page: Page | { id: string; name: string },
  base: URL,
  { preview = false }: { preview?: boolean } = {},
): PageMetadata {
  const messages = metadataMessages[locale];
  const detail = typeof page !== 'string';
  const suffix = detail ? `kittens/${encodeURIComponent(page.id)}` : pagePaths[page];
  const path = suffix ? `/${suffix}` : '';
  const url = (language: Locale) => new URL(`${language}${path}${preview ? '/' : ''}`, base).href;
  const alternates = Object.fromEntries(
    locales.map((language) => [language, url(language)]),
  ) as Record<Locale, string>;

  return {
    locale,
    title: detail ? brandedTitle(page.name) : page === 'home' ? messages.homeTitle : brandedTitle(messages.nav[page]),
    description: detail ? messages.descriptions.detail({ name: page.name }) : messages.descriptions[page],
    canonical: url(locale),
    alternates: { ...alternates, 'x-default': url(defaultLocale) },
    noindex: preview,
  };
}

export function missingMetadata(locale: Locale): PageMetadata {
  return { locale, title: brandedTitle(metadataMessages[locale].notFound), noindex: true };
}

export function adminMetadata(screen: keyof typeof adminTitles): PageMetadata {
  return { locale: 'ru', title: brandedTitle(adminTitles[screen]), noindex: true };
}

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

export function renderMetadata(template: string, metadata: PageMetadata, base: URL): string {
  const tags = [`<title>${escapeHtml(metadata.title)}</title>`];
  if (metadata.noindex) tags.push('<meta name="robots" content="noindex">');
  if (metadata.description) tags.push(`<meta name="description" content="${escapeHtml(metadata.description)}">`);
  if (metadata.canonical) tags.push(`<link rel="canonical" href="${escapeHtml(metadata.canonical)}">`);
  if (metadata.alternates) {
    for (const [language, url] of Object.entries(metadata.alternates)) {
      tags.push(`<link rel="alternate" hreflang="${language}" href="${escapeHtml(url)}">`);
    }
  }

  return template
    .replace(/<html lang="[^"]+">/, () => `<html lang="${metadata.locale}" data-site-base="${escapeHtml(base.href)}">`)
    .replace(/<title>[^<]*<\/title>/, () => tags.join('\n    '));
}

