# Facet: 3D Product Configurator Starter Kit

Facet is an embeddable 3D product configurator built with Next.js, React Three Fiber and drei. Shoppers
swap physically based materials, pick colours, change parts and add extras, and the price updates as they
go. They can share the exact build as a link, save a screenshot, and place it in their room with AR on
iPhone and Android. Store owners build products in a no-code admin (upload a GLB, tick meshes in a tree,
define options) and put the configurator in any storefront with one script tag and a small postMessage
API. The kit ships with three demo products, an import script that compresses models for the web, and
unit and end-to-end tests.

> **Screenshots:** _add your own here, e.g. `docs/screenshot-configurator.png`, `docs/screenshot-admin.png`, `docs/screenshot-embed.png`._

---

## Contents

- [Features](#features)
- [Stack](#stack)
- [Quickstart](#quickstart)
- [Environment variables](#environment-variables)
- [Deploying to Vercel](#deploying-to-vercel)
- [Project structure](#project-structure)
- [Product configuration format](#product-configuration-format)
- [Embedding in a store](#embedding-in-a-store)
- [AR](#ar)
- [Importing and compressing models](#importing-and-compressing-models)
- [Performance budget](#performance-budget)
- [Customising](#customising)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)

## Features

**Configurator**
- PBR material swaps (roughness, metalness, clearcoat, sheen, emissive, colour and normal maps)
- Colour swatches plus an optional custom colour picker with its own surcharge
- Part swaps (bases, soles, shades: any A/B/C) and add-on toggles
- Live price summary with a line-by-line breakdown, formatted for the product's currency
- Four HDRI lighting presets (self-hosted, CC0)
- Camera presets with smooth transitions, and numbered annotation hotspots that move the camera
- A shareable URL that encodes the configuration (`?c=fabric.velvet_base.swivel_pillow.1`)
- PNG screenshot export
- AR: Quick Look on iOS (configured USDZ made in the browser), Scene Viewer on Android (configured GLB baked
  on the server), and a QR hand-off on desktop
- Lazy loading, on-demand rendering and an adaptive pixel ratio

**Admin (no code)**
- Email and password sign-in (Auth.js)
- Upload a GLB (checked in the browser, then stored on disk or in Vercel Blob)
- Model tree with search: tick meshes to highlight them and group them into parts
- Option editor for materials, colours, swaps and toggles, with price deltas, defaults, ordering and live
  preview
- Camera presets saved from the current view, hotspots placed by clicking the model
- Live validation in plain language, plus draft/publish and delete
- Copy-paste embed snippets for each product

**Embedding**
- One-line `<script>` snippet, or a plain iframe
- postMessage API: `setOption`, `setConfiguration`, `getConfiguration`, `setCameraPreset`,
  `captureScreenshot`, plus `ready`, `change` and `addToCart` events (also sent as DOM events)
- Origin allowlist enforced through the CSP `frame-ancestors` header and on every message
- Brand accent colour per embed, a minimal "viewer only" mode, and a server quote endpoint for checkout
- A Shopify-style store demo page, a plain-HTML API playground, and a Shopify Liquid section

## Stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Cache Components, Turbopack), React 19, TypeScript (strict) |
| 3D | three.js, React Three Fiber 9, drei 10, camera-controls |
| Styling | Tailwind CSS 4 with CSS-variable design tokens |
| Data | PostgreSQL with Drizzle ORM (postgres.js driver); Neon in production |
| Auth | Auth.js v5 (`next-auth@5`), credentials provider, JWT sessions |
| Validation | zod 4, shared between the browser, server actions and API routes |
| Models | glTF-Transform, Meshopt and Draco |
| Uploads | Local disk (dev/CI) or Vercel Blob (production) |
| Tests | Vitest (unit) and Playwright (e2e) |

## Quickstart

You need Node.js 20.9+ (24 recommended) and Docker (for local Postgres on port 5437).

```bash
git clone <your-repo-url> facet && cd facet
npm install
npm run setup                   # creates .env from .env.example with a random AUTH_SECRET
docker compose up -d            # Postgres 17 with `facet` and `facet_test` databases
npm run db:setup                # migrations + demo data
npm run dev
```

Then open:
- http://localhost:3000 for the storefront with three demo products
- http://localhost:3000/admin to sign in as `admin@example.com` / `configurator-demo` (from `.env`)
- http://localhost:3000/examples/shop for the Shopify-style store demo
- http://localhost:3000/examples/postmessage-playground.html for the API playground

## Environment variables

Every variable is listed in `.env.example` with a comment.

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | yes | – | Postgres connection string. On Vercel use Neon's **pooled** URL. |
| `TEST_DATABASE_URL` | e2e only | `…/facet_test` | Database wiped and reseeded by `npm run test:e2e`. Its name must contain `test`. |
| `AUTH_SECRET` | yes | – | Signs admin sessions. `npm run setup` generates one; or use `openssl rand -base64 33`. |
| `AUTH_TRUST_HOST` | self-hosting | `true` | Trust `X-Forwarded-Host` behind a proxy. Vercel sets this automatically. |
| `NEXT_PUBLIC_APP_URL` | yes | `http://localhost:3000` | Public base URL of the app. |
| `EMBED_ALLOWED_ORIGINS` | no | `*` | Comma-separated sites allowed to embed the configurator and send it commands. |
| `STORAGE_DRIVER` | no | `local` | `local` (disk) or `blob` (Vercel Blob; required on Vercel). |
| `STORAGE_LOCAL_DIR` | no | `.data/uploads` | Upload directory for the local driver. |
| `BLOB_READ_WRITE_TOKEN` | with `blob` | – | Vercel Blob token, created when you connect a Blob store. |
| `UPLOAD_MAX_MB` | no | `25` | Largest accepted GLB or texture upload. |
| `SEED_ADMIN_EMAIL` | seed | `admin@example.com` | Admin account created by `npm run db:seed`. |
| `SEED_ADMIN_PASSWORD` | seed | `configurator-demo` | Its password. **Change it before seeding any public database.** |

## Deploying to Vercel

1. Push the repository to GitHub and import it in Vercel.
2. **Storage:** in the Vercel project, add **Neon** (Marketplace → Neon Postgres) and a **Blob** store. They
   inject `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN`.
3. **Environment variables:** set `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL` (for example
   `https://configurator.yourstore.com`), `STORAGE_DRIVER=blob`, and `EMBED_ALLOWED_ORIGINS` (your store
   domains).
4. **Build command:** set it to `npm run db:migrate && npm run build` so every deploy applies migrations.
5. **Seed once** from your machine with a strong password:
   ```bash
   DATABASE_URL="<neon url>" SEED_ADMIN_EMAIL=you@store.com SEED_ADMIN_PASSWORD="<long password>" npm run db:seed
   ```
   Or skip the demo data and create only an account with `npm run admin:create -- you@store.com "<password>"`.
6. Deploy. The AR route uses Node-only WASM decoders and is already set up for Vercel's file tracing in
   `next.config.ts`.

## Project structure

```
├── products/                    Demo product configs (JSON, validated by the zod schema)
├── public/
│   ├── models/                  Optimised demo GLBs (Meshopt)
│   ├── hdri/                    1k HDRI lighting presets
│   ├── textures/                Tileable textures used by material choices
│   ├── draco/                   Self-hosted Draco decoder
│   └── examples/                Plain-HTML postMessage playground
├── examples/shopify/            Shopify theme section (Liquid)
├── scripts/
│   ├── models/                  Procedural demo models and textures → GLB
│   ├── import-model.ts          Compress any GLB (Meshopt/Draco) + budget report
│   ├── build-embed.ts           Bundles src/embed-sdk → public/embed.js
│   ├── db-migrate.ts, seed.ts, create-admin.ts
├── drizzle/                     SQL migrations
├── src/
│   ├── app/
│   │   ├── (site)/              Storefront: home, /p/[slug]
│   │   ├── embed/[slug]/        Iframe configurator
│   │   ├── examples/shop/       Shopify-style host page demo
│   │   ├── admin/               Login, product list, editor, server actions
│   │   └── api/                 AR GLB, quote, uploads, local assets, Auth.js
│   ├── components/
│   │   ├── viewer/              R3F canvas, model, hotspots, camera, lazy shell
│   │   ├── configurator/        Options UI, price, AR, toolbar, embed bridge
│   │   ├── admin/               Editor panels, mesh tree, new-product upload
│   │   ├── shop/                Store demo
│   │   └── ui/                  Dialog, toast, icons
│   ├── lib/
│   │   ├── config/              Schema, selection, price, share codes, appearance (pure, unit-tested)
│   │   ├── embed/               postMessage protocol and embed params
│   │   ├── ar/                  Scene Viewer links, server-side GLB baking
│   │   ├── db/                  Drizzle schema and client
│   │   ├── auth/, storage/      Passwords, sessions, upload drivers
│   │   └── products.ts          Cached product reads and admin writes
│   ├── embed-sdk/               Source of the one-line store snippet
│   ├── auth.ts                  Auth.js configuration
│   └── proxy.ts                 Admin redirect + framing headers
└── tests/{unit,e2e}/
```

## Product configuration format

A product is one JSON document validated by `productConfigSchema` (`src/lib/config/schema.ts`). See
`products/aurora-chair.json` for a full example.

```jsonc
{
  "version": 1,
  "slug": "aurora-chair",
  "name": "Aurora Lounge Chair",
  "currency": "USD",
  "basePrice": 89000,                         // minor units: $890.00
  "model": { "url": "/models/aurora-chair.glb", "scale": 1, "position": [0, 0, 0] },
  "environment": { "preset": "warm-studio", "background": false },
  "parts": [
    { "id": "upholstery", "label": "Cushions", "meshes": ["Cushion_Seat", "Cushion_Back"] },
    { "id": "legs-oak", "label": "Oak legs", "meshes": ["Legs_Oak"] },
    { "id": "base-swivel", "label": "Swivel base", "meshes": ["Base_Swivel"] }
  ],
  "options": [
    { "id": "fabric", "type": "material", "label": "Upholstery", "partIds": ["upholstery"], "defaultChoiceId": "boucle",
      "choices": [{ "id": "boucle", "label": "Bouclé", "price": 0, "material": { "roughness": 1, "sheen": 0.5, "normalMap": "/textures/boucle-normal.png" } }] },
    { "id": "fabric-color", "type": "color", "label": "Colour", "partIds": ["upholstery"], "defaultChoiceId": "oat",
      "allowCustom": true, "customPrice": 2500, "choices": [{ "id": "oat", "label": "Oat", "color": "#d8cbb4" }] },
    { "id": "base", "type": "swap", "label": "Base", "defaultChoiceId": "oak-legs",
      "choices": [{ "id": "oak-legs", "label": "Oak legs", "partIds": ["legs-oak"] },
                  { "id": "swivel", "label": "Swivel", "price": 9000, "partIds": ["base-swivel"] }] },
    { "id": "pillow", "type": "toggle", "label": "Lumbar pillow", "partIds": ["pillow"], "price": 3500, "default": false }
  ],
  "cameraPresets": [{ "id": "hero", "label": "Three-quarter", "position": [1.45, 1.05, 1.75], "target": [0, 0.38, 0] }],
  "hotspots": [{ "id": "base", "label": "Three base styles", "position": [0.28, 0.12, 0.26], "cameraPresetId": "hero" }],
  "ar": { "enabled": true, "placement": "floor" }
}
```

Rules worth knowing:
- `meshes` are node names as three.js loads them (spaces become `_`). Group nodes are allowed and apply to
  every descendant.
- A **material** choice defines the whole surface; a **colour** option tints the active surface. Options
  apply in order.
- Meshes used by swaps or toggles are hidden unless the current selection shows them.
- Cross-references (part ids, default choices, hotspot camera presets, duplicate ids) are validated with
  precise error paths.

## Embedding in a store

### One-line snippet

```html
<script src="https://configurator.yourstore.com/embed.js" data-product="aurora-chair" async></script>
```

The script inserts a responsive iframe right after itself. Optional attributes:

| Attribute | Example | Effect |
| --- | --- | --- |
| `data-target` | `#configurator` | Mount into an existing element instead |
| `data-ui` | `minimal` | Viewer only; build your own controls with the API |
| `data-cart` | `false` | Hide the in-iframe Add to cart button |
| `data-accent` | `#ff5500` | Brand colour for buttons and selections |
| `data-configuration` | `fabric.velvet_base.swivel` | Initial configuration (share code) |
| `data-height` | `700px` | Iframe height (default `clamp(560px, 80vh, 760px)`) |

### JavaScript API

```js
const configurator = FacetConfigurator.instances[0];
// or: const configurator = FacetConfigurator.mount("#slot", { product: "halo-lamp", cart: false });

configurator.on("ready", (c) => {});              // first configuration
configurator.on("change", (c) => updatePrice(c.price.total));
configurator.on("addToCart", (c) => addToCart(c)); // Add to cart clicked inside the iframe

await configurator.setOption("finish", "chrome");
await configurator.setOption("shade-color", "#2a6f97");   // custom colours where allowed
await configurator.setOption("dimmer", true);
await configurator.setConfiguration({ shade: "cone", base: "clamp" });
const c = await configurator.getConfiguration();
await configurator.setCameraPreset("shade");
const png = await configurator.captureScreenshot();          // data:image/png;base64,…
configurator.destroy();

// DOM events bubble from the container, handy in theme code:
document.addEventListener("facet:addtocart", (e) => console.log(e.detail));
```

Every request returns a promise that rejects with a readable error (for example
`Invalid value for option "base"`) or after 20 seconds.

**Configuration payload** (events and `getConfiguration`):

```ts
{
  product: { slug: string; name: string };
  selection: Record<string, string | boolean>;
  summary: { optionId: string; optionLabel: string; valueLabel: string }[];
  price: { currency: string; base: number; total: number; lines: { optionId; label; value; amount }[] };
  code: string;      // share code; store this on the order line
  shareUrl: string;  // link back to this exact configuration
}
```

### Raw postMessage protocol

Without the snippet, post to the iframe directly. All messages carry `source: "facet-configurator"`.

| Host → iframe | Fields |
| --- | --- |
| `setOption` | `optionId`, `value`, optional `requestId` |
| `setConfiguration` | `selection`, optional `requestId` |
| `getConfiguration` | `requestId` |
| `setCameraPreset` | `presetId`, optional `requestId` |
| `captureScreenshot` | `requestId` |

The iframe sends back `ready`, `change` and `addToCart` (each with `configuration`), and
`response` (`requestId`, `ok`, `data` or `error`). Commands from origins outside `EMBED_ALLOWED_ORIGINS`
are ignored.

### Checkout and pricing

Treat the browser total as a display value. Store the `code` on the order line and confirm the price on
the server with `GET /api/products/:slug/quote?c=<code>` (or call `calculatePrice` directly if you run
checkout in this app). `/examples/shop` shows the full flow: mirror the price, re-quote, then add to the
cart with line-item properties.

For **Shopify**, `examples/shopify/facet-configurator.liquid` is a theme section that posts the summary and
code as line-item properties. Shopify will not take a price from the storefront, so either map totals to
variants at your price points, or use a Cart Transform function or pricing app that calls the quote
endpoint.

## AR

| Device | What happens |
| --- | --- |
| iPhone / iPad (Safari) | The configured scene is exported to USDZ in the browser and opened in AR Quick Look. |
| Android with ARCore | Scene Viewer opens `/api/ar/:slug?c=…`, a GLB baked on the server with the same configuration. |
| Desktop | A QR code of the share link lets the shopper continue on their phone. |

AR uses metres. Check the model's real-world size, and use `model.scale` (Details tab) for models
authored in centimetres. Set `ar.placement` to `wall` for wall-mounted products.

## Importing and compressing models

```bash
npm run models:import -- path/to/raw.glb public/models/my-product.glb               # Meshopt (default)
npm run models:import -- path/to/raw.glb public/models/my-product.glb --codec draco
```

The script runs dedupe, prune, weld and then Meshopt or Draco, and prints a report:

```
public/models/stride-sneaker.glb: 3333 KB → 639 KB (meshopt), 63640 triangles, 11 draw calls
```

It warns when a model exceeds the [performance budget](#performance-budget). Both codecs decode in the
viewer (the Draco decoder is self-hosted in `public/draco`). Upload the optimised file in the admin, or
reference it from a JSON config. `npm run models:build` regenerates the three demo models and textures from
code.

Tips: bake small details into normal maps, keep textures at 1–2K and power-of-two sizes, merge meshes that
never change separately, and give every configurable mesh a clear name in your DCC tool.

## Performance budget

Targets for a configurator page on a mid-range phone over 4G. "Measured" is this kit's demo content.

| Budget | Target | Measured |
| --- | --- | --- |
| Model (compressed GLB) | ≤ 2 MB | chair 517 KB, sneaker 639 KB, lamp 137 KB |
| Triangles | ≤ 150k | 20k–64k |
| Draw calls | ≤ 60 | 10–12 |
| Textures | ≤ 2048 px, ≤ 4 per material | 256–512 px |
| HDRI | one 1k `.hdr`, ≤ 1.7 MB | 1.4–1.6 MB, one loaded at a time |
| 3D engine JS (lazy chunk) | ≤ 350 KB gzip | ~320 KB gzip (three + R3F + drei) |
| Embed snippet | ≤ 5 KB | ~1.5 KB gzip |
| Time to first frame (4G) | ≤ 3 s | Depends on hosting; measure with Lighthouse |

What the kit does to stay inside it:
- **Lazy loading:** three.js loads in its own chunk when the viewer scrolls into view; the page and price
  render first. Iframes use `loading="lazy"`.
- **On-demand rendering:** frames render only when something changes, so an idle configurator uses no GPU.
- **Adaptive pixel ratio:** `PerformanceMonitor` drops the DPR from 2 to 1 on slow devices, and
  `AdaptiveDpr` lowers it while the camera moves.
- **Compression:** Meshopt/Draco geometry, deduplicated resources, and cached materials and textures that
  are reused between selections.
- **Caching:** product configs are cached server-side and invalidated on save; uploaded assets are served
  `immutable`.

Check a new model with `npm run models:import` (budget report), then profile `/p/<slug>` with Chrome
DevTools' Performance panel and 4× CPU throttling.

## Customising

- **Branding:** change the CSS variables at the top of `src/app/globals.css` (`--accent`, `--radius`,
  `--font-sans`, …). Per-embed accents use `data-accent`.
- **Lighting presets:** add a `.hdr` file to `public/hdri` and an entry to `src/lib/config/environments.ts`.
- **New option types or rules:** extend `optionSchema` in `src/lib/config/schema.ts`, then handle it in
  `selection.ts` (valid values), `price.ts`, `appearance.ts` (visual effect), `OptionGroup.tsx` (shopper UI)
  and `OptionsPanel.tsx` (admin UI). The unit tests in `tests/unit` show the expected behaviour.
- **Material properties:** add a field to `materialSpecSchema`, apply it in `src/lib/viewer/materials.ts`
  (browser) and `src/lib/ar/configured-glb.ts` (Android AR), and expose it in `MaterialFields.tsx`.
- **Cart integration:** handle `addToCart` on the host page, or replace the standalone dialog in
  `src/components/configurator/Configurator.tsx` with a call to your checkout.
- **Auth:** add OAuth providers in `src/auth.ts`; accounts are checked against the `users` table in
  `src/lib/auth/session.ts`.
- **Storage:** implement another driver next to `src/lib/storage/` (for example S3) and branch on
  `STORAGE_DRIVER` in `client-upload.ts`.

## Testing

```bash
npm run lint
npm run typecheck
npm test              # Vitest: schema, selection, pricing, share codes, appearance, AR baking, uploads, embed protocol
npm run test:e2e      # Playwright: builds into .next-e2e, resets TEST_DATABASE_URL, runs the flows below
```

End-to-end coverage: storefront options, price and URL state; share links; camera, hotspots, environment and
screenshot; the desktop AR QR; mobile layout; quote and AR APIs; a cross-origin host page driving the
embed through postMessage (including in-iframe Add to cart and accent theming); the Shopify-style store
demo; and the admin flow (login, upload a GLB, build parts from the mesh tree, add colour and swap options,
validation, save, publish, and the result on the public page).

The e2e database must contain `test` in its name; `tests/e2e/prepare-db.ts` refuses to wipe anything else.
CI (`.github/workflows/ci.yml`) runs lint, typecheck, unit tests, build and e2e against a Postgres service
container on every push to `main` and every pull request.

## Troubleshooting

- **"Invalid environment variables"**: run `npm run setup` (or copy `.env.example` to `.env` and set `AUTH_SECRET`).
- **Port 5437 in use**: change the host port in `docker-compose.yml` and in `DATABASE_URL`/`TEST_DATABASE_URL`.
- **Edited `products/*.json` but nothing changed**: run `npm run db:seed` again, then restart `npm run dev`
  (product reads are cached; admin saves invalidate the cache automatically).
- **A mesh doesn't react to an option**: check the name in the admin model tree. The editor lists names
  that are missing from the model.
- **AR button missing on a phone**: Quick Look needs Safari on iOS 12+; Scene Viewer needs Chrome with
  Google Play Services for AR.

## License

Commercial license — see [LICENSE.md](LICENSE.md). Not for redistribution or resale as source code. Third-party asset credits are in [CREDITS.md](CREDITS.md).
