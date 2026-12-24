import type { PublicMessages } from "../../../shared/src/messages.js";
import { metadataMessages } from "../../../shared/src/metadata.js";

export const fi: PublicMessages = {
  nav: metadataMessages.fi.nav,
  accessibility: {
    skipToContent: "Siirry sisältöön",
    mainMenu: "Päävalikko",
    language: "Kieli",
  },
  homeTitle: metadataMessages.fi.homeTitle,
  groups: {
    available: "Vapaat pennut",
    reserved: "Varatut pennut",
    moved: "Omaan kotiin muuttaneet pennut",
  },
  emptyAvailability: "Vapaita pentuja ei juuri nyt ole. Soita ja kysy tulevista pentueista.",
  actions: {
    call: "Soita meille",
    backToKittens: "Takaisin pentuihin",
  },
  fields: {
    sex: "Sukupuoli",
    colour: "Väri",
    birthDate: "Syntymäaika",
    status: "Tila",
  },
  sex: {
    male: "Uros",
    female: "Naaras",
  },
  status: {
    available: "Vapaa",
    reserved: "Varattu",
    moved: "Muuttanut omaan kotiin",
  },
  contacts: {
    phone: "Puhelin",
    email: "Sähköposti",
    city: "Kaupunki",
    socials: "Sosiaalinen media",
    phonePending: "Puhelinnumero ilmoitetaan myöhemmin.",
    emailPending: "Sähköpostiosoite ilmoitetaan myöhemmin.",
    cityPending: "Kaupunki ilmoitetaan myöhemmin.",
    socialsPending: "Sosiaalisen median linkit ilmoitetaan myöhemmin.",
  },
  gallery: {
    previous: "Edellinen kuva",
    next: "Seuraava kuva",
    photo: ({ name, n, total }) => `${name}, kuva ${n}/${total}`,
  },
  editorial: {
    hero: "Kissanpentu kiipeilypuussa",
    about: "Kaksi kissaa ikkunan ääressä",
  },
  request: {
    loading: "Ladataan…",
    error: "Tietojen lataaminen epäonnistui.",
    retry: "Yritä uudelleen",
    notFound: metadataMessages.fi.notFound,
  },
  descriptions: metadataMessages.fi.descriptions,
  colour: {
    black: "Musta",
    blue: "Sininen",
    white: "Valkoinen",
  },
};
