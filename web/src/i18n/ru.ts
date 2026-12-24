import type { PublicMessages } from "../../../shared/src/messages.js";

export const ru: PublicMessages = {
  nav: {
    home: "Главная",
    about: "О нас",
    kittens: "Котята",
    breed: "Порода и здоровье",
    whyUs: "Почему мы?",
    contact: "Контакты",
  },
  accessibility: {
    skipToContent: "Перейти к содержанию",
    mainMenu: "Главное меню",
    language: "Язык",
  },
  homeTitle: "Питомник KidNess",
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
    notFound: "Страница не найдена",
  },
  descriptions: {
    home: "Познакомьтесь с питомником KidNess и шотландскими прямоухими котятами в Финляндии.",
    about: "Узнайте о жизни кошек и уходе за ними в питомнике KidNess.",
    kittens: "Посмотрите котят KidNess и узнайте, кто из них свободен.",
    detail: ({ name }) => `${name} — фотографии и сведения о котёнке из питомника KidNess.`,
    breed: "Узнайте о шотландских прямоухих кошках, их здоровье и уходе за ними.",
    whyUs: "Узнайте, что вы получите вместе с котёнком из KidNess.",
    contact: "Контакты питомника KidNess.",
  },
  colour: {
    black: "Чёрный",
    blue: "Голубой",
    white: "Белый",
  },
};
