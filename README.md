# Emirates Business Club — V3

A static site. No build step: open the folder in VS Code and press **Go Live**, or push the folder to GitHub Pages as it is.

## Settings

All of these live in `js/config.js`:

| Setting | What to paste |
| --- | --- |
| `FORMSPREE_URL` | The Formspree form join requests are sent to. Each request arrives in Formspree and by email. |
| `WHATSAPP_NUMBER` | The club's WhatsApp (digits only, e.g. `971547775023`). Offered as a backup if a join request ever fails to send. |
| `APP_STORE_URL` | The App Store link. Until then the button is a greyed-out placeholder. |
| `GOOGLE_PLAY_URL` | The Google Play link. Same as above. |
| `GA_MEASUREMENT_ID` | Google Analytics 4 Measurement ID (starts with `G-`). Empty means no analytics and no cookie banner. With an ID, visitors see a cookie banner and GA only loads if they accept. Counts visits plus `join_open` and `join_sent`. Mention it in both privacy pages. |

## Where things are

- `index.html` — all the page text. Elements carry `data-i18n` keys ready for a language switcher.
- `css/style.css` — colours, type and layout. The palette is at the top under `:root`.
- `js/scene.js` — the gold particle scene (globe, flight arcs, Dubai at night, logo) and the gold scanner lines behind the whole page.
- `js/main.js` — loader, smooth scrolling, scroll story and reveals.
- `js/consent.js` — the cookie banner and Google Analytics. Only active when `GA_MEASUREMENT_ID` is set.
- `js/form.js` — the join questionnaire. The industry list is at the top. Answers are sent to Formspree.
- `js/i18n.js` — the Hungarian translation. Every English sentence on the page and its Hungarian version. If you change English text in `index.html`, change the matching line here too, or that sentence stays in English on the Hungarian site.
- `assets/img` — compressed photos, the wordmark and favicon.
- `assets/data` — the world map, skyline and logo masks the particles are placed from.
- `vendor/` — Three.js, GSAP and Lenis, stored locally so the site has no outside dependencies.
- `hu.html` — the Hungarian home page, made from `index.html` (see Languages).
- `css/legal.css` — the look of the Privacy Policy and Terms pages (same colours and fonts as the home page).
- `robots.txt`, `sitemap.xml`, `404.html` — for search engines and mistyped addresses. Add any new page to `sitemap.xml`.
- `assets/img/og-image.jpg` — the picture shown when the link is shared on WhatsApp, LinkedIn or X.

## Testing the scene quality

The site picks a lighter version of the scene on phones and low-power devices.
Add `?quality=high` or `?quality=low` to the address to force one or the other.

## Updating files after launch

The CSS and script links in `index.html`, `js/main.js`, `js/form.js` and `js/consent.js` end in `?v=5.2`. When you change those files, raise the number (e.g. `?v=5.3`) so visitors get the new version instead of an old saved copy.

Do not upload the `.claude` folder; it is only for local previewing.

## Languages

The site shows Hungarian automatically to visitors whose device is set to the Budapest time zone or to Hungarian, and English to everyone else. The EN/HU button in the header switches and remembers the choice. Add `?lang=hu` or `?lang=en` to the address to test. The Privacy Policy and Terms pages have Hungarian versions (`privacy-hu.html`, `terms-hu.html`) that open the same way. If you change the English legal text, update the Hungarian page too.

The Hungarian home page has its own address, `hu.html`, so Google can list it for Hungarian searches. It is a copy of `index.html` with a Hungarian title and description, so **after any change to `index.html`, run this in the site folder** to refresh it:

```
node tools/make-hu.mjs
```
