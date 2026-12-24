import { expect } from "@playwright/test";
import sharp from "sharp";
import { test } from "../playwright.config.js";
import { admin } from "../web/src/i18n/admin.js";
import { en } from "../web/src/i18n/en.js";

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test("owner signs in, publishes a photo listing, updates it and deletes it", async ({ page, site }) => {
  const name = "Проверка каталога";
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.getByRole("heading", { name: admin.session.title })).toBeVisible();
  await page.getByLabel(admin.session.login).fill(site.login);
  await page.getByLabel(admin.session.password).fill(site.password);
  await page.getByRole("button", { name: admin.session.signIn }).click();
  await expect(page.getByRole("heading", { name: admin.kitten.title })).toBeVisible();

  await page.getByRole("link", { name: admin.kitten.add }).click();
  await page.getByLabel(admin.kitten.name, { exact: true }).fill(name);
  await page.getByLabel(admin.fields.sex).selectOption("female");
  await page.getByLabel(admin.fields.colour).selectOption("blue");
  await page.getByLabel(admin.fields.birthDate).fill("2024-02-29");
  await page.getByRole("button", { name: admin.kitten.save }).click();
  await expect(page.getByRole("heading", { name: admin.kitten.editTitle })).toBeVisible();
  const id = page.url().split("/").at(-1);
  if (!id) throw new Error("Missing created listing ID");
  const privateUrl = page.url();
  const listing = `/en/kittens/${id}`;
  expect((await page.request.get(listing)).status()).toBe(404);

  const upload = page.getByLabel(admin.photos.add, { exact: true });
  for (const [file, color] of [["first.png", "#a18475"], ["second.png", "#644637"]] as const) {
    const buffer = await sharp({ create: { width: 600, height: 400, channels: 3, background: color } })
      .png().toBuffer();
    const [response] = await Promise.all([
      page.waitForResponse((response) =>
        response.request().method() === "POST" && response.url().endsWith(`/kittens/${id}/photos`)),
      upload.setInputFiles({ name: file, mimeType: "image/png", buffer }),
    ]);
    expect(response.status()).toBe(201);
  }
  await expect(page.getByRole("button", { name: admin.photos.setCover })).toHaveCount(1);
  const [reordered] = await Promise.all([
    page.waitForResponse((response) =>
      response.request().method() === "PUT" && response.url().endsWith(`/kittens/${id}/photos/order`)),
    page.getByRole("button", { name: admin.photos.setCover }).click(),
  ]);
  expect(reordered.status()).toBe(200);
  const updated: { photos: { variants: { url: string }[] }[] } = await reordered.json();
  const cover = updated.photos[0]?.variants[0]?.url;
  if (!cover) throw new Error("Missing reordered cover");
  await expect(page.getByText(admin.photos.cover, { exact: true })).toBeVisible();
  await page.getByRole("checkbox", { name: admin.kitten.publish }).check();
  await page.getByRole("button", { name: admin.kitten.save }).click();
  await expect(page.getByRole("status").filter({ hasText: admin.kitten.saved })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("checkbox", { name: admin.kitten.publish })).toBeChecked();
  await expect(page.getByRole("img", { name: admin.gallery.photo({ name, n: 1, total: 2 }) }))
    .toHaveAttribute("src", cover);

  await page.goto(listing);
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByRole("img", { name: en.gallery.photo({ name, n: 1, total: 2 }) })).toBeVisible();
  await page.getByRole("button", { name: en.gallery.next }).click();
  await expect(page.getByRole("img", { name: en.gallery.photo({ name, n: 2, total: 2 }) })).toBeVisible();

  await page.goto("/admin");
  const row = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name }) });
  const [moved] = await Promise.all([
    page.waitForResponse((response) =>
      response.request().method() === "PATCH" && response.url().endsWith(`/kittens/${id}`)),
    row.getByLabel(admin.fields.status).selectOption("moved"),
  ]);
  expect(moved.status()).toBe(200);
  await expect(row.getByLabel(admin.fields.status)).toHaveValue("moved");
  await page.goto("/en/kittens");
  const former = page.getByRole("heading", { name: en.groups.moved });
  await expect(former).toBeVisible();
  await expect(page.getByRole("link", { name })).toBeVisible();

  await page.goto(privateUrl);
  await page.getByRole("checkbox", { name: admin.kitten.publish }).uncheck();
  await page.getByRole("button", { name: admin.kitten.save }).click();
  await expect(page.getByRole("status").filter({ hasText: admin.kitten.saved })).toBeVisible();
  expect((await page.request.get(listing)).status()).toBe(404);
  await page.getByRole("button", { name: admin.photos.remove, exact: true }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: admin.deletion.action, exact: true }).click();
  await expect(page.getByRole("button", { name: admin.photos.remove, exact: true })).toHaveCount(1);

  await page.goto("/admin");
  await row.getByRole("button", { name: admin.deletion.title }).click();
  await page.getByRole("dialog").getByRole("button", { name: admin.kitten.cancel }).click();
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: admin.deletion.title }).click();
  await page.getByRole("dialog").getByRole("button", { name: admin.deletion.action, exact: true }).click();
  await expect(row).toHaveCount(0);
  await page.getByRole("button", { name: admin.session.signOut }).click();
  await expect(page.getByRole("heading", { name: admin.session.title })).toBeVisible();
});
