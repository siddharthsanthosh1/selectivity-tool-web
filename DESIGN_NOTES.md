# Design notes: cyanoselect.org layout (Nov 2026)

Internal notes, not part of the site (`_redirects` returns 404 for this file).

## What we borrowed from apple.com (layout patterns only)

Studied: the homepage, `/macbook-air/`, `/airpods-pro/`. We copy **structure only**. No Apple fonts (SF Pro is licensed), images, icons or wording.

| Pattern | What Apple does | What CyanoSelect does |
|---|---|---|
| Global nav | One slim bar: logo, then a short list of products, then utilities. | One slim (48 px), sticky teal bar: drop logo · Selectivity Tool · Pond Simulator · Data · About · Outreach. Hamburger under 820 px. |
| Product sub-nav | Under the global nav: product name on the left, that product's pages on the right (Overview, Tech Specs, Compare), with Buy as a button. It sticks. | A light sticky bar under the global nav: "Selectivity Tool" or "Pond Simulator" on the left, its pages on the right (Tool / Simulator, How it works). The page you are on is underlined in teal. On phones it scrolls sideways instead of wrapping. |
| Homepage tiles | Stacked full-width tiles, one per product, each with a big headline, a one-line tagline and a link pair ("Learn more", "Buy"). | A left-aligned hero (heading, one button, one text link) beside the ranking table, a one-line proof strip, then one section per product with a screenshot and a paper-style caption, alternating sides, then Outreach. |
| Short sections | One idea per section, a short tagline above a short paragraph, lots of space. Long topics get their own pages (Tech Specs, Compare). | Every page is about 3–4 laptop screens or less, except Outreach, which stays one long page with a sticky section bar of anchor links. Long topics are split into chapter pages with previous/next links. The equation pages fold each symbol table into a "What the symbols mean" toggle. |
| "Keep exploring" | Cards near the end of a product page pointing to related pages. | The chapter list and previous/next links at the end of each How it works page. |
| Footer | Sitemap columns with bold headings, then a small-print row. | Sitemap columns (Selectivity Tool, Pond Simulator, Project, Open source, Contact), then the disclaimer, then the colophon. |

## Visual design (late Nov 2026)

Tokens live in `assets/tokens.css`, loaded first on every page including the simulator.

- **Fonts:** Public Sans for all UI, headings and body text (headings 700, body 400; each heading step at least 1.25x the next). Source Serif 4 for body text on the How it works chapters only. IBM Plex Mono with tabular figures for numbers, units, doses, indices, simulator readouts and figure captions. All from Google Fonts.
- **Colour:** one brand teal, `#0A4F54` (the logo square), for links, buttons, nav and footer. Ink `#14201E`, white page, panels `#F3F6F5`, rules `#D5DEDC`. Meaning-only colours: algae green `#5E7F2D` for the bloom/target in data views, amber `#9A6200` for caveats and estimates, red `#B42318` for an SI below 1 or an exceedance. No gradients. Every text/background pair is at least 4.5:1 (values in tokens.css).
- **Shape:** 4 px radius for buttons, inputs, tables and tags; 8 px for photos and screenshots. The only full pill is the "Predicted" tag in the ranking. No shadows, except the organization logo strip, which is kept as it was.
- **Space:** a 24 px unit (the body line height) and its 12 px half step; section spacing varies with the content.
- **Motion:** only functional transitions (menu, tabs, ranking reorder) at 150 ms or less. The organization logo strip and the conference photo carousel keep their original behaviour.
- **Tables:** journal style (heavy top and bottom rules, light row rules). Ranking caveats are footnote marks (†, ‡) with the notes under the table.

## How the pages are built

- `tools/chrome.js` holds the global nav, both sub-navs, the chapter strip and the footer. It is the single copy.
- `tools/build-site.js` wraps each fragment in `tools/pages/` with that chrome and writes `<route>/index.html`. Run `node tools/build-site.js` after any edit.
- `tools/wrap-simulator.js` uses the same chrome for `/simulator/`.
