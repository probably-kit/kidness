import type { PublicMessages } from "../../../shared/src/messages.js";
import { metadataMessages } from "../../../shared/src/metadata.js";

export const en: PublicMessages = {
  nav: metadataMessages.en.nav,
  accessibility: {
    skipToContent: "Skip to content",
    mainMenu: "Main menu",
    language: "Language",
  },
  homeTitle: metadataMessages.en.homeTitle,
  groups: {
    available: "Available kittens",
    reserved: "Reserved kittens",
    moved: "Former kittens",
  },
  emptyAvailability: "No kittens are available right now. Call us to ask about upcoming litters.",
  actions: {
    call: "Call us",
    backToKittens: "Back to kittens",
  },
  fields: {
    sex: "Sex",
    colour: "Colour",
    birthDate: "Date of birth",
    status: "Status",
  },
  sex: {
    male: "Male",
    female: "Female",
  },
  status: {
    available: "Available",
    reserved: "Reserved",
    moved: "Moved",
  },
  contacts: {
    phone: "Phone",
    email: "Email",
    city: "City",
    socials: "Social media",
    phonePending: "Phone number to be added.",
    emailPending: "Email address to be added.",
    cityPending: "City to be added.",
    socialsPending: "Social media links to be added.",
  },
  gallery: {
    previous: "Previous photo",
    next: "Next photo",
    photo: ({ name, n, total }) => `${name}, photo ${n} of ${total}`,
  },
  editorial: {
    hero: "Kitten on a cat tree",
    about: "Two cats by a window",
  },
  request: {
    loading: "Loading…",
    error: "Could not load the information.",
    retry: "Try again",
    notFound: metadataMessages.en.notFound,
  },
  descriptions: metadataMessages.en.descriptions,
  colour: {
    black: "Black",
    blue: "Blue",
    white: "White",
  },
};
