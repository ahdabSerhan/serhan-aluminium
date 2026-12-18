# Serhan Aluminium

Website for an aluminium and glass workshop: a scroll-driven photo home page, a 3D
door and window designer with a "see it on your wall" photo mode, and a proposal builder.
Hebrew and English, right-to-left aware.

## Run it locally

Requires Node.js 18 or newer.

```bash
npm install
npm run dev
```

Open the address Vite prints (normally http://localhost:5173).
To try it on a phone on the same Wi-Fi: `npm run dev -- --host`.

## Other commands

| Command | What it does |
| --- | --- |
| `npm run build` | Type-checks and builds the production site into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run build:preview` | Packs the site into one HTML file in `dist-preview/` |

## Deploy to Google Cloud

Requires the `gcloud` CLI, signed in to an account with access to the project.

```bash
./deploy.sh
```

It builds the Docker image with Cloud Build, pushes it to Artifact Registry and
deploys it to Cloud Run (`serhan-aluminium`, region `me-west1`), then prints the
site address. The site is public, like the Betak one.

Every push to `main` also deploys automatically through the Cloud Build trigger
`serhan-aluminium-deploy`.

### Custom domain (alumserhan.co.il)

```bash
./domain.sh
```

Cloud Run domain mappings are not available in `me-west1`, so the script puts a
global HTTPS load balancer with a Google-managed certificate in front of the
service and prints the IP address for the domain's `A` records (`@` and `www`).
It is safe to run again.

DNS for the domain lives in Google Cloud DNS (zone `alumserhan-co-il`):

```bash
./dns.sh
```

It points `@` and `www` at the load balancer, copies the current mail records
(MX, SPF, DMARC, DKIM, mail hosts) from the old name server, and prints the
Google name servers to set at the domain's registrar.

## Things to fill in

| File | What |
| --- | --- |
| `src/config/prices.ts` | Price per m² for each type, glass and colour surcharges |
| `src/config/business.ts` | WhatsApp number that receives proposals |
| `src/config/options.ts` | Frame colours, glass types, size limits per product |
| `src/i18n.ts` | All Hebrew and English text |
| `src/assets/` | Project photos shown in the gallery |

## The window on the customer's wall

In the designer's "On my wall" view the customer uploads a photo, drags four
corner dots onto the opening, then types the opening's width and height (checked
against the product's range). The chosen window is drawn in perspective in the
opening and can be shown open or closed, viewed in 3D, or added to the proposal.

### Measuring from the photo

Instead of typing the size, the customer can tape an A4 sheet flat on the
opening before taking the photo. In step 2 they tap the sheet; `findSheet.ts`
grows the light region under the tap and takes its four corners, and the photo
zooms in so the corners can be corrected by hand.

`measureOpening` in `wallGeometry.ts` then works out the size. The opening is a
rectangle, so its four corners undo the perspective; the sheet's known size
(297 × 210 mm) gives the scale. The accuracy shown (±cm) is how far the result
moves when any marked corner is off by 1.5 screen pixels. The final size is
still checked on site before production.

## Klil series

`src/config/options.ts` lists the Klil systems the designer offers (Bauhaus
7600, ZEROLINE L 7400, Bauhaus 5600) with their per-sash size limits, taken
from Klil's published recommendations, and the Klil colour codes. Exact profile
drawings are in Klil's professional catalogue at system.klil.co.il, which needs
a dealer login.

## Motion

- Smooth scrolling: [Lenis](https://github.com/darkroomengineering/lenis), driven by
  GSAP's ticker so ScrollTrigger stays in step (`src/smoothScroll.ts`). It is off for
  visitors who ask their device for reduced motion.
- Animations: [GSAP](https://gsap.com) with ScrollTrigger and SplitText.
- Components from [React Bits](https://reactbits.dev) in `src/components/reactbits/`:
  SplitText, ScrollReveal, AnimatedContent, SpotlightCard, GlareHover and Magnet.
  They are used under the React Bits licence in `src/components/reactbits/LICENSE.md`
  (MIT with the Commons Clause: fine in this website, not to be resold as components).

## Profiles and handles

The frames are built from profile cross-sections in `src/config/profiles.ts`,
extruded along each side, so they resize to any measurement. To show a real
Klil profile, trace its catalogue drawing into the same 0..1 points.

Handles are built in. To use a modelled handle instead, put the `.glb` file in
`public/models/` and set its path in `src/config/hardware.ts`.

## How it is organised

```
src/
  App.tsx              views and address-bar routing
  store.ts             app state (zustand) and animation state
  pricing.ts           price calculation
  share.ts             proposal <-> link encoding
  config/              options, prices, business details
  three/
    layout.ts          turns a design into part positions (metres)
    Opening.tsx        frame, panels, dragging
    Room.tsx           wall with the opening, floor, terrace
    Scene.tsx          designer canvas, lights, camera
    AnatomyScene.tsx   home page exploded-view door
    ShowroomScene.tsx  home page showroom with four draggable exhibits
  components/          designer panel, wall view, proposal, home
```

## Views

The address bar selects the view: `#home`, `#designer` (the product page; `#proposal` scrolls to its proposal).
A proposal link looks like `#p-sd-320-240-2-0-0-0-0-1` and carries the items
themselves, so it opens on any device without a server.

## Not included yet

- Online payment or deposit (needs a payment provider account).
- Server storage: prices entered in the on-page price list stay on that device.
  Prices set in `src/config/prices.ts` are shown to everyone.
- Real Klil profile geometry: frames are simplified shapes.
