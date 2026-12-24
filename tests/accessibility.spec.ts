import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import { test } from "../playwright.config.js";

test("public and owner views pass automated WCAG AA checks and reflow at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/fi", "/en/breed", "/ru/contact", "/admin/login"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) })), path)
      .toEqual([]);
    const width = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
    }));
    expect(width.content, path).toBeLessThanOrEqual(width.viewport);
  }

  await page.goto("/en");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

test("records an Edge mobile-size landing-page performance sample", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const results = { lcpMs: 0, cls: 0 };
    Object.defineProperty(window, "acceptanceVitals", { value: results });
    new PerformanceObserver((entries) => {
      for (const entry of entries.getEntries()) results.lcpMs = entry.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((entries) => {
      for (const entry of entries.getEntries()) {
        const shift = entry as PerformanceEntry & { hadRecentInput: boolean; value: number };
        if (!shift.hadRecentInput) results.cls += shift.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("/fi");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("img", { name: "Kissanpentu kiipeilypuussa" }).evaluate((image) =>
    (image as HTMLImageElement).decode(),
  );
  await page.evaluate(() => new Promise<void>((resolve) => {
    requestAnimationFrame(() => { requestAnimationFrame(() => resolve()); });
  }));
  await page.waitForFunction(() =>
    (window as Window & { acceptanceVitals?: { lcpMs: number } }).acceptanceVitals?.lcpMs,
  );
  const sample = await page.evaluate(() => {
    const vitals = (window as Window & { acceptanceVitals?: { lcpMs: number; cls: number } }).acceptanceVitals;
    if (!vitals) throw new Error("Missing performance observer sample");
    return { lcpMs: Math.round(vitals.lcpMs), cls: Number(vitals.cls.toFixed(3)) };
  });
  console.log(`Edge mobile-size /fi sample: LCP ${sample.lcpMs} ms, CLS ${sample.cls}`);
  await testInfo.attach("local-performance-sample", {
    body: JSON.stringify(sample, null, 2),
    contentType: "application/json",
  });
});
