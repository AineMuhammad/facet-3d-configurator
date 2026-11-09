import Link from "next/link";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { HeroShowcase } from "@/components/HeroShowcase";
import {
  ArrowRightIcon,
  CodeIcon,
  CubeIcon,
  LayersIcon,
  LinkIcon,
  PaletteIcon,
  SlidersIcon,
  TagIcon,
} from "@/components/ui/icons";
import { formatMoney } from "@/lib/config/price";
import { getPublishedProduct, listPublishedProducts } from "@/lib/products";

async function FeaturedProduct() {
  await connection();
  const [first] = await listPublishedProducts();
  const config = first ? await getPublishedProduct(first.slug) : null;
  if (!config) return <StagePlaceholder>Publish a product to see it here.</StagePlaceholder>;
  return <HeroShowcase config={config} />;
}

function StagePlaceholder({ children }: { children?: ReactNode }) {
  return (
    <div className="stage grid aspect-[4/3.4] place-items-center rounded-[1.75rem] border border-border text-sm text-muted shadow-pop">
      {children ?? <span className="spinner" aria-label="Loading preview" />}
    </div>
  );
}

async function ProductGrid() {
  await connection();
  const products = await listPublishedProducts();
  if (products.length === 0) {
    return (
      <div className="card p-10 text-center">
        <p className="font-medium">No published products yet.</p>
        <p className="mt-1 text-sm text-muted">
          Run <code className="font-mono">npm run db:seed</code> or create one in the{" "}
          <Link href="/admin" className="font-medium text-accent hover:underline">
            admin
          </Link>
          .
        </p>
      </div>
    );
  }
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p) => (
        <li key={p.slug}>
          <Link
            href={`/p/${p.slug}`}
            className="card group flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-float"
            data-testid={`product-card-${p.slug}`}
          >
            <div className="stage relative grid h-44 place-items-center border-b border-border">
              <div className="flex -space-x-3" aria-hidden>
                {p.swatches.map((color, i) => (
                  <span
                    key={`${color}-${i}`}
                    className="size-12 rounded-full border-[3px] border-white shadow-float transition duration-300 group-hover:translate-y-[-2px]"
                    style={{ background: color, transitionDelay: `${i * 40}ms` }}
                  />
                ))}
              </div>
              <span className="badge absolute left-4 top-4 border border-border bg-surface/80 text-muted backdrop-blur">
                <CubeIcon width={12} height={12} /> 3D · AR
              </span>
              <span className="badge absolute right-4 top-4 border border-border bg-surface/80 text-muted backdrop-blur">
                {p.optionCount} options
              </span>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <p className="text-base font-semibold tracking-tight">{p.name}</p>
              {p.tagline && <p className="mt-1 text-sm text-muted">{p.tagline}</p>}
              <div className="mt-auto flex items-center justify-between pt-5 text-sm">
                <span className="text-muted">
                  From <span className="font-semibold text-foreground tabular-nums">{formatMoney(p.basePrice, p.currency)}</span>
                </span>
                <span className="flex items-center gap-1 font-medium text-accent">
                  Configure <ArrowRightIcon width={15} height={15} className="transition group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function GridSkeleton() {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading products">
      {[0, 1, 2].map((i) => (
        <li key={i} className="card h-80 animate-pulse bg-surface-muted" />
      ))}
    </ul>
  );
}

const FEATURES = [
  { icon: PaletteIcon, title: "PBR materials & colours", body: "Swap physically based materials and pick from swatches or a custom colour." },
  { icon: LayersIcon, title: "Part swaps & toggles", body: "Switch bases, soles or shades and add extras, each with its own price." },
  { icon: TagIcon, title: "Live, server-checked pricing", body: "Every change updates the total; the server recomputes it for checkout." },
  { icon: LinkIcon, title: "Share, screenshot, AR", body: "Links encode the configuration; Quick Look and Scene Viewer on phones." },
  { icon: CodeIcon, title: "Embed anywhere", body: "One script tag and a typed postMessage API for any storefront." },
  { icon: SlidersIcon, title: "No-code admin", body: "Upload a GLB, pick meshes from a tree and define options visually." },
];

