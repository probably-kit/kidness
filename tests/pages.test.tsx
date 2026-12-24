// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getHomeIntro, getSection } from "../web/src/components/Passage.js";
import { en } from "../web/src/i18n/en.js";
import { AppRoutes } from "../web/src/routes.js";

function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
  return within(screen.getByRole("main"));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("editorial pages", () => {
  it.each(["fi", "en", "ru"] as const)("shows the exact approved home excerpt in %s", (locale) => {
    const main = open(`/${locale}`);
    expect(main.getByText(getHomeIntro(locale)).textContent).toBe(getHomeIntro(locale));
    expect(main.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(main.getByRole("img").getAttribute("src")).toContain("/images/hero.webp");
  });

  it("isolates each locale’s About passage", () => {
    const main = open("/fi/about");
    const finnish = getSection("fi", "about").blocks;
    expect(main.getByRole("heading", { level: 1 }).textContent).toBe(finnish[0]?.text);
    expect(main.queryByText(getSection("en", "about").blocks[0]!.text)).toBeNull();
    expect(main.queryByText(getSection("ru", "about").blocks[0]!.text)).toBeNull();
  });

  it("preserves source numbering and section heading levels", () => {
    const main = open("/ru/breed");
    const sections = [
      getSection("ru", "breed"),
      getSection("ru", "health"),
      getSection("ru", "importantInformation"),
    ];
    expect(main.getByRole("heading", { level: 1 }).textContent).toBe(sections[0]!.blocks[0]!.text);
    expect(main.getAllByRole("heading", { level: 2 }).map((node) => node.textContent))
      .toEqual(sections.slice(1).map((section) => section.blocks[0]!.text));
    expect(main.getAllByRole("listitem").map((node) => node.textContent))
      .toEqual(sections[2]!.blocks.filter(({ kind }) => kind === "numberedItem").map(({ text }) => text));
  });

  it("shows all missing contacts as localized text without destinations", () => {
    const main = open("/en/contact");
    expect(main.getByRole("heading", { level: 1 }).textContent).toBe(en.nav.contact);
    expect(main.getByText(en.contacts.phonePending)).toBeDefined();
    expect(main.getByText(en.contacts.emailPending)).toBeDefined();
    expect(main.getByText(en.contacts.cityPending)).toBeDefined();
    expect(main.getByText(en.contacts.socialsPending)).toBeDefined();
    expect(main.queryAllByRole("link")).toHaveLength(0);
  });

  it("shows an empty availability invitation with the pending phone", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([])));
    const main = open("/en");
    expect(await main.findByText(en.emptyAvailability)).toBeDefined();
    expect(main.getByText(en.contacts.phonePending).tagName).toBe("SPAN");
  });
});
