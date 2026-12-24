// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Kitten } from "../shared/src/contracts.js";
import { KittenGroup } from "../web/src/components/KittenGroup.js";
import { PublicLayout } from "../web/src/components/PublicLayout.js";
import { en } from "../web/src/i18n/en.js";
import { AppRoutes } from "../web/src/routes.js";

const available: Kitten = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Juno",
  sex: "female",
  colour: "blue",
  birthDate: "2025-01-03",
  status: "available",
  photos: [
    {
      id: "00000000-0000-4000-8000-000000000010",
      variants: [{ url: "/api/photos/first/480", width: 480, height: 360 }],
    },
    {
      id: "00000000-0000-4000-8000-000000000011",
      variants: [{ url: "/api/photos/second/480", width: 480, height: 360 }],
    },
  ],
};

const reserved = {
  ...available,
  id: "00000000-0000-4000-8000-000000000002",
  name: "Alba",
  status: "reserved",
} satisfies Kitten;

const moved = {
  ...available,
  id: "00000000-0000-4000-8000-000000000003",
  name: "Arlo",
  status: "moved",
} satisfies Kitten;

function open(path = "/en/kittens") {
  render(<MemoryRouter initialEntries={[path]}><AppRoutes /></MemoryRouter>);
  return within(screen.getByRole("main"));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("public catalogue", () => {
  it.each([
    { kittens: [], shown: ["available"] },
    { kittens: [reserved], shown: ["available", "reserved"] },
    { kittens: [moved], shown: ["available", "moved"] },
    { kittens: [moved, reserved, available], shown: ["available", "reserved", "moved"] },
  ] as const)("shows groups for $shown", async ({ kittens, shown }) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(kittens)));
    const main = open();
    await main.findByRole("heading", { name: en.groups.available });
    const expected = shown.map((status) => en.groups[status]);
    const labels = Object.values(en.groups);
    const headings = main.getAllByRole("heading", { level: 2 }).map((node) => node.textContent);
    expect(headings.filter((label) => labels.some((group) => group === label))).toEqual(expected);
    const availableCount = kittens.filter(({ status }) => status === "available").length;
    expect(Boolean(main.queryByText(en.emptyAvailability))).toBe(availableCount === 0);
  });

  it("retries a failed request and displays the successfully loaded result", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json([available]));
    vi.stubGlobal("fetch", fetch);
    const main = open();
    expect((await main.findByRole("alert")).textContent).toBe(en.request.error);
    await userEvent.click(main.getByRole("button", { name: en.request.retry }));
    expect((await main.findByRole("link", { name: available.name })).getAttribute("href"))
      .toBe(`/en/kittens/${available.id}`);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("uses the supplied phone for the available-group call action", () => {
    render(
      <MemoryRouter initialEntries={["/en/kittens"]}>
        <PublicLayout locale="en" contacts={{ phone: "+358 12 345 678" }}>
          <KittenGroup status="available" kittens={[]} />
        </PublicLayout>
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: en.actions.call }).getAttribute("href")).toBe("tel:+35812345678");
  });

  it("loads a published detail and cycles photos using the gallery controls", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(available)));
    const main = open(`/en/kittens/${available.id}`);
    expect(await main.findByRole("heading", { name: available.name })).toBeDefined();
    await waitFor(() => expect(document.title).toBe(`${available.name} — KidNess`));
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toContain(`/en/kittens/${available.id}`);
    const [first, second] = [1, 2].map((n) => en.gallery.photo({ name: available.name, n, total: 2 }));
    expect(main.getByRole("img", { name: first }).getAttribute("src")).toContain("/first/");
    await userEvent.click(main.getByRole("button", { name: en.gallery.next }));
    expect(main.getByRole("img", { name: second }).getAttribute("src")).toContain("/second/");
    await userEvent.click(main.getByRole("button", { name: en.gallery.previous }));
    expect(main.getByRole("img", { name: first })).toBeDefined();
    expect(main.getByText(en.colour.blue)).toBeDefined();
  });

  it("renders a localized not found state for a missing or unpublished kitten", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
    const main = open(`/en/kittens/${available.id}`);
    expect(await main.findByRole("heading", { name: en.request.notFound })).toBeDefined();
    await waitFor(() => expect(document.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex"));
  });

  it("never fetches a live catalogue or detail in the static preview", async () => {
    vi.stubEnv("VITE_PAGES", "true");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const catalogue = open();
    expect(await catalogue.findByText(en.emptyAvailability)).toBeDefined();
    cleanup();
    const detail = open(`/en/kittens/${available.id}`);
    expect(await detail.findByRole("heading", { name: en.request.notFound })).toBeDefined();
    expect(fetch).not.toHaveBeenCalled();
  });
});


