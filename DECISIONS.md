# Decisions

Choices made where the brief left room, and why. Each one is easy to change; the relevant file is listed.

## Assets

- **Demo models are generated from code, not downloaded.** CC0 libraries rarely ship one model with
  interchangeable parts (three bases, three soles, three shades) and predictable mesh names. Building the
  chair, sneaker and lamp from three.js geometry (`scripts/models/`) gives exact mesh names for the configs,
  keeps every byte CC0 (dedicated by the kit author) and lets buyers see a complete raw → compressed
  pipeline. They are stylised rather than photoreal; swap in your own GLBs through the admin.
- **HDRIs are self-hosted 1k Poly Haven files** (CC0) instead of drei's CDN presets, so the viewer works
  offline, in CI and behind strict CSPs.
- **No icon set or web font.** Icons are hand-drawn inline SVGs and text uses the system font stack, so no
  extra licences need tracking.

## Product config

- **Prices are integers in minor units** (cents) with an ISO currency code. This avoids float drift; the
  admin edits major units and converts.
- **Everything targets "parts"**, named groups of mesh/node names. Material, colour and toggle options
  list parts; each swap choice lists the parts it shows. A part may reference a group node (for example
  `Shell` or a `Head` group) and applies to all its descendants.
- **A material choice replaces the surface; a colour option tints it.** Material choices build a fresh
  physical material from their spec (so "black lacquer" drops the oak texture), while colour options only
  change the colour of whatever surface is active. Options apply in list order, so put colour after
  material.
- **Mesh visibility rule:** a mesh referenced by any swap or toggle is hidden unless one of them shows it.
  Meshes not referenced by swaps/toggles keep the visibility authored in the GLB.
- **Ids are URL-safe slugs** (`[a-z0-9-]`) so share codes need no escaping. Labels can change freely; ids
  are generated once and kept stable so old links keep working.
- **No option rules/constraints** (for example "swivel base requires leather"). They are a common next
  step; add them to `src/lib/config/schema.ts` and check them in `selection.ts`.

## Sharing and pricing

- **Share code format:** `option.value_option.value`, custom colours as `*rrggbb`, toggles `1`/`0`
  (`src/lib/config/url-state.ts`). Readable, short, and survives `URLSearchParams` unescaped. Unknown or
  invalid entries fall back to defaults so old links never break the page.
- **The server is the price authority.** `GET /api/products/:slug/quote?c=` recomputes the price; the
  store demo re-quotes before adding to the cart. Never charge the total posted from the browser.

## Viewer

- **On-demand rendering** (`frameloop="demand"`): the GPU idles unless the camera, a material or a texture
  changes, which matters for battery life on phones.
- **Neutral tone mapping** (Khronos PBR Neutral) keeps swatch colours close to the rendered colour.
- **Lazy loading:** three.js, R3F and drei are split into a chunk that loads only when the viewer is about
  to be visible (IntersectionObserver). The standalone page loads it eagerly; embeds wait for visibility.
- **Screenshots** render one frame and read the canvas, instead of enabling `preserveDrawingBuffer`, which
  costs performance on every frame. Hotspot labels are HTML and are not part of the image. The background
  is transparent unless the HDRI background is enabled.

## AR

- **iOS** exports the configured scene to USDZ in the browser (three's USDZExporter) and opens AR Quick
  Look, so the shopper sees their exact configuration.
- **Android Scene Viewer** needs a public https URL, so `/api/ar/:slug?c=` bakes the configuration into a
  plain GLB on the server (hidden parts removed, materials applied, compression stripped for compatibility).
- **Desktop** shows a QR code of the share link rather than an AR button that cannot work.
- We implemented these flows directly rather than bundling `@google/model-viewer`, which ships its own
  copy of three.js (~1 MB) and cannot show configured variants in Scene Viewer.

## Embedding

- **Allowed origins come from one env var** (`EMBED_ALLOWED_ORIGINS`), applied both to the
  `frame-ancestors` CSP and to postMessage origin checks. Per-product allowlists are a straightforward
  extension if you host several brands.
- **The snippet is a dependency-free ~3 KB IIFE** bundled from TypeScript (`src/embed-sdk`) with esbuild on
  `predev`/`prebuild`, and git-ignored as a build artefact.
- **Commands wait for the viewer**: camera and screenshot commands sent before the lazy canvas mounts are
  held for up to 15 s instead of failing.

## Admin and auth

- **Auth.js v5 (`next-auth@5` beta) with email + password and JWT sessions.** It is the version that
  supports Next.js 16; there is no stable v5 release yet. Passwords use Node's built-in scrypt, so there is
  no native bcrypt dependency. OAuth providers can be added in `src/auth.ts`.
- **Every admin page, action and upload re-checks the session against the database** (`getAdmin()`); the
  proxy redirect is only an optimisation.
- **No self-service sign-up or roles.** All accounts are admins, created by the seed or
  `npm run admin:create`. Login rate limiting is not included; put the admin behind your platform's WAF
  or add a limiter (for example Upstash) to `src/app/admin/actions.ts`.
- **Uploads:** a `local` driver (disk + `/api/assets/*`) for development, CI and self-hosting, and a `blob`
  driver for Vercel, where browsers upload straight to Vercel Blob (no 4.5 MB function body limit). Files
  are identified by magic bytes, not by extension.
- **The admin does not compress uploads.** Compression is CPU-heavy for a serverless function; the editor
  accepts any GLB and the README points to `npm run models:import` for production assets.
- **Validation runs on both sides.** The editor validates live with the same zod schema and lists problems
  in plain words; server actions validate again before writing.

## Next.js

- **Cache Components are enabled** (the Next 16 default for new apps). Public product reads use
  `"use cache"` with tags; admin writes call `updateTag`, so a published edit is live on the next request.
  Pages read request data inside `<Suspense>` and build without a database.
- **E2E builds go to `.next-e2e`** (`NEXT_DIST_DIR`) so running the tests never breaks a dev server using
  `.next`.

## Design

- **Palette "Graphite & Iris".** Cool graphite neutrals with a single violet accent (`#5b4cff`), pill
  buttons, 16px card radius and soft layered shadows. All colours are CSS variables in
  `src/app/globals.css`; accent tints (`--accent-soft`, `--ring`) are derived with `color-mix`, so changing
  `--accent` recolours everything. Elements that override the accent carry `data-theme-scope` so the
  derived tints follow.
- **Light theme only.** A dark theme is a matter of overriding the tokens. Embeds accept `?accent=` to match
  a store's brand colour and pick a readable text colour automatically.
- **System font stack, no web font.** Popular UI fonts are OFL-licensed, and the kit only ships CC0/MIT
  assets. Add one with `next/font` and set `--font-sans` if your licence policy allows.
- **The store demo is fictional** ("Northwind") and deliberately styled as a different brand (warm
  neutrals, serif wordmark, black accent passed to the embed), to show the configurator adopting a host's look. It shows the
  integration pattern; the Liquid file in `examples/shopify/` is the real Shopify starting point.
