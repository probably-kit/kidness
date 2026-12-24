// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { en } from "../web/src/i18n/en.js";
import { CallLink } from "../web/src/components/CallLink.js";
import { languageStorageKey, PublicLayout } from "../web/src/components/PublicLayout.js";
import { AppRoutes } from "../web/src/routes.js";

function CurrentPath() {
  const { pathname, search, hash } = useLocation();
  return <output>{pathname + search + hash}</output>;
}

function open(path: string, basename = "/") {
  return render(
    <MemoryRouter basename={basename} initialEntries={[path]}>
      <AppRoutes />
      <CurrentPath />
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("public navigation", () => {
  it.each([
    ["fi", "Meistä"],
    ["en", "About us"],
    ["ru", "О нас"],
  ])("opens a deep link in %s even with a conflicting saved language", (locale, title) => {
    localStorage.setItem(languageStorageKey, locale === "ru" ? "en" : "ru");
    open(`/${locale}/about`);
    expect(screen.getByRole("link", { name: title }).getAttribute("aria-current")).toBe("page");
    expect(document.documentElement.lang).toBe(locale);
    expect(localStorage.getItem(languageStorageKey)).toBe(locale);
  });

  it("synchronizes metadata as the locale and page change", async () => {
    document.documentElement.dataset.siteBase = "https://kidness.test/";
    try {
      open("/en/about");
      expect(document.title).toBe("About us — KidNess");
      expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href"))
        .toBe("https://kidness.test/en/about");
      await userEvent.selectOptions(screen.getByRole("combobox", { name: "Language" }), "fi");
      expect(document.title).toBe("Meistä — KidNess");
      expect(document.querySelector('link[rel="alternate"][hreflang="x-default"]')?.getAttribute("href"))
        .toBe("https://kidness.test/fi/about");
      await userEvent.click(screen.getByRole("link", { name: "Yhteystiedot" }));
      expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href"))
        .toBe("https://kidness.test/fi/contact");
      expect(document.querySelector('meta[name="description"]')?.getAttribute("content"))
        .toBe("KidNess-kissalan yhteystiedot.");
    } finally {
      delete document.documentElement.dataset.siteBase;
    }
  });

  it("uses a saved preference when opening the root", async () => {
    localStorage.setItem(languageStorageKey, "ru");
    open("/");
    expect(await screen.findByRole("heading", { name: "Питомник KidNess" })).toBeDefined();
  });

  it("falls back to Finnish when storage cannot be read or written", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Denied"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Denied"); });
    open("/");
    expect(await screen.findByRole("heading", { name: "KidNess-kissala" })).toBeDefined();
  });

  it("preserves the kitten path, query and fragment when switching language under a base path", async () => {
    open("/kidness/en/kittens/known-id?source=home#photos", "/kidness/");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Language" }), "ru");
    expect(screen.getByRole("status").textContent).toBe("/ru/kittens/known-id?source=home#photos");
    expect(screen.getByRole("heading", { name: "Страница не найдена" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Котята" }).getAttribute("href")).toBe("/kidness/ru/kittens");
  });

  it("focuses the main landmark from the keyboard skip link and after navigation", async () => {
    open("/en");
    const user = userEvent.setup();
    const main = screen.getByRole("main");
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Skip to content" }));
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(main);
    const about = within(screen.getByRole("navigation")).getByRole("link", { name: "About us" });
    await user.click(about);
    expect(document.activeElement).toBe(main);
    expect(about.getAttribute("aria-current")).toBe("page");
  });

  it("uses a dialable phone destination and preserves its display formatting", () => {
    const phone = "+358 (12) 345-678";
    render(
      <MemoryRouter initialEntries={["/en"]}>
        <PublicLayout locale="en" contacts={{ phone }}>
          <CallLink phone={phone} showNumber />
        </PublicLayout>
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: phone }).getAttribute("href")).toBe("tel:+35812345678");
    expect(screen.getByRole("link", { name: "Contact" }).getAttribute("href")).toBe("/en/contact");
  });

  it("keeps contact navigation visible and shows a non-interactive pending phone", () => {
    render(
      <MemoryRouter initialEntries={["/en"]}>
        <PublicLayout locale="en" contacts={{}}>
          <CallLink />
        </PublicLayout>
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: "Contact" }).getAttribute("href")).toBe("/en/contact");
    expect(screen.queryByRole("link", { name: "Call us" })).toBeNull();
    expect(screen.getByText(en.contacts.phonePending).tagName).toBe("SPAN");
  });
});

