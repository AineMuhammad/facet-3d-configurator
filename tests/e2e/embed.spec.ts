import { expect, type Page, test } from "@playwright/test";

/**
 * The plain-HTML playground (public/examples) loaded from 127.0.0.1 embeds the configurator from
 * localhost: two distinct origins, so every message crosses an origin boundary like a real store.
 */
const HOST = "http://127.0.0.1:3100";

async function openHostPage(page: Page, baseURL: string, extra = "") {
  await page.goto(`${HOST}/examples/postmessage-playground.html?app=${encodeURIComponent(baseURL)}${extra}`);
  await page.waitForFunction(() => (window as unknown as HostWindow).facetEvents?.some((m) => m.type === "ready"), null, { timeout: 30_000 });
}

type HostWindow = Window & {
  facetEvents: { type: string; total: number; code?: string }[];
  configurator: {
      setOption(id: string, value: string | boolean): Promise<unknown>;
      setConfiguration(s: Record<string, string | boolean>): Promise<unknown>;
      getConfiguration(): Promise<{ price: { total: number }; code: string; shareUrl: string; summary: unknown[] }>;
      setCameraPreset(id: string): Promise<unknown>;
      captureScreenshot(): Promise<string>;
  };
};

test.describe("embed postMessage API", () => {
  test("host page drives the configurator across origins", async ({ page, baseURL }) => {
    await openHostPage(page, baseURL!);

    const initial = await page.evaluate(() => (window as unknown as HostWindow).configurator.getConfiguration());
    expect(initial.price.total).toBe(89000);
    expect(initial.shareUrl).toContain(`${baseURL}/p/aurora-chair?c=`);

    await page.evaluate(() => (window as unknown as HostWindow).configurator.setOption("base", "swivel"));
    await expect.poll(() => page.evaluate(() => (window as unknown as HostWindow).facetEvents.at(-1))).toMatchObject({ type: "change", total: 98000 });

    // The iframe UI reflects host-driven changes.
    const frame = page.frameLocator("iframe");
    await expect(frame.getByTestId("price-total")).toHaveText("$980.00");
    await expect(frame.getByTestId("selected-base")).toHaveText("Swivel pedestal");

    await page.evaluate(() => (window as unknown as HostWindow).configurator.setConfiguration({ fabric: "leather", pillow: true }));
    const updated = await page.evaluate(() => (window as unknown as HostWindow).configurator.getConfiguration());
    expect(updated.price.total).toBe(89000 + 24000 + 9000 + 3500);
    expect(updated.code).toBe("fabric.leather_fabric-color.oat_shell-finish.oak_base.swivel_pillow.1");

    const error = await page.evaluate(() =>
      (window as unknown as HostWindow).configurator.setOption("base", "rocket").then(
        () => "resolved",
        (e: Error) => e.message,
      ),
    );
    expect(error).toBe('Invalid value for option "base"');

    await page.evaluate(() => (window as unknown as HostWindow).configurator.setCameraPreset("side"));
    await expect(frame.getByTestId("viewer")).toHaveAttribute("data-loaded", "true", { timeout: 30_000 });
    const screenshot = await page.evaluate(() => (window as unknown as HostWindow).configurator.captureScreenshot());
    expect(screenshot.startsWith("data:image/png;base64,")).toBe(true);
  });

  test("add to cart inside the iframe notifies the host", async ({ page, baseURL }) => {
    await openHostPage(page, baseURL!, "&product=halo-lamp&accent=%23ff5500");
    const frame = page.frameLocator("iframe");
    await frame.getByTestId("choice-shade-cylinder").check({ force: true });
    await frame.getByTestId("add-to-cart").click();
    await expect(frame.getByTestId("add-to-cart")).toHaveText(/Added to cart/);

    await expect
      .poll(() => page.evaluate(() => (window as unknown as HostWindow).facetEvents.filter((m) => m.type.toLowerCase().includes("addtocart"))))
      .toEqual([
        expect.objectContaining({ type: "addToCart", total: 20500 }),
        expect.objectContaining({ type: "dom:addtocart", total: 20500 }),
      ]);

    // data-accent re-themes the embed via CSS variables.
    const accent = await frame.getByTestId("embed-root").evaluate((el) => getComputedStyle(el).getPropertyValue("--accent"));
    expect(accent.trim()).toBe("#ff5500");
  });

  test("embed responses allow framing and minimal UI hides the panel", async ({ page, request }) => {
    const res = await request.get("/embed/aurora-chair");
    expect(res.headers()["content-security-policy"]).toBe("frame-ancestors *");
    const home = await request.get("/");
    expect(home.headers()["content-security-policy"]).toBe("frame-ancestors 'self'");

    await page.goto("/embed/aurora-chair?ui=minimal");
    await expect(page.getByTestId("viewer")).toBeVisible();
    await expect(page.getByTestId("add-to-cart")).toHaveCount(0);
  });
});
