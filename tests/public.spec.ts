import { expect } from "@playwright/test";
import { test } from "../playwright.config.js";
import { en } from "../web/src/i18n/en.js";
import { fi } from "../web/src/i18n/fi.js";
import { ru } from "../web/src/i18n/ru.js";
import finnish from "../web/src/content/fi.json" with { type: "json" };
import english from "../web/src/content/en.json" with { type: "json" };
import russian from "../web/src/content/ru.json" with { type: "json" };

const dictionaries = { fi, en, ru };
const passages = { fi: finnish, en: english, ru: russian };

for (const locale of ["fi", "en", "ru"] as const) {
  test(`serves the ${locale} site and same-language content`, async ({ page }) => {
    const messages = dictionaries[locale];
    const response = await page.goto(`/${locale}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: messages.homeTitle })).toBeVisible();
    await expect(page.getByText(passages[locale].homeIntro, { exact: true })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page).toHaveTitle(messages.homeTitle);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(4);

    const nav = page.getByRole("navigation", { name: messages.accessibility.mainMenu });
    await nav.getByRole("link", { name: messages.nav.kittens }).click();
    await expect(page.getByRole("heading", { name: messages.nav.kittens, exact: true })).toBeVisible();
    await expect(page.getByText(messages.emptyAvailability)).toBeVisible();

    await nav.getByRole("link", { name: messages.nav.contact }).click();
    await expect(page.getByRole("heading", { name: messages.nav.contact, exact: true })).toBeVisible();
    await expect(page.getByText(messages.contacts.phonePending)).toBeVisible();
    await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);

    const missing = await page.goto(`/${locale}/missing-page`);
    expect(missing?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: messages.request.notFound })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  });
}

test("keeps the deep link when switching language and remembers it at the root", async ({ page }) => {
  await page.goto("/fi/breed");
  await page.getByRole("combobox", { name: fi.accessibility.language }).selectOption("en");
  await expect(page).toHaveURL(/\/en\/breed$/);
  await page.getByRole("combobox", { name: en.accessibility.language }).selectOption("ru");
  await expect(page).toHaveURL(/\/ru\/breed$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/ru\/?$/);
});
