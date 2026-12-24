import type { Colour, Sex, Status } from "./catalog.js";
import type { Locale } from "./locale.js";

export const brand = "KidNess";
export const languageNames = { fi: "Suomi", en: "English", ru: "Русский" } as const satisfies Record<Locale, string>;

export function brandedTitle(heading: string): string {
  return `${heading} — ${brand}`;
}

export interface PublicMessages {
  nav: {
    home: string;
    about: string;
    kittens: string;
    breed: string;
    whyUs: string;
    contact: string;
  };
  accessibility: {
    skipToContent: string;
    mainMenu: string;
    language: string;
  };
  homeTitle: string;
  groups: Record<Status, string>;
  emptyAvailability: string;
  actions: {
    call: string;
    backToKittens: string;
  };
  fields: {
    sex: string;
    colour: string;
    birthDate: string;
    status: string;
  };
  sex: Record<Sex, string>;
  status: Record<Status, string>;
  contacts: {
    phone: string;
    email: string;
    city: string;
    socials: string;
    phonePending: string;
    emailPending: string;
    cityPending: string;
    socialsPending: string;
  };
  gallery: {
    previous: string;
    next: string;
    photo: (values: { name: string; n: number; total: number }) => string;
  };
  editorial: {
    hero: string;
    about: string;
  };
  request: {
    loading: string;
    error: string;
    retry: string;
    notFound: string;
  };
  descriptions: {
    home: string;
    about: string;
    kittens: string;
    detail: (values: { name: string }) => string;
    breed: string;
    whyUs: string;
    contact: string;
  };
  colour: Record<Colour, string>;
}

export type PublicDictionaries = Record<Locale, PublicMessages>;
