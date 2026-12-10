/**
 * Share buttons on blog posts: one button per channel, followed by the system
 * share menu on phones or "copy link" on larger screens.
 *
 * Requires a running dev/preview server (BASE_URL env or http://localhost:3000).
 */

import { test, expect } from "@playwright/test";

const POST = "/blog/ik-wil-de-werkelijkheid-voor-je-vatten";

test.beforeEach(async ({ page }) => {
  await page.goto(POST, { waitUntil: "load" });
  await page.waitForSelector("#main-content", { timeout: 15000 });
});

test("share: shows the last button that fits the screen size", async ({
  page,
}) => {
  const isPhone = page.viewportSize()!.width < 768;
  const native = page.getByRole("button", { name: "Deel", exact: true });
  const copy = page.getByRole("button", { name: "Kopieer link" });

  await expect(native).toBeVisible({ visible: isPhone });
  await expect(copy).toBeVisible({ visible: !isPhone });
});

test("share: channel links carry the post URL", async ({ page }) => {
  for (const platform of ["LinkedIn", "Facebook", "WhatsApp"]) {
    const link = page.getByRole("link", { name: `Deel op ${platform}` });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute(
      "href",
      /%2Fblog%2Fik-wil-de-werkelijkheid-voor-je-vatten$/,
    );
  }
});

test("share: copy link confirms to the reader", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 768, "desktop only");
  // Stubbed: clipboard permissions differ per browser engine.
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => {};
  });

  await page.getByRole("button", { name: "Kopieer link" }).click();

  await expect(page.getByText("Link gekopieerd")).toBeVisible();
});
