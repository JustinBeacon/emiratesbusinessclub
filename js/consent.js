// Cookie consent and Google Analytics 4.
// Nothing here runs until GA_MEASUREMENT_ID is set in config.js. After that, visitors see a
// small banner, and Google Analytics only loads once they press "Accept". "Decline" is
// remembered, and the "Cookie settings" link in the footer brings the banner back.

import { CONFIG } from './config.js?v=5.9';
import { LANG, t } from './i18n.js?v=5.9';

const KEY = 'ebc-cookies';
const ID = CONFIG.GA_MEASUREMENT_ID;
let loaded = false;
let banner = null;

const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
const save = (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ } };

function loadGA() {
  if (loaded) return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', ID);
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ID)}`;
  document.head.appendChild(s);
}

// If a visitor withdraws consent, stop collecting and clear Google's cookies.
function stopGA() {
  if (!loaded) return;
  window[`ga-disable-${ID}`] = true;
  const host = location.hostname.replace(/^www\./, '');
  document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => n === '_ga' || n.startsWith('_ga_'))
    .forEach((n) => [host, '.' + host, ''].forEach((d) => {
      document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d ? '; domain=' + d : ''}`;
    }));
}

function choose(v) {
  save(v);
  if (v === 'granted') loadGA(); else stopGA();
  hide();
}

function show() {
  if (!banner) {
    const privacy = LANG === 'hu' ? 'privacy-hu.html' : 'privacy.html';
    banner = document.createElement('div');
    banner.className = 'cookies';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', t('Cookie settings'));
    banner.innerHTML = `
      <p>${t('We use cookies from Google Analytics to understand how visitors use the site. They are only set if you accept.')}
        <a href="${privacy}">${t('Privacy Policy')}</a></p>
      <div class="cookies__actions">
        <button class="btn btn--sm btn--ghost" type="button" data-choice="denied">${t('Decline')}</button>
        <button class="btn btn--sm" type="button" data-choice="granted">${t('Accept')}</button>
      </div>`;
    banner.querySelectorAll('[data-choice]').forEach((b) => b.addEventListener('click', () => choose(b.dataset.choice)));
    document.body.appendChild(banner);
  }
  banner.hidden = false;
  requestAnimationFrame(() => banner.classList.add('is-open'));
}
function hide() {
  if (!banner) return;
  banner.classList.remove('is-open');
  setTimeout(() => { banner.hidden = true; }, 300);
}

/** Starts analytics (or asks first). Does nothing while no Measurement ID is set. */
export function initConsent() {
  if (!ID) return;
  document.querySelectorAll('[data-cookie-settings]').forEach((b) => {
    b.hidden = false;
    b.addEventListener('click', show);
  });
  const c = read();
  if (c === 'granted') loadGA();
  else if (c !== 'denied') show();
}

/** Counts a step (e.g. join_open). Only sent once the visitor has accepted. */
export function track(name) {
  try { if (loaded && window.gtag) window.gtag('event', name); } catch (e) { /* analytics are optional */ }
}
