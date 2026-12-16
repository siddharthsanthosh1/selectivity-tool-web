#!/usr/bin/env node
// Builds every content page of cyanoselect.org from the fragments in tools/pages/, wrapping each in
// the shared header, product sub-nav, chapter links and footer from tools/chrome.js, then writes sitemap.xml.
//
//   node tools/build-site.js
//
// The simulator page (/simulator/) is built separately:
//   cd simulator && node tools/build-page.js && cd .. && node tools/wrap-simulator.js
//
// In a fragment, <!--CHAPTERS--> and <!--PAGER--> are replaced by the chapter list and the
// previous/next links. Output files are committed; Netlify serves them as they are (no build step).
'use strict';
const fs = require('fs'), path = require('path');
const C = require('./chrome');
const ROOT = path.join(__dirname, '..');
const SITE = 'https://cyanoselect.org';
// One 1200x630 screenshot per main section, taken from that section's own page (images/og/).
const OG = {
  home: ['home.png', 'The CyanoSelect home page: the heading "Algae bloom treatments, ranked by their risk to the rest of the pond" beside the ranking table.'],
  selectivity: ['selectivity.png', 'The Selectivity Tool ranking: copper sulfate plus diquat dibromide first at min-SI 6.24, with footnote marks for each caveat.'],
  simulator: ['simulator.png', 'The Pond Simulator with the 1-acre example pond: the form beside the map from above, right after a hydrogen peroxide spray.'],
  data: ['data.png', 'The CyanoSelect data page: 15 of 52 target values exist, with the data gap table for 13 treatments and 4 cyanobacteria.'],
  about: ['about.png', 'The CyanoSelect About page with the photo of Arjun Pendharkar and Siddharth Santhosh at the Cary/Apex Water Treatment Facility.'],
  publications: ['publications.png', 'The CyanoSelect publications page: the LakeLine Fall 2026 citation and cover.'],
  outreach: ['outreach.png', 'The CyanoSelect outreach page: the Fall 2026 timeline and the Cary/Apex Water Treatment Facility visit.'],
};
const FONTS = 'family=IBM+Plex+Mono:wght@400;500&family=Public+Sans:ital,wght@0,400;0,600;0,700;1,400';
// Source Serif 4 is only for the long-form How it works chapters.
const FONTS_SERIF = '&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400';

const KATEX_CSS = '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" integrity="sha384-nB0miv6/jRmo5UMMR1wu3Gz6NLsoTkbqJghGIsx//Rlm+ZU03BU6SQNC66uf4l5+" crossorigin="anonymous">';
const KATEX_JS = `<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js" integrity="sha384-7zkQWkzuo3B5mTepMUcHkMB5jZaolc2xDwL6VFqjFALcbeS9Ggm/Yr2r3Dy4lfFg" crossorigin="anonymous"></script>
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js" integrity="sha384-43gviWU0YVjaDtb/GhzOouOXtZMP/7XUzwPTstBeZFe/+rCMvRwr4yROQP43s0Xk" crossorigin="anonymous"
  onload="renderMathInElement(document.getElementById('main'),{delimiters:[{left:'\\\\[',right:'\\\\]',display:true},{left:'\\\\(',right:'\\\\)',display:false}],throwOnError:false})"></script>`;

const S = '/selectivity/how-it-works/', M = '/simulator/how-it-works/';

