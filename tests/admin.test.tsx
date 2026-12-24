// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminKitten } from "../shared/src/contracts.js";
import AdminApp from "../web/src/admin/AdminList.js";
import { admin } from "../web/src/i18n/admin.js";

const draft: AdminKitten = {
  id: "00000000-0000-4000-8000-000000000022",
  name: "Мира",
  sex: "female",
  colour: "blue",
  birthDate: "2025-01-03",
  status: "available",
  published: false,
  photos: [],
};

const anonymous = { authenticated: false, csrfToken: "before" };
const authenticated = { authenticated: true, csrfToken: "after" };

function open(path = "/admin") {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/admin/*" element={<AdminApp />} /></Routes>
    </MemoryRouter>,
  );
}

const dialogPrototype = HTMLDialogElement.prototype;
const showModalDescriptor = Object.getOwnPropertyDescriptor(dialogPrototype, "showModal");
const closeDescriptor = Object.getOwnPropertyDescriptor(dialogPrototype, "close");

beforeEach(() => {
  if (!showModalDescriptor) {
    Object.defineProperty(dialogPrototype, "showModal", {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = true;
        this.querySelector("button")?.focus();
      },
    });
  }
  if (!closeDescriptor) {
    Object.defineProperty(dialogPrototype, "close", {
      configurable: true,
      value(this: HTMLDialogElement) { this.open = false; },
    });
  }
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  if (!showModalDescriptor) Reflect.deleteProperty(dialogPrototype, "showModal");
  if (!closeDescriptor) Reflect.deleteProperty(dialogPrototype, "close");
});

describe("Russian owner screens", () => {
  it("signs in, creates a draft, edits it and signs out using the rotated CSRF token", async () => {
    const fetch = vi.fn<(path: string, options: RequestInit) => Promise<Response>>()
      .mockResolvedValueOnce(Response.json(anonymous))
      .mockResolvedValueOnce(Response.json(authenticated))
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(Response.json(draft, { status: 201 }))
      .mockResolvedValueOnce(Response.json(draft))
      .mockResolvedValueOnce(Response.json({ ...draft, name: "Мила" }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(Response.json(anonymous));
    vi.stubGlobal("fetch", fetch);
    const user = userEvent.setup();
    open();

    await screen.findByRole("heading", { name: admin.session.title });
    expect(document.documentElement.lang).toBe("ru");
    expect(document.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex");
    await user.type(screen.getByLabelText(admin.session.login), "owner");
    await user.type(screen.getByLabelText(admin.session.password), "example");
    await user.click(screen.getByRole("button", { name: admin.session.signIn }));
    await user.click(await screen.findByRole("link", { name: admin.kitten.add }));

    await user.type(screen.getByLabelText(admin.kitten.name), draft.name);
    await user.selectOptions(screen.getByLabelText(admin.fields.sex), draft.sex);
    await user.selectOptions(screen.getByLabelText(admin.fields.colour, { exact: false }), draft.colour);
    await user.type(screen.getByLabelText(admin.fields.birthDate), draft.birthDate);
    await user.click(screen.getByRole("button", { name: admin.kitten.save }));
    expect(await screen.findByRole("heading", { name: admin.kitten.editTitle })).toBeDefined();
    expect((screen.getByLabelText(admin.kitten.publish) as HTMLInputElement).disabled).toBe(true);

    const name = screen.getByLabelText(admin.kitten.name);
    await user.clear(name);
    await user.type(name, "Мила");
    await user.click(screen.getByRole("button", { name: admin.kitten.save }));
    expect(await screen.findByText(admin.kitten.saved)).toBeDefined();
    await user.click(screen.getByRole("button", { name: admin.session.signOut }));
    expect(await screen.findByRole("heading", { name: admin.session.title })).toBeDefined();

    const mutations = fetch.mock.calls.filter(([, options]) => options.method);
    expect(mutations.map(([path, options]) => [path, options.method, new Headers(options.headers).get("x-csrf-token")]))
      .toEqual([
        ["/api/session", "POST", "before"],
        ["/api/admin/kittens", "POST", "after"],
        [`/api/admin/kittens/${draft.id}`, "PATCH", "after"],
        ["/api/session", "DELETE", "after"],
      ]);
    expect(JSON.parse(String(mutations[1]?.[1].body))).not.toHaveProperty("published");
  });

  it("updates status and supports canceling and confirming deletion", async () => {
    const fetch = vi.fn<(path: string, options: RequestInit) => Promise<Response>>()
      .mockResolvedValueOnce(Response.json(authenticated))
      .mockResolvedValueOnce(Response.json([draft]))
      .mockResolvedValueOnce(Response.json({ ...draft, status: "reserved" }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetch);
    const user = userEvent.setup();
    open();

    await screen.findByRole("heading", { name: draft.name });
    await user.selectOptions(screen.getByRole("combobox", { name: admin.fields.status }), "reserved");
    expect(fetch.mock.calls[2]?.[1].method).toBe("PATCH");
    const trigger = screen.getByRole("button", { name: admin.deletion.title });
    await user.click(trigger);
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: admin.kitten.cancel }));
    expect(document.activeElement).toBe(trigger);
    expect(fetch.mock.calls.filter(([, options]) => options.method === "DELETE")).toHaveLength(0);

    await user.click(trigger);
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: admin.deletion.action }));
    expect(await screen.findByText(admin.kitten.empty)).toBeDefined();
    expect(fetch.mock.calls.filter(([, options]) => options.method === "DELETE")).toHaveLength(1);
  });

  it("returns to the login screen if the owner session expires", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json(authenticated))
      .mockResolvedValueOnce(Response.json([draft]))
      .mockResolvedValueOnce(Response.json({ code: "UNAUTHENTICATED" }, { status: 401 }))
      .mockResolvedValueOnce(Response.json(anonymous));
    vi.stubGlobal("fetch", fetch);
    const user = userEvent.setup();
    open();
    await user.selectOptions(await screen.findByRole("combobox", { name: admin.fields.status }), "moved");
    expect(await screen.findByText(admin.session.expired)).toBeDefined();
    expect(screen.getByRole("heading", { name: admin.session.title })).toBeDefined();
  });
});
