# Emirates Business Club — V3

A static site. No build step: open the folder in VS Code and press **Go Live**, or push the folder to GitHub Pages as it is.

## Settings

All of these live in `js/config.js`:

| Setting | What to paste |
| --- | --- |
| `WHATSAPP_NUMBER` | The number join requests go to (digits only, e.g. `971547775023`). The form opens WhatsApp with the visitor's answers ready to send. |
| `APP_STORE_URL` | The App Store link. Until then the button is a greyed-out placeholder. |
| `GOOGLE_PLAY_URL` | The Google Play link. Same as above. |

## Where things are

- `index.html` — all the page text. Elements carry `data-i18n` keys ready for a language switcher.
- `css/style.css` — colours, type and layout. The palette is at the top under `:root`.
- `js/scene.js` — the gold particle scene (globe, flight arcs, Dubai at night, logo) and the gold scanner lines behind the whole page.
- `js/main.js` — loader, smooth scrolling, scroll story and reveals.
- `js/form.js` — the join questionnaire. The industry list is at the top.
- `js/i18n.js` — the Hungarian translation. Every English sentence on the page and its Hungarian version. If you change English text in `index.html`, change the matching line here too, or that sentence stays in English on the Hungarian site.
- `assets/img` — compressed photos, the wordmark and favicon.
- `assets/data` — the world map, skyline and logo masks the particles are placed from.
- `vendor/` — Three.js, GSAP and Lenis, stored locally so the site has no outside dependencies.

## Testing the scene quality

The site picks a lighter version of the scene on phones and low-power devices.
Add `?quality=high` or `?quality=low` to the address to force one or the other.

## Updating files after launch

The CSS and script links in `index.html` and `js/main.js` end in `?v=4.8`. When you change those files, raise the number (e.g. `?v=4.9`) so visitors get the new version instead of an old saved copy.

Do not upload the `.claude` folder; it is only for local previewing.

## Languages

The site shows Hungarian automatically to visitors whose device is set to the Budapest time zone or to Hungarian, and English to everyone else. The EN/HU button in the header switches and remembers the choice. Add `?lang=hu` or `?lang=en` to the address to test. The Privacy Policy and Terms pages have Hungarian versions (`privacy-hu.html`, `terms-hu.html`) that open the same way. If you change the English legal text, update the Hungarian page too.
