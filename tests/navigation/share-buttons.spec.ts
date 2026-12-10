/**
 * Share buttons on blog posts: one system share button on phones, one button
 * per channel on larger screens.
 *
 * Requires a running dev/preview server (BASE_URL env or http://localhost:3000).
 */

import { test, expect } from "@playwright/test";

const POST = "/blog/ik-wil-de-werkelijkheid-voor-je-vatten";

test.beforeEach(async ({ page }) => {
  await page.goto(POST, { waitUntil: "load" });
  await page.waitForSelector("#main-content", { timeout: 15000 });
});

test("share: shows the controls that fit the screen size", async ({ page }) => {
  const isPhone = page.viewportSize()!.width < 768;
  const native = page.getByRole("button", { name: "Delen", exact: true });
  const linkedin = page.getByRole("link", { name: "Deel op LinkedIn" });

  await expect(native).toBeVisible({ visible: isPhone });
  await expect(linkedin).toBeVisible({ visible: !isPhone });
});

test("share: the phone button opens the share menu with the post", async ({
  page,
}) => {
  test.skip(page.viewportSize()!.width >= 768, "phone only");
  // Stubbed: the real share menu is part of the operating system.
  await page.evaluate(() => {
    navigator.share = async (data) => {
      document.body.dataset.shared = data?.url ?? "";
    };
  });

  await page.getByRole("button", { name: "Delen", exact: true }).click();

  await expect(page.locator("body")).toHaveAttribute(
    "data-shared",
    /\/blog\/ik-wil-de-werkelijkheid-voor-je-vatten$/,
  );
});

test("share: copies the link if the share menu fails", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 768, "phone only");
  await page.evaluate(() => {
    navigator.share = async () => {
      throw new DOMException("blocked", "NotAllowedError");
    };
    navigator.clipboard.writeText = async () => {};
  });

  await page.getByRole("button", { name: "Delen", exact: true }).click();

  await expect(page.getByRole("status")).toHaveText("Link gekopieerd");
});

test("share: channel links carry the post URL", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 768, "desktop only");

  for (const platform of ["LinkedIn", "Facebook", "WhatsApp"]) {
    await expect(
      page.getByRole("link", { name: `Deel op ${platform}` }),
    ).toHaveAttribute(
      "href",
      /%2Fblog%2Fik-wil-de-werkelijkheid-voor-je-vatten$/,
    );
  }
});

test("share: hovering an icon shows its name", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 768, "desktop only");
  const link = page.getByRole("link", { name: "Deel op LinkedIn" });
  const tooltip = link.getByText("LinkedIn");

  await expect(tooltip).toHaveCSS("opacity", "0");
  await link.hover();
  await expect(tooltip).toHaveCSS("opacity", "1");
});

test("share: copy link confirms to the reader", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 768, "desktop only");
  // Stubbed: clipboard permissions differ per browser engine.
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => {};
  });

  const button = page.getByRole("button", { name: "Kopieer link" });
  await button.click();
  // Move away, so the tooltip is only up because the link was copied.
  await page.mouse.move(0, 0);

  await expect(button.getByText("Link gekopieerd")).toHaveCSS("opacity", "1");
  await expect(page.getByRole("status")).toHaveText("Link gekopieerd");
});
