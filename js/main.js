// Emirates Business Club: page behaviour: loader, smooth scroll, scroll story, reveals.

import { applyLang } from './i18n.js?v=6.1';
import { createScene } from './scene.js?v=6.1';
import { initJoin } from './form.js?v=6.1';
import { initConsent } from './consent.js?v=6.1';

// Language first, so the animations split the right words.
applyLang();

const { gsap, ScrollTrigger, SplitText, Lenis } = window;
gsap.registerPlugin(ScrollTrigger, SplitText);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const desktop = matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)').matches;
const EASE = 'power4.out';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

if (!reduced) document.documentElement.classList.add('js');

// ---------- smooth scroll ----------
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
$$('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const target = $(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
    else target.scrollIntoView();
  });
});

// ---------- cookie banner and Google Analytics (only when an ID is set in config.js) ----------
initConsent();

// ---------- join questionnaire ----------
initJoin({
  onOpen: () => { lenis && lenis.stop(); setTimeout(() => scene && document.body.classList.contains('is-locked') && scene.pause(true), 320); },
  onClose: () => { lenis && lenis.start(); scene && scene.pause(false); },
});

// ---------- loader ----------
const loaderBar = $('#loaderBar');
const load = { p: 0 };
function setLoad(v, dur = 0.6) {
  return gsap.to(load, {
    p: v, duration: dur, ease: 'power2.out',
    onUpdate: () => { loaderBar.style.transform = `scaleX(${load.p})`; },
  });
}
setLoad(0.7, 2.2);

// ---------- scroll story ----------
let scene = null;
const story = $('#story');
const chapters = $$('.chapter', story);
const hud = $('#hud'), hudRail = $('#hudRail');
const nav = $('#nav');
let marks = [], storyEnd = 0, vh = innerHeight;

function measure() {
  vh = innerHeight;
  marks = chapters.map((c) => c.offsetTop + story.offsetTop);
  storyEnd = story.offsetTop + story.offsetHeight;
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Scroll position -> which shape the particles hold. Each shape rests while its text is on screen.
function stageAt(y) {
  let s = 0;
  for (let i = 1; i < marks.length; i++) s += smooth(marks[i] - vh * 0.78, marks[i] - vh * 0.08, y);
  s += smooth(storyEnd - vh * 1.25, storyEnd - vh * 0.55, y);
  return s;
}

let lastChapter = -1, lastY = 0;
function onScroll() {
  const y = window.scrollY;
  const s = stageAt(y);
  if (scene) {
    scene.setStage(s);
    // Past the story the dust fades back so the content is easy to read.
    scene.setDim(1 - 0.35 * smooth(storyEnd - vh * 0.5, storyEnd + vh * 0.6, y));
  }
  hudRail.style.transform = `scaleY(${Math.min(1, y / Math.max(1, storyEnd - vh))})`;
  const inStory = y < storyEnd - vh * 0.9;
  hud.classList.toggle('is-off', !inStory);
  document.body.classList.toggle('in-story', inStory);
  document.body.classList.toggle('past-hero', y > vh * 0.75);
  lastY = y;
}

// ---------- text reveals ----------
function splitLines(el) {
  return SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'line' });
}

