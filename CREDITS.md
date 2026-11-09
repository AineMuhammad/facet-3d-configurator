# Credits

Every third-party asset bundled with this kit, with its source and license. Code dependencies are
listed in `package.json` and keep their own licenses (see each package's `LICENSE` in `node_modules`).

## 3D models and textures

| Asset | Files | Source | License |
| --- | --- | --- | --- |
| Aurora Lounge Chair model | `public/models/aurora-chair.glb` | Generated procedurally by this kit (`scripts/models/chair.ts`) | CC0 1.0, dedicated to the public domain by the kit author |
| Stride Runner sneaker model | `public/models/stride-sneaker.glb` | Generated procedurally by this kit (`scripts/models/sneaker.ts`) | CC0 1.0, dedicated to the public domain by the kit author |
| Halo Desk Lamp model | `public/models/halo-lamp.glb` | Generated procedurally by this kit (`scripts/models/lamp.ts`) | CC0 1.0, dedicated to the public domain by the kit author |
| Oak, bouclé and knit textures | `public/textures/*.png` (also embedded in the GLBs) | Generated procedurally by this kit (`scripts/models/textures.ts`) | CC0 1.0, dedicated to the public domain by the kit author |

The models and textures are built from code with three.js geometry and written with glTF-Transform, so
you can regenerate or change them with `npm run models:build`.

## HDRI environments (Poly Haven, CC0)

All downloaded at 1k resolution from [Poly Haven](https://polyhaven.com), which publishes every asset under
[CC0 1.0](https://polyhaven.com/license).

| Preset | File | Original asset | Author(s) |
| --- | --- | --- | --- |
| Studio | `public/hdri/studio.hdr` | [Studio Small 09](https://polyhaven.com/a/studio_small_09) | Sergej Majboroda |
| Warm studio | `public/hdri/warm-studio.hdr` | [Brown Photostudio 02](https://polyhaven.com/a/brown_photostudio_02) | Sergej Majboroda |
| Daylight | `public/hdri/daylight.hdr` | [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) | Greg Zaal, Jarod Guest |
| Sunset | `public/hdri/sunset.hdr` | [Venice Sunset](https://polyhaven.com/a/venice_sunset) | Greg Zaal |

## Decoders

| Asset | Files | Source | License |
| --- | --- | --- | --- |
| Draco glTF decoder | `public/draco/*` | Copied from `three/examples/jsm/libs/draco/gltf` (Google Draco) | Apache-2.0 (a code library, not a media asset) |

## Fonts and icons

- Fonts: none bundled. The UI uses the operating system's font stack.
- Icons: drawn for this kit in `src/components/ui/icons.tsx`; covered by the kit's own license.
