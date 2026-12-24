// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AdminKitten, Photo } from "../shared/src/contracts.js";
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

const first: Photo = {
  id: "00000000-0000-4000-8000-000000000023",
  variants: [{ width: 480, height: 360, url: "/api/admin/photos/one/480" }],
};
const second: Photo = {
  id: "00000000-0000-4000-8000-000000000024",
  variants: [{ width: 480, height: 360, url: "/api/admin/photos/two/480" }],
};
const session = { authenticated: true, csrfToken: "token" };

function openEditor() {
  render(
    <MemoryRouter initialEntries={[`/admin/kittens/${draft.id}`]}>
      <Routes><Route path="/admin/*" element={<AdminApp />} /></Routes>
    </MemoryRouter>,
  );
}

function photos() {
  return within(screen.getByRole("list"));
}

async function coverImage() {
  const marker = await screen.findByText(admin.photos.cover);
  const item = marker.closest("li");
  if (!item) throw new Error("Missing cover row");
  return within(item).getByRole("img").getAttribute("src");
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("owner photo controls", () => {
  it("uploads, reorders with the keyboard, changes the cover, publishes and reloads the saved order", async () => {
    const fetch = vi.fn<(path: string, options: RequestInit) => Promise<Response>>()
      .mockResolvedValueOnce(Response.json(session))
      .mockResolvedValueOnce(Response.json({ ...draft, photos: [first] }))
      .mockResolvedValueOnce(Response.json({ ...draft, photos: [first, second] }, { status: 201 }))
      .mockResolvedValueOnce(Response.json({ ...draft, photos: [second, first] }))
      .mockResolvedValueOnce(Response.json({ ...draft, photos: [first, second] }))
      .mockResolvedValueOnce(Response.json({ ...draft, photos: [second, first] }))
      .mockResolvedValueOnce(Response.json({ ...draft, photos: [second, first], published: true }))
      .mockResolvedValueOnce(Response.json(session))
      .mockResolvedValueOnce(Response.json({ ...draft, photos: [second, first], published: true }));
    vi.stubGlobal("fetch", fetch);
    const user = userEvent.setup();
    openEditor();

    const file = new File(["photo"], "new.png", { type: "image/png" });
    await user.upload(await screen.findByLabelText(admin.photos.add, { exact: true }), file);
    expect(await photos().findAllByRole("img")).toHaveLength(2);
    const upload = fetch.mock.calls[2];
    expect(upload?.[1].method).toBe("POST");
    expect((upload?.[1].body as FormData).get("photo")).toBe(file);
    expect(new Headers(upload?.[1].headers).get("content-type")).toBeNull();
    expect(new Headers(upload?.[1].headers).get("x-csrf-token")).toBe("token");

    const moveUp = photos().getAllByRole("button", { name: admin.photos.moveUp }).at(-1);
    moveUp?.focus();
    await user.keyboard("{Enter}");
    expect(await coverImage()).toBe(second.variants[0]?.url);
    expect(document.activeElement?.tagName).toBe("LI");
    expect(JSON.parse(String(fetch.mock.calls[3]?.[1].body))).toEqual({ photoIds: [second.id, first.id] });

    const moveDown = photos().getAllByRole("button", { name: admin.photos.moveDown })[0];
    moveDown?.focus();
    await user.keyboard("{Enter}");
    expect(await coverImage()).toBe(first.variants[0]?.url);
    await user.click(photos().getByRole("button", { name: admin.photos.setCover }));
    expect(await coverImage()).toBe(second.variants[0]?.url);

    await user.click(screen.getByRole("checkbox", { name: admin.kitten.publish }));
    await user.click(screen.getByRole("button", { name: admin.kitten.save }));
    expect(await screen.findByText(admin.kitten.saved)).toBeDefined();
    expect(JSON.parse(String(fetch.mock.calls[6]?.[1].body))).toHaveProperty("published", true);

    cleanup();
    openEditor();
    const published = await screen.findByRole("checkbox", { name: admin.kitten.publish });
    expect((published as HTMLInputElement).checked).toBe(true);
    expect(await coverImage()).toBe(second.variants[0]?.url);
  });

  it("shows a useful upload and order error without changing the saved photos", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(Response.json(session))
      .mockResolvedValueOnce(Response.json({ ...draft, photos: [first, second] }))
      .mockResolvedValueOnce(Response.json({ code: "TOO_LARGE" }, { status: 413 }))
      .mockResolvedValueOnce(Response.json({ code: "ORDER_CONFLICT" }, { status: 409 })));
    const user = userEvent.setup();
    openEditor();
    await user.upload(
      await screen.findByLabelText(admin.photos.add, { exact: true }),
      new File(["large"], "large.webp", { type: "image/webp" }),
    );
    expect((await screen.findByRole("alert")).textContent).toBe(admin.errors.tooLarge);
    await user.click(photos().getByRole("button", { name: admin.photos.setCover }));
    expect((await screen.findByRole("alert")).textContent).toBe(admin.errors.orderConflict);
    expect(await coverImage()).toBe(first.variants[0]?.url);
  });

  it("removes a photo after confirmation and retains the returned cover", async () => {
    const prototype = HTMLDialogElement.prototype;
    const show = Object.getOwnPropertyDescriptor(prototype, "showModal");
    const close = Object.getOwnPropertyDescriptor(prototype, "close");
    Object.defineProperty(prototype, "showModal", { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
    Object.defineProperty(prototype, "close", { configurable: true, value(this: HTMLDialogElement) { this.open = false; } });
    try {
      const fetch = vi.fn()
        .mockResolvedValueOnce(Response.json(session))
        .mockResolvedValueOnce(Response.json({ ...draft, photos: [first, second] }))
        .mockResolvedValueOnce(Response.json({ ...draft, photos: [second] }));
      vi.stubGlobal("fetch", fetch);
      const user = userEvent.setup();
      openEditor();
      await screen.findByRole("heading", { name: admin.photos.title });
      const remove = (await photos().findAllByRole("button", { name: admin.photos.remove }))[0];
      if (!remove) throw new Error("Missing photo removal control");
      await user.click(remove);
      const confirm = screen.getByRole("dialog", { name: admin.photos.confirmRemove });
      await user.click(within(confirm).getByRole("button", { name: admin.deletion.action }));
      expect(await coverImage()).toBe(second.variants[0]?.url);
      expect(photos().getAllByRole("img")).toHaveLength(1);
      expect(fetch.mock.calls[2]?.[0]).toBe(`/api/admin/kittens/${draft.id}/photos/${first.id}`);
      expect(fetch.mock.calls[2]?.[1].method).toBe("DELETE");
    } finally {
      cleanup();
      if (show) Object.defineProperty(prototype, "showModal", show);
      else Reflect.deleteProperty(prototype, "showModal");
      if (close) Object.defineProperty(prototype, "close", close);
      else Reflect.deleteProperty(prototype, "close");
    }
  });
});
