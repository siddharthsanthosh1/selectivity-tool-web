# Design notes: cyanoselect.org layout (Nov 2026)

Internal notes, not part of the site (`_redirects` returns 404 for this file).

## What we borrowed from apple.com (layout patterns only)

Studied: the homepage, `/macbook-air/`, `/airpods-pro/`. We copy **structure only**. No Apple fonts (SF Pro is licensed), images, icons or wording.

| Pattern | What Apple does | What CyanoSelect does |
|---|---|---|
| Global nav | One slim bar: logo, then a short list of products, then utilities. | One slim (60 px), sticky navy bar: drop logo · Selectivity Tool · Pond Simulator · Data · About · Outreach. Hamburger under 820 px. |
| Product sub-nav | Under the global nav: product name on the left, that product's pages on the right (Overview, Tech Specs, Compare), with Buy as a button. It sticks. | A light sticky bar under the global nav: "Selectivity Tool" or "Pond Simulator" on the left, its pages on the right (Tool / Simulator, How it works). The page you are on is underlined in green. On phones it scrolls sideways instead of wrapping. |
| Homepage tiles | Stacked full-width tiles, one per product, each with a big headline, a one-line tagline and a link pair ("Learn more", "Buy"). | A left-aligned hero (heading, one button, one text link) beside the ranking table, a one-line proof strip, then one section per product with a screenshot and a paper-style caption, alternating sides, then Outreach. |
| Short sections | One idea per section, a short tagline above a short paragraph, lots of space. Long topics get their own pages (Tech Specs, Compare). | Every page is about 3–4 laptop screens or less, except Outreach, which stays one long page with a sticky section bar of anchor links. Long topics are split into chapter pages with previous/next links. The equation pages fold each symbol table into a "What the symbols mean" toggle. |
| "Keep exploring" | Cards near the end of a product page pointing to related pages. | The chapter list and previous/next links at the end of each How it works page. |
| Footer | Sitemap columns with bold headings, then a small-print row. | The line "Treat the bloom. Spare the lake.", sitemap columns (Selectivity Tool, Pond Simulator, Project, Open source, Contact), then the colophon (with the header photograph credit on the home page). |

## Visual design (Dec 2026)

Tokens live at the top of `assets/site.css`; `assets/chrome.css` carries its own `--cs-` copies so it also works on the simulator page. The fonts are self-hosted: `npm i` then `node tools/copy-fonts.js` copies them from the `@fontsource` packages into `assets/fonts/` and writes `assets/fonts.css`.

- **Fonts:** one system on every page. Bricolage Grotesque 400 and 700 for headings (page titles 60 to 72px at 1440px, 36px on phones, never more than two lines; section headings 34 to 40px), IBM Plex Sans 400 and 500 for text and UI (17px, line-height 1.6), IBM Plex Mono 500 for every number in a table, result or metric and for the section labels.
- **Section labels:** every major section opens with a small mono label (12px, uppercase, 0.1em tracking, a green square first). Where there is one, the label carries a real number from the site, never an invented one.
- **Photo breaks:** the five algae photographs are full-bleed breaks about 40vh tall, one per page (home, Data, Why these three, How the Pond Simulator works, About), darkened, with one short line over each.
- **Motion:** transform and opacity only, inside prefers-reduced-motion: no-preference. Page heads stagger in on load; section headings rise once on scroll; images settle from 98%; photo breaks drift up to 40px with the scroll (CSS scroll timeline). Nothing is hidden unless the script that reveals it is running.
- **Colour:** seven, taken from the satellite hero: paper `#F7F6F1` (page), ink `#101D27` (text), muted `#4A5966` (secondary text, the greyed half of two-tone sentences), navy `#0B2E3F` (dark sections, buttons), green `#2F6B4F` (links, accents, good values), rust `#B06A1F` (warnings, worst-case values, caveat rules) and line `#DFDCD2` (hairlines, table borders). Anything else is a mix of those (`color-mix`), such as the middle depth step and rust darkened for small text. The simulator's data scales (dose ramp, toxin, oxygen, sky, bloom cells, sediment, land) keep their own sequential colours. No teal, mint, coral or purple.
- **Depth:** each page steps deeper as it scrolls, in at most three flat steps: paper sections, then `.sec-panel` (paper mixed with line), then navy with light text (`.sec-deep` and the footer). A page never steps back up. Hairline rules separate sections in the same step.
- **Emphasis:** say a thing once. A large statement (`.say`) has a dark first half and a greyed second half (`.dim`); grey is only used at large sizes for contrast.
- **Shape:** 14 px corners on cards, screenshots and photos; one soft shadow on product screenshots and the ranking tool; full pill only for the one button per page.
- **Caveats:** three on the whole site: one line under the ranking (Selectivity Tool), one line under the results (Pond Simulator), and the full paragraph at the bottom of the Data page.
- **Home hero:** the USGS satellite photograph (`images/hero/hero-water-1920.jpg`, `-1100.jpg` for phones), zoomed so the dark water sits behind the headline, under one flat navy wash (no gradient). Headline contrast was measured against the brightest pixel behind each line.
- **Motion:** only functional transitions (menu, tabs, ranking reorder). No scroll effects. The organization logo strip and the conference photo carousel keep their original behaviour.

## How the pages are built

- `tools/chrome.js` holds the global nav, both sub-navs, the chapter strip and the footer. It is the single copy.
- `tools/build-site.js` wraps each fragment in `tools/pages/` with that chrome and writes `<route>/index.html`. Run `node tools/build-site.js` after any edit.
- `tools/wrap-simulator.js` uses the same chrome for `/simulator/`.