function setupReveals() {
  // Hero is revealed by the intro timeline; other chapters as they arrive.
  chapters.slice(1).forEach((c) => {
    const title = $('.split', c);
    const rest = $$('.chapter__copy > *:not(.split)', c);
    const tl = gsap.timeline({ paused: true });
    if (title) {
      const sp = splitLines(title);
      gsap.set(title, { visibility: 'visible' });
      tl.from(sp.lines, { yPercent: 110, duration: 1.1, ease: EASE, stagger: 0.09 }, 0);
    }
    tl.fromTo(rest, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: EASE, stagger: 0.08 }, title ? 0.15 : 0);
    ScrollTrigger.create({
      trigger: c, start: 'top 55%', end: 'bottom 70%',
      onEnter: () => tl.timeScale(1).play(), onEnterBack: () => tl.timeScale(1).play(),
      onLeave: () => tl.timeScale(2.2).reverse(), onLeaveBack: () => tl.timeScale(2.2).reverse(),
    });
  });

  // Section headings and blocks: one soft rise, once.
  $$('.section-head, .benefits__head, .finale').forEach((block) => {
    gsap.from(block.children, {
      autoAlpha: 0, y: 22, duration: 1, ease: EASE, stagger: 0.08,
      scrollTrigger: { trigger: block, start: 'top 80%', once: true },
    });
  });
  gsap.from('.result', {
    autoAlpha: 0, y: 26, duration: 1, ease: EASE, stagger: 0.12,
    scrollTrigger: { trigger: '.results__grid', start: 'top 80%', once: true },
  });
  gsap.from('.tier, .tiers__perks', {
    autoAlpha: 0, y: 26, duration: 1, ease: EASE, stagger: 0.12,
    scrollTrigger: { trigger: '#tiers', start: 'top 80%', once: true },
  });
  gsap.from('.founding__num', { autoAlpha: 0, x: -40, duration: 1.3, ease: EASE, scrollTrigger: { trigger: '#founding', start: 'top 80%', once: true } });
  ScrollTrigger.create({
    trigger: '#founding', start: 'top 75%', once: true,
    onEnter: () => { $('#founding').classList.add('is-in'); },
  });
  gsap.from('#founding', { autoAlpha: 0, y: 28, duration: 1, ease: EASE, scrollTrigger: { trigger: '#founding', start: 'top 85%', once: true } });

  // President: a staged entrance. The veil lifts off the portrait, then the quote, her name and figures.
  // One driver per effect (GSAP), and only transforms and opacity move, so nothing fights or stalls.
  const frame = $('#presidentFrame');
  const quote = splitLines($('#presidentQuote'));
  const copy = $('.president__copy');
  const portrait = $('img', frame);
  gsap.set(portrait, { scale: 1.18 });
  gsap.set('.president__shine', { xPercent: -160, skewX: -16 });
  const loopShine = () => {
    frame.classList.add('is-lit');
    const shine = gsap.timeline({ repeat: -1, repeatDelay: 5.5, paused: true })
      .fromTo('.president__shine', { xPercent: -160 }, { xPercent: 260, duration: 1.8, ease: 'sine.inOut' });
    const glow = gsap.to('.president__glow', { opacity: 0.62, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true });
    // They only run while the portrait is on screen.
    ScrollTrigger.create({
      trigger: '#president', start: 'top bottom', end: 'bottom top',
      onToggle: (self) => { if (self.isActive) { shine.play(); glow.play(); } else { shine.pause(); glow.pause(); } },
    });
  };
  gsap.timeline({ scrollTrigger: { trigger: '#president', start: 'top 62%', once: true }, onComplete: loopShine })
    .to('.president__veil', { scaleY: 0, duration: 1.4, ease: 'power4.inOut' }, 0.1)
    .to(portrait, { scale: 1.03, duration: 2.2, ease: EASE }, 0.1)
    .fromTo('.president__glow', { autoAlpha: 0, scale: 0.7 }, { autoAlpha: 0.9, scale: 1, duration: 2.2, ease: EASE }, 0.5)
    .from('.president__mark', { autoAlpha: 0, scale: 0.6, transformOrigin: '0% 100%', duration: 0.9, ease: EASE }, 0.85)
    .from(quote.lines, { yPercent: 115, duration: 1.2, ease: EASE, stagger: 0.12 }, 0.95)
    .from('.president__rule', { scaleX: 0, transformOrigin: '0% 50%', duration: 0.9, ease: EASE }, 1.5)
    .from('.president__sign > div', { autoAlpha: 0, x: -14, duration: 0.9, ease: EASE }, 1.6)
    .from('.president__stats > div', { autoAlpha: 0, y: 22, duration: 0.9, ease: EASE, stagger: 0.12 }, 1.8)
    .from($$('.president__copy > .lede, .president__toggle', copy), { autoAlpha: 0, y: 16, duration: 0.9, ease: EASE, stagger: 0.1 }, 2.0);
  // The rest of her story opens on request. The page gets taller, so the scroll triggers measure again.
  const moreBtn = $('.president__toggle'), moreBox = $('#presidentMore');
  moreBtn.addEventListener('click', () => {
    const open = moreBtn.getAttribute('aria-expanded') !== 'true';
    moreBtn.setAttribute('aria-expanded', String(open));
    moreBox.classList.toggle('is-open', open);
    setTimeout(() => ScrollTrigger.refresh(), 560);
  });

  // Benefits: the section holds still while each card slides up over the last one.
  const sec = $('#benefits'), cards = $$('.card', sec);
  if (desktop) {
    sec.classList.add('is-pinned');
    const steps = cards.length - 1;
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '.benefits__pin', start: 'top top', end: () => '+=' + innerHeight * 0.75 * (steps + 0.8), pin: true, scrub: 0.6, invalidateOnRefresh: true,
      },
    });
    cards.forEach((card, i) => {
      if (i === 0) return;
      tl.fromTo(card, { y: () => innerHeight }, { y: 0, duration: 1, ease: 'power2.out' }, i - 1);
      // the cards underneath step back a little
      cards.slice(0, i).forEach((under, k) => {
        tl.to(under, { scale: 1 - (i - k) * 0.04, y: -(i - k) * 16, opacity: k === i - 1 ? 0.5 : 0.22, duration: 1, ease: 'power2.out' }, i - 1);
      });
      // the text of the card going under fades out, so two titles never show on top of each other
      tl.to($('.card__body', cards[i - 1]), { autoAlpha: 0, duration: 0.45, ease: 'power1.out' }, i - 1);
    });
    // the last card rests on screen for a moment before the page moves on
    tl.to({}, { duration: 0.8 });
  }

  // Photo reels drift in opposite directions with the scroll.
  $$('.reel__row').forEach((row) => {
    const dir = Number(row.dataset.reel);
    const travel = () => Math.max(0, row.scrollWidth - innerWidth);
    gsap.fromTo(row, { x: () => (dir < 0 ? 0 : -travel()) }, {
      x: () => (dir < 0 ? -travel() : 0), ease: 'none',
      scrollTrigger: { trigger: '.reel', start: 'top bottom', end: 'bottom top', scrub: 0.8, invalidateOnRefresh: true },
    });
  });
}

