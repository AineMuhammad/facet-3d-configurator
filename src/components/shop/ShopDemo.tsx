"use client";

import Script from "next/script";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { CartIcon, CloseIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/Toast";
import { formatMoney } from "@/lib/config/price";
import type { ConfigurationPayload } from "@/lib/embed/protocol";
import type { ProductSummary } from "@/lib/products";
import { type CartLine, useCart, writeCart } from "./cart-store";

type Instance = {
  on: (event: "ready" | "change" | "addToCart", cb: (c: ConfigurationPayload) => void) => () => void;
  getConfiguration: () => Promise<ConfigurationPayload>;
  destroy: () => void;
};
type Sdk = { mount: (target: HTMLElement, options: { product: string; cart?: boolean; accent?: string }) => Instance };

const STORE_ACCENT = "#1c1a17";

/**
 * A mock storefront product page. It embeds the configurator with the public one-line snippet,
 * mirrors the live price, and re-prices on the server before adding to the cart, exactly as a
 * Shopify theme or headless store should.
 */
export function ShopDemo({ products }: { products: ProductSummary[] }) {
  const [slug, setSlug] = useState(products[0]?.slug ?? "");
  const [sdkReady, setSdkReady] = useState(false);
  const [configuration, setConfiguration] = useState<ConfigurationPayload | null>(null);
  const [quantity, setQuantity] = useState(1);
  const cart = useCart();
  const [cartOpen, setCartOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<Instance | null>(null);
  const toast = useToast();

  useEffect(() => {
    const sdk = (window as unknown as { FacetConfigurator?: Sdk }).FacetConfigurator;
    if (!sdkReady || !sdk || !containerRef.current || !slug) return;
    setConfiguration(null);
    const instance = sdk.mount(containerRef.current, { product: slug, cart: false, accent: STORE_ACCENT });
    instance.on("ready", setConfiguration);
    instance.on("change", setConfiguration);
    instanceRef.current = instance;
    return () => instance.destroy();
  }, [sdkReady, slug]);

  const updateCart = (next: CartLine[]) => writeCart(next);

  const addToCart = async () => {
    const instance = instanceRef.current;
    if (!instance) return;
    setAdding(true);
    try {
      const current = await instance.getConfiguration();
      // Never trust a browser-supplied price: re-quote the configuration code on the server.
      const response = await fetch(`/api/products/${current.product.slug}/quote?c=${encodeURIComponent(current.code)}`);
      if (!response.ok) throw new Error("Quote failed");
      const quote = (await response.json()) as ConfigurationPayload;
      const key = `${quote.product.slug}:${quote.code}`;
      const existing = cart.find((l) => l.key === key);
      updateCart(
        existing
          ? cart.map((l) => (l.key === key ? { ...l, quantity: l.quantity + quantity } : l))
          : [
              ...cart,
              {
                key,
                slug: quote.product.slug,
                name: quote.product.name,
                quantity,
                unitPrice: quote.price.total,
                currency: quote.price.currency,
                code: quote.code,
                properties: quote.summary.map((r) => ({ label: r.optionLabel, value: r.valueLabel })),
              },
            ],
      );
      setCartOpen(true);
    } catch {
      toast("Could not add to cart. Please try again.", "error");
    } finally {
      setAdding(false);
    }
  };

  const count = cart.reduce((n, l) => n + l.quantity, 0);
  const subtotal = cart.reduce((n, l) => n + l.unitPrice * l.quantity, 0);
  const product = products.find((p) => p.slug === slug);

  if (products.length === 0) {
    return <p className="p-8 text-center text-muted">No published products. Run npm run db:seed.</p>;
  }

  const priceLabel = configuration
    ? formatMoney(configuration.price.total, configuration.price.currency)
    : product
      ? formatMoney(product.basePrice, product.currency)
      : "";

  return (
    // The store has its own brand: overriding --accent re-themes shared buttons, and the embed gets the same accent.
    <div className="min-h-dvh bg-[#faf9f7] text-[#1c1a17]" style={{ "--accent": STORE_ACCENT } as CSSProperties} data-theme-scope>
      <Script src="/embed.js" strategy="afterInteractive" onReady={() => setSdkReady(true)} />
      <p className="bg-[#1c1a17] px-4 py-2 text-center text-xs tracking-wide text-white/80">
        Free delivery on made-to-order furniture · 30-day returns
      </p>
      <header className="sticky top-0 z-20 border-b border-black/[0.07] bg-[#faf9f7]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <span className="font-serif text-xl tracking-tight">
            Northwind<span className="text-[#9a7b5b]">.</span>
          </span>
          <nav className="hidden gap-7 text-sm text-black/60 md:flex" aria-label="Store">
            <span>Living</span>
            <span>Lighting</span>
            <span>Footwear</span>
            <span>Journal</span>
          </nav>
          <button type="button" className="btn btn-ghost -mr-2" onClick={() => setCartOpen(true)} data-testid="open-cart">
            <CartIcon /> <span className="hidden sm:inline">Cart</span>
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#1c1a17] px-1.5 text-[0.6875rem] text-white" data-testid="cart-count">
              {count}
            </span>
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6">
        <p className="mb-5 text-xs text-black/50">Home / Made to order / {product?.name}</p>
        <div className="grid gap-8 lg:grid-cols-[1fr_22rem] lg:gap-12">
          <div className="min-w-0">
            <nav aria-label="Demo products" className="mb-4 flex gap-1 overflow-x-auto rounded-full bg-black/[0.04] p-1 [scrollbar-width:none] sm:w-fit">
              {products.map((p) => (
                <button
                  key={p.slug}
                  type="button"
                  className={`btn btn-sm shrink-0 px-4 ${p.slug === slug ? "bg-white text-[#1c1a17] shadow-card" : "text-black/55 hover:text-black"}`}
                  aria-pressed={p.slug === slug}
                  onClick={() => setSlug(p.slug)}
                >
                  {p.name}
                </button>
              ))}
            </nav>
            <div
              ref={containerRef}
              className="overflow-hidden rounded-[1.25rem] border border-black/[0.07] bg-white shadow-[0_24px_60px_-30px_rgb(28_26_23/0.35)]"
              data-testid="embed-container"
            />
          </div>

          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start" aria-label="Purchase">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#9a7b5b]">Made to order</p>
              <h1 className="mt-2 font-serif text-3xl leading-tight tracking-tight">{product?.name}</h1>
              {product?.tagline && <p className="mt-2 text-sm leading-relaxed text-black/60">{product.tagline}</p>}
              <p className="mt-4 text-2xl tabular-nums" data-testid="host-price" aria-live="polite">
                {priceLabel}
              </p>
            </div>
            <div className="rounded-2xl border border-black/[0.07] bg-white p-4">
              <h2 className="mb-3 text-sm font-semibold">Your configuration</h2>
              {configuration ? (
                <dl className="space-y-2 text-sm" data-testid="host-summary">
                  {configuration.summary.map((row) => (
                    <div key={row.optionId} className="flex justify-between gap-4">
                      <dt className="text-black/55">{row.optionLabel}</dt>
                      <dd className="text-right font-medium">{row.valueLabel}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <div className="space-y-2" aria-label="Loading configurator">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-4 animate-pulse rounded bg-black/[0.06]" />
                  ))}
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <label className="sr-only" htmlFor="qty">
                Quantity
              </label>
              <input
                id="qty"
                type="number"
                min={1}
                max={20}
                value={quantity}
                onChange={(e) => setQuantity(Math.min(20, Math.max(1, Number(e.target.value) || 1)))}
                className="input h-12 w-20 rounded-full text-center"
              />
              <button type="button" className="btn btn-primary h-12 flex-1" onClick={addToCart} disabled={!configuration || adding} data-testid="host-add-to-cart">
                {adding ? "Adding…" : "Add to cart"}
              </button>
            </div>
            <ul className="grid grid-cols-3 gap-2 text-center text-[0.6875rem] text-black/55">
              {["Built in 4–6 weeks", "Free delivery", "10-year warranty"].map((t) => (
                <li key={t} className="rounded-xl bg-black/[0.03] px-2 py-2.5">
                  {t}
                </li>
              ))}
            </ul>
            <p className="border-t border-black/[0.07] pt-5 text-xs leading-relaxed text-black/50">
              This page is a stand-in for a Shopify product template. It embeds the configurator with{" "}
              <code>&lt;script src=&quot;/embed.js&quot;&gt;</code>, listens for <code>change</code> events and re-prices the configuration
              on the server before adding it to the cart. See <code>examples/shopify/</code> for the Liquid version.
            </p>
          </aside>
        </div>
      </div>

      <Dialog
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        title={`Cart (${count})`}
        footer={
          <>
            <p className="mr-auto self-center text-sm">
              Subtotal <strong data-testid="cart-subtotal">{formatMoney(subtotal, cart[0]?.currency ?? "USD")}</strong>
            </p>
            <button type="button" className="btn btn-primary" disabled title="Demo store: checkout is not connected">
              Checkout
            </button>
          </>
        }
      >
        {cart.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">Your cart is empty.</p>
        ) : (
          <ul className="space-y-4" data-testid="cart-lines">
            {cart.map((line) => (
              <li key={line.key} className="border-b border-border pb-4 last:border-0 last:pb-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">
                      {line.name} × {line.quantity}
                    </p>
                    <ul className="mt-1 space-y-0.5 text-xs text-muted">
                      {line.properties.map((p) => (
                        <li key={p.label}>
                          {p.label}: {p.value}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-medium tabular-nums">{formatMoney(line.unitPrice * line.quantity, line.currency)}</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      aria-label={`Remove ${line.name}`}
                      onClick={() => updateCart(cart.filter((l) => l.key !== line.key))}
                    >
                      <CloseIcon />
                    </button>
                  </div>
                </div>
                <a className="mt-2 inline-block text-xs font-medium underline underline-offset-2" href={`/p/${line.slug}?c=${encodeURIComponent(line.code)}`}>
                  View configuration
                </a>
              </li>
            ))}
          </ul>
        )}
      </Dialog>
    </div>
  );
}
