import type { PublicMessages } from "../../../shared/src/messages.js";

export const fi: PublicMessages = {
  nav: {
    home: "Etusivu",
    about: "Meistä",
    kittens: "Pennut",
    breed: "Rotu ja terveys",
    whyUs: "Miksi me?",
    contact: "Yhteystiedot",
  },
  accessibility: {
    skipToContent: "Siirry sisältöön",
    mainMenu: "Päävalikko",
    language: "Kieli",
  },
  homeTitle: "KidNess-kissala",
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
    notFound: "Sivua ei löytynyt",
  },
  descriptions: {
    home: "Tutustu KidNess-kissalaan ja Scottish Straight -pentuihin Suomessa.",
    about: "Tutustu KidNess-kissalan arkeen ja kissojen hoitoon.",
    kittens: "Katso KidNessin pennut ja niiden varaustilanne.",
    detail: ({ name }) => `${name} – kuvat ja tiedot KidNess-kissalassa.`,
    breed: "Lue Scottish Straight -rodusta, terveydestä ja hoidosta.",
    whyUs: "Lue, mitä saat pennun mukana KidNess-kissalasta.",
    contact: "KidNess-kissalan yhteystiedot.",
  },
  colour: {
    black: "Musta",
    blue: "Sininen",
    white: "Valkoinen",
  },
};
