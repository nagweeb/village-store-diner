// Menu search and section filter.
// State lives in the address bar (?q=turkey&show=sandwiches), so links and the back button work.
const $ = <T extends Element>(s: string) => document.querySelector<T>(s)!;
const $$ = <T extends Element>(s: string) => [...document.querySelectorAll<T>(s)];

const input = $<HTMLInputElement>('[data-search]');
const clear = $<HTMLButtonElement>('[data-clear]');
const count = $<HTMLElement>('[data-count]');
const empty = $<HTMLElement>('[data-empty]');
const groups = $$<HTMLButtonElement>('[data-group]');
const bar = $<HTMLElement>('[data-bar]');
const layout = $<HTMLElement>('[data-menu]');
const sections = $$<HTMLElement>('[data-cat]').map((el) => ({
  el,
  id: el.dataset.cat!,
  group: el.dataset.inGroup!,
  dishes: [...el.querySelectorAll<HTMLElement>('[data-dish]')],
  pics: el.querySelector<HTMLElement>('.cat-pics'),
}));

let group = 'all';
function words(s: string) {
  const terms = s.toLowerCase().replace(/[’']/g, '').split(/[\s,&]+/).filter(Boolean);
  // A customer may type “and” where the printed menu uses an ampersand.
  const keywords = terms.filter((word) => word !== 'and');
  return keywords.length ? keywords : terms;
}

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
    s.el.hidden = !here;
    // Photos only make sense beside the full section
    if (s.pics) s.pics.hidden = terms.length > 0;
    shown += here;
  }
  for (const g of groups) {
    const on = g.dataset.group === group;
    g.setAttribute('aria-pressed', String(on));
    // On phones the row scrolls sideways, so keep the chosen section in view
    const row = g.parentElement!;
    if (on && row.scrollWidth > row.clientWidth) row.scrollTo({ left: g.offsetLeft - row.offsetLeft - (row.clientWidth - g.offsetWidth) / 2 });
  }
  clear.hidden = !input.value;
  empty.hidden = shown > 0;
  count.textContent = terms.length || group !== 'all' ? `${shown} ${shown === 1 ? 'item matches' : 'items match'}` : '';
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

/** Keep the first result within reach when filtering from the sticky bar. */
function filter(push: boolean) {
  const past = () => layout.getBoundingClientRect().top - parseFloat(getComputedStyle(bar).top);
  const deep = past() < 0;
  render();
  save(push);
  if (deep) scrollTo({ top: scrollY + past() + 2, behavior: 'instant' });
}

input.addEventListener('input', () => { filter(false); });
$('[data-search-form]').addEventListener('submit', (e) => { e.preventDefault(); input.blur(); });
input.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && input.value) { input.value = ''; filter(false); }
});
clear.addEventListener('click', () => { input.value = ''; filter(false); input.focus(); });
$('[data-reset]').addEventListener('click', () => { input.value = ''; group = 'all'; filter(true); input.focus(); });
for (const g of groups)
  g.addEventListener('click', () => { group = g.dataset.group!; filter(true); });
addEventListener('popstate', load);
$('[data-print]').addEventListener('click', () => print());

load();
