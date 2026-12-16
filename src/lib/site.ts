import business from '../data/business.json';
import menu from '../data/menu.json';
import type { Hours } from './hours';

export { business, menu };
export const hours = business.hours as unknown as Hours;

/** Stays false until the owner approves the launch. Set INDEXABLE=true in the deploy workflow. */
export const INDEXABLE = process.env.INDEXABLE === 'true';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Prefixes a site path with the base path, so links work in a GitHub Pages subfolder. */
export const url = (path: string) => `${base}${path}`;

export const nav = [
  { label: 'Home', path: '/' },
  { label: 'Menu', path: '/menu/' },
  { label: 'Our story', path: '/our-story/' },
  { label: 'The store', path: '/the-store/' },
  { label: 'Visit us', path: '/visit/' },
];

export const tel = `tel:${business.phone.tel}`;
export const addressLine = `${business.address.street}, ${business.address.city}, ${business.address.stateCode} ${business.address.zip}`;

export type MenuItem = (typeof menu.items)[number];
export const money = (n: number) => `$${n.toFixed(2)}`;
export const item = (id: string) => {
  const i = menu.items.find((x) => x.id === id);
  if (!i) throw new Error(`No menu item "${id}" in menu.json`);
  return i;
};

const photos = import.meta.glob<{ default: ImageMetadata }>('../assets/photos/*.jpg', { eager: true });
export const photo = (name: string) => {
  const p = photos[`../assets/photos/${name}.jpg`];
  if (!p) throw new Error(`No photo "${name}" in src/assets/photos`);
  return p.default;
};
