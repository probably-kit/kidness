import type { PublicMessages } from "../../../shared/src/messages.js";
import { metadataMessages } from "../../../shared/src/metadata.js";

export const ru: PublicMessages = {
  nav: metadataMessages.ru.nav,
  accessibility: {
    skipToContent: "Перейти к содержанию",
    mainMenu: "Главное меню",
    language: "Язык",
  },
  homeTitle: metadataMessages.ru.homeTitle,
  groups: {
    available: "Свободные котята",
    reserved: "Зарезервированные котята",
    moved: "Наши выпускники",
  },
  emptyAvailability: "Сейчас свободных котят нет. Позвоните нам, чтобы узнать о будущих помётах.",
  actions: {
    call: "Позвонить нам",
    backToKittens: "Вернуться к котятам",
  },
  fields: {
    sex: "Пол",
    colour: "Окрас",
    birthDate: "Дата рождения",
    status: "Статус",
  },
  sex: {
    male: "Кот",
    female: "Кошка",
  },
  status: {
    available: "Свободен",
    reserved: "Зарезервирован",
    moved: "Переехал",
  },
  contacts: {
    phone: "Телефон",
    email: "Электронная почта",
    city: "Город",
    socials: "Социальные сети",
    phonePending: "Номер телефона появится позже.",
    emailPending: "Адрес электронной почты появится позже.",
    cityPending: "Город будет указан позже.",
    socialsPending: "Ссылки на социальные сети появятся позже.",
  },
  gallery: {
    previous: "Предыдущее фото",
    next: "Следующее фото",
    photo: ({ name, n, total }) => `${name}, фото ${n} из ${total}`,
  },
  editorial: {
    hero: "Котёнок на кошачьем дереве",
    about: "Две кошки у окна",
  },
  request: {
    loading: "Загрузка…",
    error: "Не удалось загрузить данные.",
    retry: "Попробовать снова",
    notFound: metadataMessages.ru.notFound,
  },
  descriptions: metadataMessages.ru.descriptions,
  colour: {
    black: "Чёрный",
    blue: "Голубой",
    white: "Белый",
  },
};
