import { expect, it } from "vitest";
import { colours, sexes, statuses } from "../shared/src/catalog.js";
import type { PublicDictionaries, PublicMessages } from "../shared/src/messages.js";
import { en } from "../web/src/i18n/en.js";
import { fi } from "../web/src/i18n/fi.js";
import { ru } from "../web/src/i18n/ru.js";
import { admin } from "../web/src/i18n/admin.js";

const dictionaries = { fi, en, ru } satisfies PublicDictionaries;

it("labels every fixed catalogue value in each language", () => {
  for (const messages of Object.values(dictionaries)) {
    for (const sex of sexes) expect(messages.sex[sex]).toBeTruthy();
    for (const status of statuses) expect(messages.status[status]).toBeTruthy();
    for (const colour of colours) expect(messages.colour[colour]).toBeTruthy();
  }
});

it("formats typed templates with their data", () => {
  const values = { name: "Test", n: 1, total: 3 };
  expect(fi.gallery.photo(values)).toBe("Test, kuva 1/3");
  expect(en.gallery.photo(values)).toBe("Test, photo 1 of 3");
  expect(ru.gallery.photo(values)).toBe("Test, фото 1 из 3");
  expect(admin.deletion.confirm(values)).toBe("Удалить котёнка «Test» и все его фотографии?");
});

it("requires every navigation label at compile time", () => {
  const fixture = { ...en, nav: { home: en.nav.home } };
  // @ts-expect-error Missing navigation labels must fail type checking.
  const messages: PublicMessages = fixture;
  expect(messages.nav.home).toBe(en.nav.home);
});
