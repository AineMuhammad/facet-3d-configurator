import { expect, test } from "@playwright/test";

test("store demo mirrors the price and adds a server-priced line to the cart", async ({ page }) => {
  await page.goto("/examples/shop");
  await expect(page.getByTestId("host-summary")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("host-price")).toHaveText("$890.00");

  const frame = page.frameLocator("iframe");
  await frame.getByTestId("choice-shell-finish-walnut").check({ force: true });
  await expect(page.getByTestId("host-price")).toHaveText("$950.00");
  await expect(page.getByTestId("host-summary")).toContainText("Smoked walnut");

  await page.getByLabel("Quantity").fill("2");
  await page.getByTestId("host-add-to-cart").click();
  await expect(page.getByTestId("cart-lines")).toContainText("Aurora Lounge Chair × 2");
  await expect(page.getByTestId("cart-lines")).toContainText("Shell finish: Smoked walnut");
  await expect(page.getByTestId("cart-subtotal")).toHaveText("$1,900.00");
  await page.getByRole("button", { name: "Close dialog" }).click();
  await expect(page.getByTestId("cart-count")).toHaveText("2");

  // Switching products remounts the embed.
  await page.getByRole("button", { name: "Halo Desk Lamp" }).click();
  await expect(page.getByTestId("host-price")).toHaveText("$190.00");
});
