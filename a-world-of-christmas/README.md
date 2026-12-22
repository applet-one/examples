# A World of Christmas

[Open the live app](https://world-christmas.applet.works)

A full-screen Three.js Christmas square. Visit Rockefeller Center, Trafalgar Square, or Pariser Platz at the Brandenburg Gate. The scene starts illuminated. Turn off the lights, then choose **Light up Christmas** to replay the ceremony.

## Run locally

Use Node.js 22.12+ and a browser with WebGL 2 enabled.

```sh
npm ci
npm run dev
```

`npm run build` type-checks the app and creates a static site in `dist/`. Run `npm run preview` to serve the build locally. No backend or external asset service is needed.

## Deploy to Applet

With the Applet CLI installed and signed in, run:

```sh
npm ci
npm run build:applet
applet deploy
```

The build bundles the static site into a stateless Worker. This example sets `access` to `public` in `applet.jsonc`; change it to `private` before deploying if you don’t want to publish a public site. Use a unique `name` in `wrangler.jsonc` if you’re deploying a separate copy in the same workspace.

## Explore

- Drag to orbit, scroll or pinch to zoom, double click or use the reset button to return. With the canvas focused, use the arrow keys, `+`, `-`, and `Home`.
- Pick a city, snow intensity, or tree palette. Snow, decorations and lighting persist when traveling between cities.
- Click the star, snowman, or presents. Reduced motion disables idle rotation and skater movement and shortens the ceremony.

## Rockefeller Center

New York features a hand-built, stylized 30 Rockefeller Plaza with stepped Art Deco façades, flanking buildings, a gilded Prometheus, and a recessed skating rink. These are generated locally in Three.js, not streamed from a map service.

## Berlin buildings

Pariser Platz uses locally bundled building footprints, heights, and roof shapes from [Berlin’s LoD2 dataset](https://gdi.berlin.de/data/a_lod2/atom/) ([Datenlizenz Deutschland – Zero 2.0](https://www.govdata.de/dl-de/zero-2-0)). The façades and windows are stylized; the Brandenburg Gate remains hand-built in Three.js. No network service is used to render the buildings.

The generated `public/models/pariser-platz.glb` is already included. To rebuild it, download the [west](https://gdi.berlin.de/data/a_lod2/atom/LoD2_389_5819.zip) and [east](https://gdi.berlin.de/data/a_lod2/atom/LoD2_390_5819.zip) source ZIPs and run from this directory after `npm ci`:

```sh
python3 tools/pariser-platz-surfaces.py LoD2_389_5819.zip LoD2_390_5819.zip | node tools/build-pariser-platz.mjs
```

This selects buildings around the square, translates the survey to a local scene origin, and adds simplified window geometry. Blender is not required.

## Verification

`npm test` runs the Playwright browser checks using local Google Chrome. Alternatively, run `npx playwright install chromium` and `CHROME_CHANNEL=chromium npm test`.
