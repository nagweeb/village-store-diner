# The Village Store & Diner

A five-page website for a neighborhood store and diner in Keymar, Maryland.

This is an independent design concept. It is not the official website of the business, and it is set to `noindex, nofollow`. The name and photos belong to the business.

Preview: https://nagweeb.github.io/village-store-diner/

## What it is built with

[Astro](https://astro.build) builds plain HTML and CSS with a little TypeScript in the browser. There is no framework at runtime, no tracking, and no outside request until a visitor opens the live Google map. Fonts (Libre Caslon and Manrope) are served from the site itself.

| Page | File |
| --- | --- |
| Home | `src/pages/index.astro` |
| Menu | `src/pages/menu.astro` |
| Our story | `src/pages/our-story.astro` |
| The store | `src/pages/the-store.astro` |
| Visit us | `src/pages/visit.astro` |
| Not found | `src/pages/404.astro` |

## Run it

Needs Node 24.

```
npm install
npm run dev       # http://localhost:4321/village-store-diner/
npm test          # opening-hours logic and menu data
npm run build     # type check, then writes dist/
npm run preview
```

## Change things

**Menu and prices:** `src/data/menu.json`. Each item has a `price` in dollars. Set it to `null` to show "Call for price". Set `available` to `false` to hide an item. The three dishes on the home page are picked by `id` at the top of `src/pages/index.astro`, and their prices come from here. `verification` records where a price came from. Run `npm test` afterwards.

**Hours:** `src/data/business.json`, under `hours.week`. Times are 24-hour, and `null` means closed. For a holiday, add a line to `exceptions`:

```json
"exceptions": {
  "2027-07-04": null,
  "2027-09-06": { "open": "08:00", "close": "14:00" }
}
```

The open or closed indicator always uses Keymar time. On major holidays with no exception listed, it asks people to call instead of guessing. Set `confirmed` to `false` to turn the indicator off.

**Phone, address and links:** the same file. Every page reads from it.

**Photos:** replace a file in `src/assets/photos`, keeping its name. The build makes the smaller sizes and modern formats. Update the `alt` text where the photo is used. Food is in warm color on a dark counter and the building is in a brown-toned black and white, so treat new photos the same way. `hero.jpg` is the wide home page photo and `hero-tall.jpg` is the phone crop.

**Wordmark and icons:** drawn by `scripts/make-brand.mjs` from Libre Caslon. Run `node scripts/make-brand.mjs` to rebuild `src/data/brand.json`, the icons and the social image.

**Colors and type:** the variables at the top of `src/styles/global.css`.

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes to GitHub Pages.

To launch on another domain, edit the three values at the top of that file:

| Value | Preview | Launch |
| --- | --- | --- |
| `SITE_URL` | `https://nagweeb.github.io` | the new domain |
| `BASE_PATH` | `/village-store-diner` | `/` |
| `INDEXABLE` | `'false'` | `'true'` |

`INDEXABLE: 'true'` removes the noindex tag, adds canonical links and turns on the restaurant data for search engines in `src/lib/schema.ts`. Leave it off until the business has approved the site. At launch, also remove the concept notices in `src/components/Header.astro` and `src/components/Footer.astro`.
