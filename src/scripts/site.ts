import business from '../data/business.json';
import { status, type Hours } from '../lib/hours';

const hours = business.hours as unknown as Hours;

// Open or closed right now, on a Keymar clock
function showStatus() {
  const s = status(hours);
  for (const el of document.querySelectorAll<HTMLElement>('[data-status]')) {
    el.dataset.state = s.state;
    const text = el.querySelector('[data-status-text]');
    if (text && text.textContent !== s.text) text.textContent = s.text;
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-day]'))
    el.toggleAttribute('data-today', el.dataset.day === s.today);
}
showStatus();
setInterval(showStatus, 30_000);
document.addEventListener('visibilitychange', () => document.hidden || showStatus());

// The bar sits on the opening photo until the page moves
const bar = document.querySelector('[data-header]');
const onScroll = () => bar?.classList.toggle('scrolled', scrollY > 64);
onScroll();
addEventListener('scroll', onScroll, { passive: true });

// Phone and tablet menu
const nav = document.querySelector<HTMLDialogElement>('#mobile-nav');
const openNav = document.querySelector<HTMLButtonElement>('[data-nav-open]');
if (nav && openNav) {
  openNav.addEventListener('click', () => {
    nav.showModal();
    openNav.setAttribute('aria-expanded', 'true');
    document.documentElement.style.overflow = 'hidden';
  });
  nav.addEventListener('close', () => {
    openNav.setAttribute('aria-expanded', 'false');
    document.documentElement.style.overflow = '';
  });
  nav.querySelector('[data-nav-close]')?.addEventListener('click', () => nav.close());
  nav.addEventListener('click', (e) => (e.target as Element).closest('a') && nav.close());
  matchMedia('(min-width: 900px)').addEventListener('change', (e) => e.matches && nav.open && nav.close());
}

// Copy the address
for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-copy]')) {
  const label = btn.querySelector<HTMLElement>('[data-copy-label]')!;
  const original = label.textContent;
  let timer = 0;
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy!);
      label.textContent = 'Address copied';
    } catch {
      label.textContent = 'Press and hold the address to copy';
    }
    clearTimeout(timer);
    timer = window.setTimeout(() => (label.textContent = original), 2500);
  });
}

// Google's map only loads when someone asks for it
for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-map]'))
  btn.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = btn.dataset.map!;
    frame.title = 'Google map showing The Village Store & Diner in Keymar, Maryland';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'no-referrer-when-downgrade';
    btn.closest('[data-map-box]')!.replaceChildren(frame);
    frame.tabIndex = 0;
    frame.focus();
  });

// Ease content in as it is reached
const reveals = document.querySelectorAll('.reveal, .uncover');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  reveals.forEach((el) => io.observe(el));
} else reveals.forEach((el) => el.classList.add('in'));
