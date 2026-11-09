import { expect, test } from "@playwright/test";
import { waitForViewer } from "./helpers";

test.describe("standalone configurator", () => {
  test("home page lists the demo products", async ({ page }) => {
    await page.goto("/");
    for (const slug of ["aurora-chair", "stride-sneaker", "halo-lamp"]) {
      await expect(page.getByTestId(`product-card-${slug}`)).toBeVisible();
    }
    await expect(page.getByText("Aurora Dining Chair")).toHaveCount(0); // draft
  });

  test("options update the live price and the shareable URL", async ({ page }) => {
    await page.goto("/p/aurora-chair");
    await waitForViewer(page);
    const total = page.getByTestId("price-total");
    await expect(total).toHaveText("$890.00");

    await page.getByTestId("choice-fabric-velvet").check({ force: true });
    await expect(total).toHaveText("$1,010.00");
    await page.getByTestId("choice-base-swivel").check({ force: true });
    await expect(total).toHaveText("$1,100.00");
    await page.getByTestId("toggle-pillow").click();
    await expect(page.getByTestId("toggle-pillow")).toHaveAttribute("aria-checked", "true");
    await expect(total).toHaveText("$1,135.00");
    await page.getByTestId("custom-color-fabric-color").fill("#123456");
    await expect(page.getByTestId("selected-fabric-color")).toHaveText("Custom #123456");
    await expect(total).toHaveText("$1,160.00");

    await expect(page).toHaveURL(/c=fabric\.velvet_fabric-color\.\*123456_shell-finish\.oak_base\.swivel_pillow\.1/);

    await page.reload();
    await waitForViewer(page);
    await expect(total).toHaveText("$1,160.00");
    await expect(page.getByTestId("selected-base")).toHaveText("Swivel pedestal");
  });

  test("share link opens the same configuration", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/p/halo-lamp?c=finish.chrome_shade.cylinder_dimmer.1");
    await waitForViewer(page);
    await expect(page.getByTestId("price-total")).toHaveText("$243.00");
    await page.getByTestId("share-button").click();
    await expect(page.getByText("Link copied to clipboard")).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("/p/halo-lamp?c=finish.chrome_shade.cylinder");
  });

  test("camera presets, hotspots, environment and screenshot", async ({ page }) => {
    await page.goto("/p/stride-sneaker");
    await waitForViewer(page);

    await page.getByTestId("camera-side").click();
    await expect(page.getByTestId("camera-side")).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("button", { name: /Engineered upper/ }).click();
    await expect(page.getByRole("note")).toContainText("Zoned stretch");

    await page.getByTestId("environment-select").selectOption("sunset");
    await expect(page.getByTestId("environment-select")).toHaveValue("sunset");

    const download = page.waitForEvent("download");
    await page.getByTestId("screenshot-button").click();
    expect((await download).suggestedFilename()).toMatch(/^stride-sneaker-.*\.png$/);
  });

  test("AR on desktop offers a QR code for the current configuration", async ({ page }) => {
    await page.goto("/p/aurora-chair");
    await waitForViewer(page);
    await page.getByTestId("ar-button").click();
    await expect(page.getByRole("img", { name: /QR code/ })).toBeVisible();
  });

  test("standalone add to cart shows the configuration summary", async ({ page }) => {
    await page.goto("/p/stride-sneaker?c=sole.trail");
    await page.getByTestId("add-to-cart").click();
    await expect(page.getByTestId("cart-summary")).toContainText("Trail lugs");
  });

  test("unknown and draft products are not found", async ({ page }) => {
    await page.goto("/p/does-not-exist");
    await expect(page.getByRole("heading", { name: "Not found" })).toBeVisible();
    await page.goto("/p/aurora-dining");
    await expect(page.getByRole("heading", { name: "Not found" })).toBeVisible();
  });

  test("mobile layout fits a 375px screen", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 740 });
    await page.goto("/p/halo-lamp");
    await waitForViewer(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await expect(page.getByTestId("add-to-cart")).toBeVisible();
  });
});

test.describe("server APIs", () => {
  test("quote endpoint re-prices a configuration", async ({ request }) => {
    const res = await request.get("/api/products/aurora-chair/quote?c=fabric.leather_base.hairpin");
    expect(res.ok()).toBe(true);
    const body = await res.json();
    expect(body.price.total).toBe(89000 + 24000 + 4000);
    expect(body.code).toContain("fabric.leather");
  });

  test("AR endpoint returns a configured GLB", async ({ request }) => {
    const res = await request.get("/api/ar/halo-lamp?c=shade.cone");
    expect(res.headers()["content-type"]).toBe("model/gltf-binary");
    const bytes = await res.body();
    expect(bytes.subarray(0, 4).toString()).toBe("glTF");
    const json = bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12));
    expect(json).toContain("Shade_Cone");
    expect(json).not.toContain("Shade_Dome");
  });
});
