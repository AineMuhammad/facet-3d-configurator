import path from "node:path";
import { expect, test } from "@playwright/test";
import { signIn, waitForViewer } from "./helpers";

test.describe("admin", () => {
  test("requires a valid login", async ({ page }) => {
    await page.goto("/admin/products/new");
    await expect(page).toHaveURL(/\/admin\/login\?callbackUrl=%2Fadmin%2Fproducts%2Fnew/);

    await signIn(page, "admin@example.com", "wrong-password");
    await expect(page.getByRole("alert").filter({ hasText: "Incorrect" })).toHaveText("Incorrect email or password.");

    const upload = await page.request.post("/api/admin/uploads", { multipart: { file: { name: "x.glb", mimeType: "model/gltf-binary", buffer: Buffer.from("glTF") } } });
    expect(upload.status()).toBe(401);
  });

  test("creates, configures and publishes a product without code", async ({ page }) => {
    await signIn(page);
    await expect(page.getByRole("heading", { name: "Products" })).toBeVisible();
    await expect(page.getByTestId("admin-product-aurora-dining")).toBeVisible();

    // Upload a GLB
    await page.getByTestId("new-product").click();
    await page.getByLabel("Product name").fill("Studio Lamp");
    await page.getByTestId("model-input").setInputFiles(path.join(process.cwd(), "public/models/halo-lamp.glb"));
    await page.getByRole("button", { name: "Create product" }).click();
    await expect(page).toHaveURL(/\/admin\/products\/[0-9a-f-]{36}$/, { timeout: 30_000 });
    await waitForViewer(page);

    // Pick meshes from the tree and group them into parts
    await page.getByTestId("mesh-Shade_Dome").check();
    await page.getByTestId("new-part-name").fill("Dome shade");
    await page.getByTestId("create-part").click();
    await page.getByTestId("mesh-Shade_Cone").check();
    await page.getByTestId("new-part-name").fill("Cone shade");
    await page.getByTestId("create-part").click();
    await expect(page.getByTestId("part-dome-shade")).toBeVisible();

    // Colour option on both shades
    await page.getByRole("tab", { name: "Options" }).click();
    await page.getByTestId("new-option-type").selectOption("color");
    await page.getByTestId("add-option").click();
    const colour = page.getByTestId("option-colour");
    await colour.getByLabel("Option label").fill("Shade colour");
    await colour.getByLabel("Dome shade").check();
    await colour.getByLabel("Cone shade").check();
    await colour.getByTestId("choice-editor-black").getByLabel("Price change (USD)").fill("12.50");

    // Swap option between the shades
    await page.getByTestId("new-option-type").selectOption("swap");
    await page.getByTestId("add-option").click();
    const swap = page.getByTestId("option-style");
    await swap.getByTestId("choice-editor-a").getByLabel("Dome shade").check();
    await swap.getByTestId("choice-editor-b").getByLabel("Cone shade").check();

    // Base price
    await page.getByRole("tab", { name: "Details" }).click();
    await page.getByTestId("field-base-price").fill("99");

    // Validation blocks saving an empty name
    await page.getByTestId("field-name").fill("");
    await expect(page.getByText(/problem to fix before saving/)).toBeVisible();
    await expect(page.getByTestId("save-product")).toBeDisabled();
    await page.getByTestId("field-name").fill("Studio Lamp");

    await page.getByTestId("save-product").click();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    await page.getByTestId("toggle-publish").click();
    await expect(page.getByTestId("product-status")).toHaveText("Published");

    // The public page reflects the new configuration
    await page.goto("/p/studio-lamp");
    await waitForViewer(page);
    await expect(page.getByTestId("price-total")).toHaveText("$99.00");
    await page.getByTestId("choice-colour-black").check({ force: true });
    await expect(page.getByTestId("price-total")).toHaveText("$111.50");
    await page.getByTestId("choice-style-b").check({ force: true });
    await expect(page).toHaveURL(/style\.b/);
  });

  test("unpublishing hides a product from the public site", async ({ page }) => {
    await signIn(page);
    await page.getByTestId("admin-product-halo-lamp").click();
    await page.getByTestId("toggle-publish").click();
    await expect(page.getByTestId("product-status")).toHaveText("Draft");
    await page.goto("/p/halo-lamp");
    await expect(page.getByRole("heading", { name: "Not found" })).toBeVisible();

    await page.goBack();
    await page.getByTestId("toggle-publish").click();
    await expect(page.getByTestId("product-status")).toHaveText("Published");
  });
});
