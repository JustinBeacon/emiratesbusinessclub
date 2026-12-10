// Emirates Business Club: English / Hungarian.
// The page is written in English. When Hungarian is chosen, every piece of text that has a
// translation below is swapped in before the animations start.
// Hungarian also has its own page, hu.html (made from index.html by tools/make-hu.mjs).
// Hungarian is picked automatically for visitors in Hungary (their device's time zone is
// Budapest) or whose browser is set to Hungarian. The EN/HU button in the header overrides
// that, and the choice is remembered. Add ?lang=hu or ?lang=en to the address to test.

const KEY = 'ebc-lang';

function readSaved() {
  try { const v = localStorage.getItem(KEY); return v === 'hu' || v === 'en' ? v : null; } catch (e) { return null; }
}
function save(v) {
  try { localStorage.setItem(KEY, v); } catch (e) { /* private mode: the choice just isn't remembered */ }
}
function pickLang() {
  // hu.html is the Hungarian page: it always shows Hungarian, whatever was chosen before.
  const fixed = document.documentElement.dataset.lang;
  if (fixed === 'hu' || fixed === 'en') { save(fixed); return fixed; }
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'hu' || q === 'en') { save(q); return q; }
  const saved = readSaved();
  if (saved) return saved;
  let tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* ignore */ }
  const first = ((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
  return tz === 'Europe/Budapest' || first.startsWith('hu') ? 'hu' : 'en';
}

export const LANG = pickLang();

// English text -> Hungarian. Keys are the English exactly as written in the page
// (with any inline tags such as <em> or <br>), or as used in the scripts.
const HU = {
  // page
  "Emirates Business Club | The private network for the world's founders": 'Emirates Business Club | Privát hálózat a világ alapítóinak',
  'Emirates Business Club is a private social network for business owners and founders. Build your profile, meet people across borders, and join for free.': 'Az Emirates Business Club privát közösségi hálózat cégtulajdonosoknak és alapítóknak. Építsd fel a profilod, ismerj meg embereket határokon át, és csatlakozz ingyen.',
  'Gathering the network': 'A hálózat összeáll',
  'Emirates Business Club, back to top': 'Emirates Business Club, vissza az oldal tetejére',
  'Main': 'Fő menü',
  'Benefits': 'Előnyök',
  'President': 'Elnök',
  'Membership': 'Tagság',
  'Moments': 'Pillanatok',
  'Join for free': 'Csatlakozz ingyen',

  // instrument panel
  "The world's founders": 'A világ alapítói',
  'Membership · Free to join': 'Tagság · Ingyenes csatlakozás',
  'Earth · 195 countries': 'Föld · 195 ország',
  'All roads': 'Minden út',
  'Destination · Dubai': 'Úti cél · Dubai',
  'The home of the club': 'A klub otthona',
  'Anchored in Dubai': 'Otthonunk Dubai',
  'Est. Dubai': 'Alapítva Dubaiban',
  'Founding 100 · 50% off for life': 'Alapító 100 · 50% kedvezmény egy életen át',
  'Introduction': 'Bevezető',

  // story
  'Free to join · App launching soon': 'Ingyenes csatlakozás · Az app hamarosan érkezik',
  "Your private network for the world's <em>founders.</em>": 'Privát hálózat a világ <em>alapítóinak.</em>',
  'Emirates Business Club is a private social network for business owners and founders. Build your profile, meet people across borders, and start the conversations that move your business forward.': 'Az Emirates Business Club privát közösségi hálózat cégtulajdonosoknak és alapítóknak. Építsd fel a profilod, ismerj meg embereket határokon át, és kezdd el azokat a beszélgetéseket, amelyek előre viszik a vállalkozásod.',
  'See membership': 'A tagságról',
  'Scroll': 'Görgess',
  'Connection': 'Kapcsolódás',
  'From every continent, <em>one meeting point.</em>': 'Minden kontinensről <em>egy találkozási pont.</em>',
  'Founders build alone in thousands of cities. The club gives them one place to find each other, wherever they started.': 'Az alapítók ezernyi városban, egyedül építkeznek. A klub egy helyet ad nekik, ahol egymásra találhatnak, bárhonnan is indultak.',
  'Home': 'Otthon',
  'Anchored in Dubai. <em>Open to the world.</em>': 'Otthonunk Dubai. <em>Nyitottak vagyunk a világra.</em>',
  'A curated community with its home in the Emirates and its members everywhere.': 'Gondosan válogatott közösség, amelynek otthona az Emírségek, tagjai pedig a világ minden táján élnek.',
  'Free to join<br>Upgrade only when you want more.': 'Ingyenes csatlakozás<br>Csak akkor válts, ha többet szeretnél.',

  // why join
  'Why join': 'Miért csatlakozz',
  'Built for people who <em>build.</em>': 'Azoknak, akik <em>építenek.</em>',
  'A global network in your pocket': 'Globális hálózat a zsebedben',
  'Meet founders and business owners from around the world. Start a conversation in a couple of taps.': 'Ismerj meg alapítókat és cégtulajdonosokat a világ minden tájáról. Pár koppintással beszélgetést indíthatsz.',
  'Included free': 'Ingyenesen jár',
  'Message founders directly': 'Írj közvetlenül az alapítóknak',
  'Reach principal founders and decision-makers without the gatekeepers.': 'Érd el közvetlenül az alapítókat és a döntéshozókat, közvetítők nélkül.',
  'Paid tiers': 'Fizetős csomagok',
  'Member discounts': 'Tagi kedvezmények',
  'Unlock member-only pricing and privileges as you upgrade.': 'Magasabb szinten csak tagoknak járó árakat és előnyöket kapsz.',
  'Early entry to EBC events': 'Elsőbbségi belépés az EBC eseményeire',
  'Be first through the door. Paid members get early entry whenever the club opens a room.': 'Lépj be elsőként. A fizetős tagok minden klubeseményre elsőbbséggel érkezhetnek.',
  'Upgrade any time': 'Válts bármikor',
  'Start free and stay free for as long as you like. Move up a tier in the app the moment you want more.': 'Kezdd ingyen, és maradj ingyenes tag, ameddig csak szeretnél. Ha többre vágysz, az appban egy pillanat alatt szintet léphetsz.',
  'Your call': 'Te döntesz',

  // president
  'President': 'Elnök',
  'I was not built to give up.': 'Nem arra születtem, hogy feladjam.',
  'President, Emirates Business Club': 'Elnök, Emirates Business Club',
  'years of executive leadership in the UAE': 'év vezetői tapasztalat az Emírségekben',
  'graduate': 'ahol diplomát szerzett',
  'Kinga J Szabo stands at the intersection of strategic growth, private advisory and high-level business connections across the GCC and internationally.': 'Kinga J Szabo munkája a stratégiai növekedés, a magántanácsadás és a magas szintű üzleti kapcsolatok metszéspontjában áll, az Öböl-menti országokban és nemzetközi szinten egyaránt.',
  'She has built and run companies in the UAE in commercial printing, defence supply and financial advisory, including a trading company that is an approved supplier to the UAE Armed Forces.': 'Az Emírségekben vállalkozásokat épített fel és vezet a nyomdaipartól a védelmi beszállításig és a pénzügyi tanácsadásig, köztük egy kereskedelmi céget, amely az Egyesült Arab Emírségek fegyveres erőinek jóváhagyott beszállítója.',
  'Her vision for the club is built on discretion, exclusivity and meaningful support, guiding industry leaders, business owners and founders as they expand across regional and global markets.': 'A klubról alkotott elképzelése a diszkrécióra, az exkluzivitásra és a valódi támogatásra épül: iparági vezetőket, cégtulajdonosokat és alapítókat kísér, miközben regionális és globális piacokon terjeszkednek.',

  // track record
  'Track record': 'Eredmények',
  'Results, <em>not promises.</em>': 'Eredmények, <em>nem ígéretek.</em>',
  'Before the club, our team spent years taking businesses into the UAE market. Two of them:': 'A klub előtt csapatunk évekig segített vállalkozásokat az emírségekbeli piacra. Kettő közülük:',
  'Oil and gas consultancy · Abu Dhabi and Dubai': 'Olaj- és gázipari tanácsadás · Abu-Dzabi és Dubai',
  'a month by the end of year one': 'havonta, az első év végére',
  'Registered with every major oil and gas company in Abu Dhabi and Dubai within four months. In year two it reached $100K a month, and we handed the business over to its own team.': 'Négy hónap alatt regisztráltuk a céget Abu-Dzabi és Dubai összes jelentős olaj- és gázipari vállalatánál. A második évben elérte a havi 100 ezer dolláros forgalmat, ekkor átadtuk a működtetést a saját csapatának.',
  'Construction · Abu Dhabi': 'Építőipar · Abu-Dzabi',
  'in contracts won': 'elnyert megrendelés',
  'We registered and certified the company. Within a month it had $160M in tender invitations, and $32M of that became signed work. We built the site team, then handed over.': 'Regisztráltuk és minősíttettük a céget. Egy hónapon belül 160 millió dollárnyi ajánlatkérés érkezett, ebből 32 millió dollár valósult meg. Felépítettük a kivitelezői csapatot, majd átadtuk a működtetést.',

  // membership
  "Free to join. <em>Upgrade when you're ready.</em>": 'Ingyenes csatlakozás. <em>Válts, amikor készen állsz.</em>',
  'Start with a free membership, then unlock more in the app whenever you choose.': 'Kezdd ingyenes tagsággal, és az appban bármikor feloldhatsz többet.',
  'Free and paid membership compared': 'Az ingyenes és a fizetős tagság összehasonlítása',
  'What you get': 'Mit kapsz',
  'Member': 'Tag',
  'Free': 'Ingyenes',
  'Names and pricing announced soon': 'Nevek és árak hamarosan',
  'New tier': 'Új szint',
  'A new tier is on its way. Names, perks and pricing are announced soon.': 'Új szint érkezik. A nevek, az előnyök és az árak hamarosan.',
  'Everything in Free, plus': 'Minden, ami az ingyenesben van, plusz',
  'Paid': 'Fizetős',
  'Premium': 'Prémium',
  'Name revealed soon': 'A név hamarosan kiderül',
  'Price revealed soon': 'Az ár hamarosan kiderül',
  'A paid tier, priced below Premium. Perks and price are unveiled soon.': 'Fizetős szint, a Prémium alatti áron. Az előnyök és az ár hamarosan kiderül.',
  'The premium tier. Perks and price are unveiled soon.': 'A prémium szint. Az előnyök és az ár hamarosan kiderül.',
  'Paid tiers unlock': 'A fizetős szintek feloldják',
  'Unveiling soon': 'Hamarosan leleplezzük',
  'Read more': 'Tovább olvasom',
  'Read less': 'Kevesebb',
  'Announced soon': 'Hamarosan érkezik',
  'Membership tiers compared': 'A tagsági szintek összehasonlítása',
  'Your profile and the member directory': 'Saját profil és tagkereső',
  'Connect with founders around the world': 'Kapcsolódás alapítókkal a világ minden tájáról',
  'Upgrade any time in the app': 'Bármikor válthatsz az appban',
  'Included': 'Benne van',
  'Not included': 'Nincs benne',
  'Join free, upgrade later': 'Csatlakozz ingyen, válts később',
  'Founding 100': 'Alapító 100',
  '50% off, for life.': '50% kedvezmény, egy életen át.',
  'The first 100 members to join a paid tier get 50% off the membership fee, for life.': 'Az első 100 tag, aki fizetős csomagra vált, egy életen át 50% kedvezményt kap a tagdíjból.',
  'Claim your place': 'Foglald le a helyed',

  // moments
  'Moments from <em>the club.</em>': 'Pillanatok <em>a klubból.</em>',
  'A look at the people, rooms and conversations behind Emirates Business Club.': 'Bepillantás az Emirates Business Club mögötti emberekbe, helyszínekbe és beszélgetésekbe.',
  'Photos from the club': 'Fotók a klubból',

  // photo descriptions
  'Three members talking beside a window': 'Három tag beszélget egy ablak mellett',
  'Two members shaking hands': 'Két tag kezet fog',
  'Members sharing a drink after a session': 'Tagok egy italra ülnek le egy esemény után',
  'A speaker addressing a seated audience': 'Előadó beszél a közönséghez',
  'Members talking around a table': 'Tagok beszélgetnek egy asztal körül',
  'A member smiling during a session': 'Egy tag mosolyog egy esemény közben',
  'Members in conversation': 'Beszélgető tagok',
  'Guests meeting at a club gathering': 'Vendégek egy klubösszejövetelen',
  'Members at a club session': 'Tagok egy klubeseményen',
  'Members talking after a session': 'Tagok beszélgetnek egy esemény után',
  'A member telling a story at a gathering': 'Egy tag történetet mesél egy összejövetelen',
  'Members seated at a club session': 'Tagok ülnek egy klubeseményen',
  'Members listening to a talk': 'Tagok előadást hallgatnak',
  'A conversation between members': 'Beszélgetés tagok között',
  'Members networking': 'Tagok kapcsolatot építenek',
  'A panel conversation': 'Panelbeszélgetés',
  'Members in discussion': 'Tagok beszélgetés közben',
  'Members gathered at an event': 'Tagok egy rendezvényen',
  'Kinga J Szabo, President of Emirates Business Club': 'Kinga J Szabo, az Emirates Business Club elnöke',

  // final call and footer
  'Your seat is waiting': 'Már vár a helyed',
  'Join free. <em>Take your place.</em>': 'Csatlakozz ingyen. <em>Foglald el a helyed.</em>',
  'Create your free membership today. It takes under a minute.': 'Hozd létre ingyenes tagságod még ma. Kevesebb mint egy perc.',
  'Footer': 'Lábléc',
  'Explore': 'Felfedezés',
  'Contact': 'Kapcsolat',
  'Legal': 'Jogi információk',
  'Privacy Policy': 'Adatvédelmi tájékoztató',
  'Cookie settings': 'Sütibeállítások',
  'We use cookies from Google Analytics to understand how visitors use the site. They are only set if you accept.': 'A Google Analytics sütijeivel mérjük, hogyan használják a látogatók az oldalt. Csak akkor kerülnek a gépedre, ha elfogadod.',
  'Accept': 'Elfogadom',
  'Decline': 'Elutasítom',
  'Terms of Service': 'Felhasználási feltételek',
  '1006 International Business Tower<br>Business Bay, Dubai, UAE': '1006 International Business Tower<br>Business Bay, Dubai, Egyesült Arab Emírségek',
  '© 2026 Emirates Business Club. All rights reserved.': '© 2026 Emirates Business Club. Minden jog fenntartva.',
  'Back to top': 'Vissza az elejére',
  'Chat with us on WhatsApp': 'Írj nekünk WhatsAppon',

  // join questionnaire
  'Close': 'Bezárás',
  'Join Emirates Business Club': 'Csatlakozás az Emirates Business Clubhoz',
  'Do you own a business?': 'Van saját vállalkozásod?',
  'Yes, I do': 'Igen, van',
  'Not yet': 'Még nincs',
  'What industry are you in?': 'Milyen iparágban dolgozol?',
  'What is your company called?': 'Mi a céged neve?',
  'Company name': 'Cégnév',
  'Where are you from?': 'Melyik országból jössz?',
  'Start typing your country': 'Kezdd el beírni az országod',
  'What is your name?': 'Hogy hívnak?',
  'Full name': 'Teljes név',
  'And your phone number?': 'És a telefonszámod?',
  'Country code': 'Országhívószám',
  'Phone number': 'Telefonszám',
  'By joining you agree to be contacted about your membership and accept the <a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.': 'A csatlakozással hozzájárulsz, hogy a tagságoddal kapcsolatban felvegyük veled a kapcsolatot, és elfogadod az <a href="privacy-hu.html" target="_blank" rel="noopener">Adatvédelmi tájékoztatót</a>.',
  'Welcome to the club': 'Üdv a klubban',
  'You\'re in<span id="doneName"></span>.': 'Bent vagy<span id="doneName"></span>.',
  'Our concierge will be in touch shortly to confirm your spot. Then download the app to set up your profile and meet the network.': 'Concierge-ünk hamarosan jelentkezik, hogy visszaigazolja a helyed. Utána töltsd le az appot, állítsd be a profilod, és ismerd meg a hálózatot.',
  'Sending…': 'Küldés…',
  "We couldn't send your details. Please try again.": 'Nem sikerült elküldeni az adataidat. Próbáld újra.',
  'Download on the': 'Letölthető az',
  'App Store': 'App Store-ból',
  'Get it on': 'Szerezd be a',
  'Google Play': 'Google Playen',
  'The app is launching soon. We will message you the moment it is live.': 'Az app hamarosan érkezik. Amint elérhető, üzenünk neked.',
  'Back': 'Vissza',
  'Continue': 'Tovább',
  'or press Enter': 'vagy nyomj Entert',

  // used by the scripts
  'Please enter your company name.': 'Add meg a céged nevét.',
  'Please choose your country from the list.': 'Válaszd ki az országod a listából.',
  'Please enter your name.': 'Add meg a neved.',
  'Please enter a valid phone number.': 'Adj meg egy érvényes telefonszámot.',
  'Join the club': 'Csatlakozom',
  'Download the app and sign in with the phone number you just gave us.': 'Töltsd le az appot, és jelentkezz be a most megadott telefonszámoddal.',
  'Technology': 'Technológia',
  'Real Estate': 'Ingatlan',
  'Finance & Investment': 'Pénzügy és befektetés',
  'Trading & Retail': 'Kereskedelem',
  'E-commerce': 'E-kereskedelem',
  'Hospitality & Tourism': 'Vendéglátás és turizmus',
  'Healthcare': 'Egészségügy',
  'Construction': 'Építőipar',
  'Logistics': 'Logisztika',
  'Marketing & Media': 'Marketing és média',
  'Consulting': 'Tanácsadás',
  'Manufacturing': 'Gyártás',
  'Energy': 'Energia',
  'Education': 'Oktatás',
  'Food & Beverage': 'Élelmiszer és ital',
  'Other': 'Egyéb',
  'Name': 'Név',
  'Phone': 'Telefon',
  'Country': 'Ország',
  'Owns a business': 'Saját vállalkozás',
  'Yes': 'Igen',
  'Industry': 'Iparág',
  'Company': 'Cég',
};

/** Translate one English string (used by the scripts). */
export const t = (s) => (LANG === 'hu' && HU[s]) || s;

const norm = (s) => s.replace(/\s+/g, ' ').trim();
const ATTRS = ['placeholder', 'aria-label', 'alt', 'data-label', 'data-stat', 'data-coord'];

/** Put the page into the chosen language and wire up the EN/HU button. */
export function applyLang() {
  document.documentElement.lang = LANG;

  const toggle = document.getElementById('langToggle');
  if (toggle) {
    toggle.textContent = LANG === 'hu' ? 'EN' : 'HU';
    toggle.setAttribute('aria-label', LANG === 'hu' ? 'Switch to English' : 'Váltás magyarra');
    toggle.setAttribute('lang', LANG === 'hu' ? 'en' : 'hu');
    toggle.addEventListener('click', () => {
      const to = LANG === 'hu' ? 'en' : 'hu';
      save(to);
      // English lives at the home page, Hungarian at hu.html (the version Google indexes).
      location.href = to === 'hu' ? 'hu.html' : './';
    });
  }
  if (LANG !== 'hu') return;

  document.title = t(document.title);
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.content = t(desc.content);

  // Whole elements first, so phrases with <em> or <br> are translated as one sentence.
  document.body.querySelectorAll('h1, h2, h3, p, legend, dd, dt, a, button, span, small, label').forEach((el) => {
    if (el.closest('[data-hu]') || el.id === 'langToggle') return;
    const key = norm(el.innerHTML);
    if (HU[key]) { el.innerHTML = HU[key]; el.setAttribute('data-hu', ''); }
  });
  // Then any remaining loose text.
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((node) => {
    if (node.parentElement && (node.parentElement.closest('[data-hu]') || node.parentElement.closest('script, style'))) return;
    const key = norm(node.nodeValue);
    if (key && HU[key]) node.nodeValue = node.nodeValue.replace(key, HU[key]);
  });
  // Legal pages have their own Hungarian versions.
  document.querySelectorAll('a[href="privacy.html"], a[href="terms.html"]').forEach((a) => {
    a.setAttribute('href', a.getAttribute('href').replace('.html', '-hu.html'));
  });
  // The header button is short on phones ("Csatlakozz"), full on wider screens.
  const navJoin = document.querySelector('.nav .btn');
  if (navJoin) navJoin.innerHTML = 'Csatlakozz<span class="nav__more">&nbsp;ingyen</span>';
  // Labels, placeholders, photo descriptions and the instrument-panel captions.
  document.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(',')).forEach((el) => {
    ATTRS.forEach((a) => { const v = el.getAttribute(a); if (v && HU[norm(v)]) el.setAttribute(a, HU[norm(v)]); });
  });
}
