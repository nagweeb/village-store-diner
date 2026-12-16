// Writes nothing. Validates src/data/menu.json. Run: npm test
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const menu = JSON.parse(readFileSync(new URL('src/data/menu.json', root), 'utf8'));
const cats = new Set(menu.categories.map((c: any) => c.id));
const ids = new Set<string>();
for (const i of menu.items) {
  assert.ok(!ids.has(i.id), `duplicate id ${i.id}`); ids.add(i.id);
  assert.ok(cats.has(i.category), `${i.id}: unknown category ${i.category}`);
  assert.ok(i.name && typeof i.available === 'boolean', `${i.id}: name or available missing`);
  assert.ok(i.price === null || (typeof i.price === 'number' && i.price > 0), `${i.id}: bad price`);
  assert.ok(i.price === null || i.verification in menu.verification, `${i.id}: price has no source`);
  if (i.image) assert.ok(existsSync(new URL(`src/assets/photos/${i.image}.jpg`, root)), `${i.id}: no photo ${i.image}`);
}
for (const c of menu.categories) assert.ok(menu.items.some((i: any) => i.category === c.id), `${c.id} is empty`);
console.log(`menu: ${menu.items.length} items in ${cats.size} categories, all valid`);
