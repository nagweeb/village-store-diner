// Menu search, group filter and section tracking.
// State lives in the address bar (?q=turkey&show=sandwiches), so links and the back button work.
const $ = <T extends Element>(s: string) => document.querySelector<T>(s)!;
const $$ = <T extends Element>(s: string) => [...document.querySelectorAll<T>(s)];

const input = $<HTMLInputElement>('[data-search]');
const clear = $<HTMLButtonElement>('[data-clear]');
const count = $<HTMLElement>('[data-count]');
const empty = $<HTMLElement>('[data-empty]');
const groups = $$<HTMLButtonElement>('[data-group]');
const strip = $<HTMLElement>('[data-cats] ul');
const layout = $<HTMLElement>('[data-menu]');
const sections = $$<HTMLElement>('[data-cat]').map((el) => ({
  el,
  id: el.dataset.cat!,
  group: el.dataset.inGroup!,
  link: $<HTMLElement>(`[data-cat-link="${el.dataset.cat}"]`),
  dishes: [...el.querySelectorAll<HTMLElement>('[data-dish]')],
  pics: el.querySelector<HTMLElement>('.cat-pics'),
}));

let group = 'all';
const words = (s: string) => s.toLowerCase().replace(/[’']/g, '').split(/[\s,&]+/).filter(Boolean);

function render() {
  const terms = words(input.value);
  let shown = 0;
  for (const s of sections) {
    const inGroup = group === 'all' || s.group === group;
    let here = 0;
    for (const d of s.dishes) {
      const hit = inGroup && terms.every((t) => d.dataset.text!.includes(t));
      d.hidden = !hit;
      if (hit) here++;
    }
    s.el.hidden = s.link.hidden = !here;
    // Photos only make sense beside the full section
    if (s.pics) s.pics.hidden = terms.length > 0;
    shown += here;
  }
  for (const g of groups) g.setAttribute('aria-pressed', String(g.dataset.group === group));
  clear.hidden = !input.value;
  empty.hidden = shown > 0;
  count.textContent = terms.length ? `${shown} ${shown === 1 ? 'item matches' : 'items match'}` : '';
  track();
}

function save(push: boolean) {
  const p = new URLSearchParams();
  const q = input.value.trim();
  if (q) p.set('q', q);
  if (group !== 'all') p.set('show', group);
  const next = location.pathname + (p.size ? `?${p}` : '');
  if (next === location.pathname + location.search) return;
  history[push ? 'pushState' : 'replaceState'](null, '', next);
}

function load() {
  const p = new URLSearchParams(location.search);
  input.value = p.get('q') ?? '';
  const g = p.get('show') ?? 'all';
  group = groups.some((b) => b.dataset.group === g) ? g : 'all';
  render();
}

/** If the reader is deep in the list, bring the first result back into view. */
function toTop() {
  const anchor = $<HTMLElement>('[data-cats]');
  const top = layout.getBoundingClientRect().top;
  if (top < 0) anchor.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior });
}

input.addEventListener('input', () => { render(); save(false); });
$('[data-search-form]').addEventListener('submit', (e) => { e.preventDefault(); input.blur(); });
input.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && input.value) { input.value = ''; render(); save(false); }
});
clear.addEventListener('click', () => { input.value = ''; render(); save(false); input.focus(); });
$('[data-reset]').addEventListener('click', () => { input.value = ''; group = 'all'; render(); save(true); input.focus(); });
for (const g of groups)
  g.addEventListener('click', () => { group = g.dataset.group!; render(); save(true); toTop(); });
addEventListener('popstate', load);
$('[data-print]').addEventListener('click', () => print());

// Mark the section being read
let current = '';
function track() {
  const visible = sections.filter((s) => !s.el.hidden);
  const line = innerHeight * 0.35;
  let now = visible[0];
  for (const s of visible) if (s.el.getBoundingClientRect().top <= line) now = s;
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) now = visible.at(-1)!;
  const id = now?.id ?? '';
  if (id === current) return;
  current = id;
  for (const s of sections) {
    const a = s.link.querySelector('a')!;
    if (s.id === id) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  }
  if (now && strip.scrollWidth > strip.clientWidth)
    strip.scrollTo({ left: now.link.offsetLeft - strip.clientWidth / 2 + now.link.offsetWidth / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}
let queued = false;
addEventListener('scroll', () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; track(); });
}, { passive: true });

load();