function intro() {
  const hero = chapters[0];
  const title = $('.split', hero);
  const tl = gsap.timeline({ onComplete: () => { document.body.classList.remove('is-loading'); lenis && lenis.start(); } });
  tl.to('#loader', { autoAlpha: 0, duration: 0.9, ease: 'power2.inOut' }, 0);
  if (scene && !reduced) tl.to(scene.state, { intro: 1, duration: 3, ease: 'power2.inOut' }, 0.1);
  if (reduced) return tl;
  const sp = splitLines(title);
  gsap.set(title, { visibility: 'visible' });
  tl.from(sp.lines, { yPercent: 110, duration: 1.3, ease: EASE, stagger: 0.1 }, 1.0);
  tl.fromTo($$('.reveal', hero), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1, ease: EASE, stagger: 0.09 }, 1.25);
  tl.fromTo(nav, { autoAlpha: 0, y: -16 }, { autoAlpha: 1, y: 0, duration: 1, ease: EASE, clearProps: 'all' }, 1.2);
  tl.fromTo(hud, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2, clearProps: 'all' }, 1.8);
  // let people scroll before every last particle has landed
  tl.call(() => { document.body.classList.remove('is-loading'); lenis && lenis.start(); }, null, 1.6);
  return tl;
}

async function start() {
  const fonts = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  try {
    scene = await createScene($('#scene'), { reducedMotion: reduced });
  } catch (err) {
    console.warn('[EBC] 3D scene unavailable, showing the page without it.', err);
    $('#scene').style.display = 'none';
  }
  await Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]);

  measure();
  if (!reduced) setupReveals();
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { measure(); onScroll(); });
  ScrollTrigger.addEventListener('refresh', () => { measure(); onScroll(); });
  ScrollTrigger.refresh();
  onScroll();
  if (scene) scene.jump(stageAt(window.scrollY));

  await setLoad(1, 0.5);
  intro();
  window.__ebc = { scene, lenis, sync: () => scene && scene.jump(stageAt(window.scrollY)) };
}

start();