// Structured data (schema.org JSON-LD). Every value here is already stated on the page it describes.
const AUTHORS = [{ '@type': 'Person', name: 'Arjun Pendharkar' }, { '@type': 'Person', name: 'Siddharth Santhosh' }];
const LD = {
  home: { '@context': 'https://schema.org', '@type': 'WebSite', name: 'CyanoSelect', url: SITE + '/' },
  selectivity: { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'CyanoSelect Selectivity Tool',
    description: 'Ranks copper sulfate, hydrogen peroxide, diquat dibromide and their predicted pairs against Microcystis aeruginosa by their predicted risk to green algae, water fleas (Daphnia) and fish, computed in the browser from published lab data.',
    url: SITE + '/selectivity/', applicationCategory: 'ScientificApplication', operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, author: AUTHORS },
  data: { '@context': 'https://schema.org', '@type': 'Dataset', name: 'CyanoSelect dataset',
    description: 'The published lab tests behind every CyanoSelect ranking and simulator effect level: one row per treatment and bloom genus, with each value\u2019s endpoint and source, and a README sheet.',
    url: SITE + '/data/', identifier: 'https://doi.org/10.5281/zenodo.22135606', creator: AUTHORS,
    license: 'https://opensource.org/licenses/MIT', isAccessibleForFree: true,
    keywords: ['algae bloom', 'cyanobacteria', 'algaecide', 'copper sulfate', 'hydrogen peroxide', 'diquat', 'EC50', 'Microcystis', 'green algae', 'Daphnia', 'fish'],
    distribution: { '@type': 'DataDownload', encodingFormat: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', contentUrl: SITE + '/data/cyanoselect-dataset-2026-11-01.xlsx' } },
  publications: { '@context': 'https://schema.org', '@graph': [
    { '@type': 'ScholarlyArticle', headline: 'What Else Does the Treatment Hit? Ranking Algal Bloom Treatments by Selectivity',
      url: SITE + '/publications/#lakeline', author: [AUTHORS[1], AUTHORS[0]], datePublished: '2026',
      isPartOf: { '@type': 'Periodical', name: 'LakeLine' }, publisher: { '@type': 'Organization', name: 'North American Lake Management Society' },
      pagination: '34-37', pageStart: '34', pageEnd: '37' },
    { '@type': 'ScholarlyArticle', headline: 'Helping Choose a Pond Treatment With the Whole Pond in Mind',
      url: SITE + '/publications/#carolinas-green', author: [AUTHORS[1], AUTHORS[0]], datePublished: '2026-11',
      isPartOf: { '@type': 'Periodical', name: 'Carolinas Green' }, publisher: { '@type': 'Organization', name: 'Carolinas Golf Course Superintendents Association' },
      pagination: '36', pageStart: '36', pageEnd: '36' },
  ] },
};
// JSON-LD is written inside <script>, so "<" is escaped to keep "</script>" out of it.
const jsonld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>\n`;

// Old anchors (from the single-page site before Nov 2026, and from the Nov 8 layout) that now live on
// another page. A page only forwards hashes it doesn't have itself.
const FWD_HOME = {
  overview: S + 'why/', problem: S + 'why/#problem', how: S, who: S + 'why/#who',
  results: '/selectivity/', try: '/selectivity/', sources: '/data/sources/', limits: S + 'limits/',
  visit: '/outreach/#plant', nclms: '/outreach/#conference', contact: '/about/contact/', next: S + 'limits/#next',
  reach: '/about/contact/', cite: '/about/contact/#cite',
};
const FWD_ABOUT = {
  who: S + 'why/#who', 'who-sec': S + 'why/#who', visit: '/outreach/#plant', nclms: '/outreach/#conference', next: S + 'limits/#next',
  contact: '/about/contact/', reach: '/about/contact/', links: '/about/contact/#links', cite: '/about/contact/#cite',
};
const FWD_SELECTIVITY = { limits: S + 'limits/', 'limits-sec': S + 'limits/', results: '/selectivity/' };
const FWD_SEL_HIW = { worked: S + 'example/', example: S + 'example/', 'r-example': S + 'example/#r-example' };
// Earlier names for the plant-visit and conference sections.
const FWD_OUTREACH = { visit: '#plant', nclms: '#conference' };
const FWD_DATA = { sources: '/data/sources/', 'sources-sec': '/data/sources/' };
// Old /how-it-works/ (Nov 8 layout) is redirected here by _redirects; its anchors go to the chapters.
const FWD_SIM_HIW = {
  problem: S + 'why/#problem', ranking: S, how: S, 'r-si': S + 'math/#r-si', 'r-min': S + 'math/#r-min',
  'r-bliss': S + 'math/#r-bliss', 'r-example': S + 'example/#r-example', example: M + 'example/',
  'm-bowl': M + 'water/#m-bowl', 'm-light': M + 'water/#m-light', 'm-heat': M + 'water/#m-heat',
  'm-mixed': M + 'water/#m-mixed', 'm-k': M + 'water/#m-k',
  'm-counter': M + 'currents/#m-counter', 'm-tilt': M + 'currents/#m-tilt', 'm-swirl': M + 'currents/#m-swirl',
  'm-h2o2': M + 'treatment/#m-h2o2', 'm-flum': M + 'treatment/#m-flum', 'm-diquat': M + 'treatment/#m-diquat', 'm-copper': M + 'treatment/#m-copper',
  'm-rise': M + 'bloom/#m-rise', 'm-walk': M + 'bloom/#m-walk', 'm-guts': M + 'bloom/#m-guts', 'm-toxin': M + 'bloom/#m-toxin', 'm-oxygen': M + 'bloom/#m-oxygen',
  'm-runs': M + 'checks/#m-runs', limits: M + 'checks/#limits', checked: M + 'checks/#checked',
};

const PAGES = [
  { src: 'home.html', ld: LD.home, path: '/', section: 'home', fullTitle: "CyanoSelect: algae bloom treatments ranked by their risk",
    desc: "Free, open-source tool that ranks algaecides for cyanobacteria blooms by risk to green algae, Daphnia and fish, and simulates a treatment in your pond.", fwd: FWD_HOME },

  { src: 'selectivity.html', ld: LD.selectivity, path: '/selectivity/', section: 'selectivity', sub: 'tool', fullTitle: "Algaecides ranked against Microcystis | CyanoSelect",
    desc: "Copper sulfate, hydrogen peroxide, diquat and their pairs, ranked against Microcystis cyanobacteria by predicted risk to green algae, Daphnia and fish.",
    scripts: ['/assets/rank.js'], fwd: FWD_SELECTIVITY },
  { src: 'selectivity-hiw.html', path: S, section: 'selectivity', sub: 'hiw', chapter: true, fullTitle: "How the algaecide selectivity ranking works | CyanoSelect",
    desc: "How CyanoSelect scores algae bloom treatments: the selectivity index, ranking by the weakest margin, Bliss pairs, and the gap in cyanobacteria data.", fwd: FWD_SEL_HIW },
  { src: 'selectivity-example.html', path: S + 'example/', section: 'selectivity', sub: 'hiw', chapter: true, katex: true, fullTitle: "Worked example: diquat against Microcystis | CyanoSelect",
    desc: "Diquat against Microcystis, start to finish: the published EC50s, the three selectivity indices (4.9, 18.4 and 497) and where diquat ranks." },
  { src: 'selectivity-why.html', path: S + 'why/', section: 'selectivity', sub: 'hiw', chapter: true, fullTitle: "Why green algae, Daphnia and fish | CyanoSelect",
    desc: "Why CyanoSelect scores every algae bloom treatment against a green alga, a water flea (Daphnia) and a fish, and who the ranking is for." },
  { src: 'selectivity-math.html', path: S + 'math/', section: 'selectivity', sub: 'hiw', chapter: true, katex: true, fullTitle: "Selectivity index math: min-SI, Hill, Bliss | CyanoSelect",
    desc: "The selectivity index, the weakest-margin rule, Hill curves, Bliss independence and equipotent mixing behind the CyanoSelect algaecide ranking." },
  { src: 'selectivity-limits.html', path: S + 'limits/', section: 'selectivity', sub: 'hiw', chapter: true, fullTitle: "Limits of the ranking and planned lab tests | CyanoSelect",
    desc: "What the CyanoSelect algaecide ranking does not tell you, and the planned lab tests of copper, hydrogen peroxide and diquat on green algae and Daphnia." },

  { src: 'simulator-hiw.html', path: M, section: 'simulator', sub: 'hiw', chapter: true, fullTitle: "How the Pond Simulator works | CyanoSelect",
    desc: "How the CyanoSelect Pond Simulator follows one algaecide treatment through a pond for 14 days: what it predicts, what you need and a worked example.", fwd: FWD_SIM_HIW },
  { src: 'simulator-example.html', path: M + 'example/', section: 'simulator', sub: 'hiw', chapter: true, fullTitle: "Simulator example: hydrogen peroxide, 3 mg/L | CyanoSelect",
    desc: "The Pond Simulator's example: 1 acre, a heavy Microcystis bloom and hydrogen peroxide at 3 mg/L, with the predicted knock-down, toxin and oxygen." },
  { src: 'simulator-water.html', path: M + 'water/', section: 'simulator', sub: 'hiw', chapter: true, katex: true, fullTitle: "Pond shape, light, heat and mixing | CyanoSelect",
    desc: "Pond shape, light with depth, the heat budget, the mixed layer and eddy diffusivity in the CyanoSelect Pond Simulator." },
  { src: 'simulator-currents.html', path: M + 'currents/', section: 'simulator', sub: 'hiw', chapter: true, katex: true, fullTitle: "Wind counterflow, thermocline tilt and swirl | CyanoSelect",
    desc: "How the wind moves the water in a pond: the counterflow, the tilted thermocline and the slow swirl, as modeled by the CyanoSelect Pond Simulator." },
  { src: 'simulator-treatment.html', path: M + 'treatment/', section: 'simulator', sub: 'hiw', chapter: true, katex: true, fullTitle: "How algaecides spread and break down | CyanoSelect",
    desc: "How hydrogen peroxide, flumioxazin, diquat and copper spread and break down in a pond, as modeled by the CyanoSelect Pond Simulator." },
  { src: 'simulator-bloom.html', path: M + 'bloom/', section: 'simulator', sub: 'hiw', chapter: true, katex: true, fullTitle: "Bloom model: colony rise, toxin and oxygen | CyanoSelect",
    desc: "Colony rise and random walk, the damage model and knock-down, toxin release and oxygen during an algae bloom in the CyanoSelect Pond Simulator." },
  { src: 'simulator-checks.html', path: M + 'checks/', section: 'simulator', sub: 'hiw', chapter: true, katex: true, fullTitle: "Pond Simulator checks: 200 runs and 284 tests | CyanoSelect",
    desc: "The 200 uncertainty runs, the 284 automated tests that check the CyanoSelect Pond Simulator, and what it doesn't do yet." },

  // Publications reuses the Outreach lightbox (assets/outreach.js) for the article pages.
  { src: 'publications.html', ld: LD.publications, path: '/publications/', section: 'publications', sub: 'lakeline', fullTitle: "Publications: LakeLine and Carolinas Green | CyanoSelect",
    desc: "Our articles on choosing algae bloom treatments that spare the rest of the pond, in LakeLine (Fall 2026) and Carolinas Green (Nov–Dec 2026).",
    scripts: ['/assets/outreach.js'] },
  // Outreach is one long page on purpose (the 3–4 screen limit does not apply); its section bar links to anchors.
  { src: 'outreach.html', path: '/outreach/', section: 'outreach', sub: 'overview', fullTitle: "Outreach: Cary/Apex plant and Greensboro talk | CyanoSelect",
    desc: "The Cary/Apex Water Treatment Facility visit, the North Carolina Lake Management Society Fall Workshop talk, and expert review of CyanoSelect.",
    scripts: ['/assets/outreach.js'], fwd: FWD_OUTREACH },
  { src: 'data.html', ld: LD.data, path: '/data/', section: 'data', sub: 'dataset', fullTitle: "Algaecide toxicity dataset | CyanoSelect",
    desc: "Download the dataset of published lab tests behind every CyanoSelect score: algaecide EC50s for cyanobacteria, green algae, Daphnia and fish.", fwd: FWD_DATA },
  { src: 'data-sources.html', path: '/data/sources/', section: 'data', sub: 'sources', fullTitle: "Sources: published EC50 values per score | CyanoSelect",
    desc: "The published EC50 values behind each CyanoSelect score for copper sulfate, hydrogen peroxide and diquat, with their studies and test lengths." },
  { src: 'about.html', path: '/about/', section: 'about', sub: 'about', fullTitle: "About: Arjun Pendharkar, Siddharth Santhosh | CyanoSelect",
    desc: "Built by Arjun Pendharkar and Siddharth Santhosh at Green Level High School in Cary, NC. It started with dogs falling ill after swimming at Jordan Lake.", fwd: FWD_ABOUT },
  { src: 'about-contact.html', path: '/about/contact/', section: 'about', sub: 'contact', fullTitle: "Contact the authors and cite the tool | CyanoSelect",
    desc: "Tell us where the CyanoSelect ranking is wrong, email the authors, find the code and data on GitHub and Zenodo, and cite Selectivity Tool v1.1.0." },

  { src: '404.html', out: '404.html', path: '/404.html', section: '', fullTitle: 'Page not found | CyanoSelect', noindex: true,
    desc: 'That page is not on cyanoselect.org.' },
];

function forwarder(map) {
  if (!map) return '';
  return `<script>
/* Old links to sections that moved to another page go there. */
(function(){
  var map = ${JSON.stringify(map)};
  var h = location.hash.slice(1);
  if (h && map[h]) location.replace(map[h]);
})();
</script>
`;
}

function head(p) {
  const title = p.fullTitle;
  const url = SITE + p.path;
  const [ogFile, ogAlt] = OG[p.section] || OG.home;
  const ogImage = SITE + '/images/og/' + ogFile;
  const d = C.esc(p.desc), t = C.esc(title);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t}</title>
<meta name="description" content="${d}">
${p.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta property="og:type" content="website">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
${p.noindex ? '' : `<meta property="og:url" content="${url}">\n`}<meta property="og:site_name" content="CyanoSelect">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${C.esc(ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${t}">
<meta name="twitter:description" content="${d}">
<meta name="twitter:image" content="${ogImage}">
<meta name="theme-color" content="#0A4F54">
<link rel="icon" href="${C.FAVICON}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?${FONTS}${p.chapter ? FONTS_SERIF : ''}&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/tokens.css">
<link rel="stylesheet" href="/assets/chrome.css">
<link rel="stylesheet" href="/assets/site.css">
${p.katex ? KATEX_CSS + '\n' : ''}${p.ld ? jsonld(p.ld) : ''}${forwarder(p.fwd)}</head>`;
}

function build(p) {
  let body = fs.readFileSync(path.join(__dirname, 'pages', p.src), 'utf8').trim();
  const product = C.PRODUCTS[p.section] ? p.section : null;
  if (p.chapter) {
    body = body.replace('<!--CHAPTERS-->', C.chapterStrip(product, p.path)).replace('<!--PAGER-->', C.chapterPager(product, p.path));
  }
  if (/<!--(CHAPTERS|PAGER)-->/.test(body)) throw new Error(p.src + ': unreplaced placeholder');
  const scripts = ['/assets/site.js', ...(p.scripts || [])].map(s => `<script src="${s}"></script>`).join('\n');
  const html = `${head(p)}
<body class="${[p.section && 'pg-' + p.section, p.chapter && 'longform-page'].filter(Boolean).join(' ')}">

${C.globalNav(p.section)}
${product ? C.subNav(product, p.sub, p.path) + '\n' : ''}
<main id="main">
${body}
</main>

${C.footer()}

${scripts}
${p.katex ? KATEX_JS + '\n' : ''}${C.GOATCOUNTER}
</body>
</html>
`;
  const out = path.join(ROOT, p.out || path.join(p.path, 'index.html'));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  return path.relative(ROOT, out);
}

// sitemap.xml: every indexable page, including /simulator/ (built by tools/wrap-simulator.js). lastmod is the
// date of the last commit that changed the page's output file, or today when that file has uncommitted changes.
function lastmod(file) {
  const { execFileSync } = require('child_process');
  const git = args => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
  const changed = git(['status', '--porcelain', '--', file]);
  return (!changed && git(['log', '-1', '--format=%cs', '--', file])) || new Date().toISOString().slice(0, 10);
}
function sitemap() {
  const pages = PAGES.filter(p => !p.noindex).map(p => p.path);
  pages.splice(pages.indexOf(M), 0, '/simulator/');
  const urls = pages.map(u => `  <url><loc>${SITE}${u}</loc><lastmod>${lastmod(path.join(u.slice(1), 'index.html'))}</lastmod></url>`);
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
  return pages.length;
}

if (require.main === module) {
  for (const p of PAGES) console.log('wrote', build(p));
  console.log('wrote sitemap.xml,', sitemap(), 'pages');
}
module.exports = { PAGES, OG, FONTS };
