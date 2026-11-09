import { expect, type Page } from "@playwright/test";

export async function waitForViewer(page: Page) {
  await expect(page.getByTestId("viewer")).toHaveAttribute("data-loaded", "true", { timeout: 30_000 });
}

export async function signIn(page: Page, email = "admin@example.com", password = "configurator-demo") {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}