const STATS = [
  ["~3 KB", "embed snippet"],
  ["< 1 MB", "compressed models"],
  ["Native AR", "iOS & Android"],
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-border/70">
        <div aria-hidden className="bg-grid absolute inset-0 [mask-image:radial-gradient(70%_60%_at_50%_0%,black,transparent)]" />
        <div aria-hidden className="absolute -top-40 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:py-24">
          <div>
            <span className="eyebrow">
              <span className="size-1.5 rounded-full bg-accent" /> 3D configurator starter kit
            </span>
            <h1 className="mt-6 text-4xl font-semibold tracking-[-0.035em] sm:text-5xl lg:text-6xl lg:leading-[1.04]">
              Let shoppers <span className="text-gradient">shape the product</span> before they buy.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Real-time materials, part swaps and pricing, a link for every configuration, AR on any phone, and an embed
              that drops into your store with one line.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/#products" className="btn btn-primary h-11 px-5">
                Explore the demos <ArrowRightIcon width={16} height={16} />
              </Link>
              <Link href="/examples/shop" className="btn btn-secondary h-11 px-5">
                See it in a store
              </Link>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-border pt-6">
              {STATS.map(([value, label]) => (
                <div key={label}>
                  <dt className="sr-only">{label}</dt>
                  <dd className="text-lg font-semibold tracking-tight sm:text-xl">{value}</dd>
                  <dd className="text-xs text-muted sm:text-sm">{label}</dd>
                </div>
              ))}
            </dl>
          </div>
          <Suspense fallback={<StagePlaceholder />}>
            <FeaturedProduct />
          </Suspense>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <section id="products" className="scroll-mt-20 py-16 lg:py-20" aria-labelledby="products-heading">
          <SectionHeading id="products-heading" kicker="Demo products" title="Three products, ready to configure">
            Each one is a single JSON document: parts, options, prices, camera views and hotspots.
          </SectionHeading>
          <Suspense fallback={<GridSkeleton />}>
            <ProductGrid />
          </Suspense>
        </section>

        <section className="border-t border-border/70 py-16 lg:py-20" aria-labelledby="features-heading">
          <SectionHeading id="features-heading" kicker="What’s included" title="Everything a product page needs">
            Built on Next.js, React Three Fiber, Postgres and Drizzle. Deploys to Vercel and Neon.
          </SectionHeading>
          <ul className="grid gap-px overflow-hidden rounded-card border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <li key={title} className="bg-surface p-6 transition hover:bg-surface-muted/40">
                <span className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent ring-1 ring-accent/15">
                  <Icon width={19} height={19} />
                </span>
                <p className="mt-4 font-semibold tracking-tight">{title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="embed" className="scroll-mt-20 pb-20" aria-labelledby="embed-heading">
          <div className="relative overflow-hidden rounded-[1.75rem] bg-[#0d0d12] p-6 text-white shadow-pop sm:p-10 lg:p-14">
            <div aria-hidden className="absolute -right-24 -top-24 size-96 rounded-full bg-accent/40 blur-3xl" />
            <div className="relative grid items-center gap-10 lg:grid-cols-2">
              <div>
                <p className="text-sm font-medium text-white/60">Embed</p>
                <h2 id="embed-heading" className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                  One line in any storefront.
                </h2>
                <p className="mt-4 max-w-md leading-relaxed text-white/65">
                  Drop the snippet into Shopify, WooCommerce or your own site. Listen for <code className="font-mono text-white">change</code>{" "}
                  and <code className="font-mono text-white">addToCart</code>, or drive the viewer with your own controls.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href="/examples/shop" className="btn h-11 bg-white px-5 text-[#0d0d12] hover:bg-white/90">
                    Open the store demo
                  </Link>
                  <a href="/examples/postmessage-playground.html" className="btn h-11 border border-white/15 px-5 text-white hover:bg-white/10">
                    API playground
                  </a>
                </div>
              </div>
              <figure className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.04] shadow-2xl backdrop-blur">
                <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3" aria-hidden>
                  <span className="size-2.5 rounded-full bg-white/20" />
                  <span className="size-2.5 rounded-full bg-white/20" />
                  <span className="size-2.5 rounded-full bg-white/20" />
                  <span className="ml-3 text-xs text-white/40">product.html</span>
                </div>
                <pre className="overflow-x-auto p-5 font-mono text-[0.8125rem] leading-relaxed text-white/80">
                  <code>
                    <span className="text-white/40">{"<!-- Configurator -->\n"}</span>
                    <span className="text-[#a5a0ff]">{"<script"}</span>
                    {" src="}
                    <span className="text-[#7ee0b5]">{'"https://your-app.com/embed.js"'}</span>
                    {"\n        data-product="}
                    <span className="text-[#7ee0b5]">{'"aurora-chair"'}</span>
                    {" async"}
                    <span className="text-[#a5a0ff]">{"></script>"}</span>
                    {"\n\n"}
                    <span className="text-white/40">{"// Events from the iframe\n"}</span>
                    {"document."}
                    <span className="text-[#ffb38a]">addEventListener</span>
                    {"("}
                    <span className="text-[#7ee0b5]">{'"facet:addtocart"'}</span>
                    {", (e) =>\n  cart."}
                    <span className="text-[#ffb38a]">add</span>
                    {"(e.detail));"}
                  </code>
                </pre>
              </figure>
            </div>
          </div>
        </section>
      </div>

      <footer className="border-t border-border/70">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted sm:px-6">
          <p>Facet configurator kit</p>
          <nav className="flex gap-5" aria-label="Footer">
            <Link href="/examples/shop" className="hover:text-foreground">
              Store demo
            </Link>
            <Link href="/admin" className="hover:text-foreground">
              Admin
            </Link>
          </nav>
        </div>
      </footer>
    </>
  );
}

function SectionHeading({ id, kicker, title, children }: { id: string; kicker: string; title: string; children: ReactNode }) {
  return (
    <div className="mb-8 max-w-2xl">
      <p className="text-sm font-medium text-accent">{kicker}</p>
      <h2 id={id} className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
        {title}
      </h2>
      <p className="mt-2 text-muted">{children}</p>
    </div>
  );
}
