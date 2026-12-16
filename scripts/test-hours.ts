// Checks the open/closed logic at the edges. Run: npm test
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { status, grouped, isHoliday, type Hours } from '../src/lib/hours.ts';

const { hours } = JSON.parse(readFileSync(new URL('../src/data/business.json', import.meta.url), 'utf8')) as { hours: Hours };
const at = (iso: string) => status({ ...hours, exceptions: {} }, new Date(iso));
const is = (iso: string, state: string, text: string) => {
  const s = at(iso);
  assert.deepEqual([s.state, s.text], [state, text], iso);
};

// Winter, EST is UTC-5
is('2026-12-15T10:59:00Z', 'closed', 'Opens today at 6 AM');
is('2026-12-15T11:00:00Z', 'open', 'Open until 7 PM');
is('2026-12-15T23:59:00Z', 'open', 'Open until 7 PM');
is('2026-12-16T00:00:00Z', 'closed', 'Closed. Opens tomorrow at 6 AM');
is('2026-12-19T00:29:00Z', 'open', 'Open until 7:30 PM');            // Friday 7:29 PM
is('2026-12-20T00:30:00Z', 'closed', 'Closed. Opens Monday at 6 AM'); // Saturday 7:30 PM, Sunday is closed
is('2026-12-20T17:00:00Z', 'closed', 'Closed. Opens tomorrow at 6 AM'); // Sunday noon
// Summer, EDT is UTC-4
is('2026-07-15T09:59:00Z', 'closed', 'Opens today at 6 AM');
is('2026-07-15T10:00:00Z', 'open', 'Open until 7 PM');
// Daylight saving days fall on Sundays
is('2027-03-14T16:00:00Z', 'closed', 'Closed. Opens tomorrow at 6 AM');
is('2026-11-01T16:00:00Z', 'closed', 'Closed. Opens tomorrow at 6 AM');
// Holidays never claim to be open
assert.equal(at('2026-12-25T17:00:00Z').state, 'holiday');
assert.equal(at('2026-11-26T17:00:00Z').state, 'holiday');
assert.equal(at('2026-12-24T01:00:00Z').text, 'Closed now. Please call about holiday hours');
assert.ok(isHoliday(2026, 9, 7) && isHoliday(2026, 5, 25) && !isHoliday(2026, 5, 18));
// Listed exceptions win over both the week and the holiday rule
const ex = { ...hours, exceptions: { '2026-12-24': { open: '08:00', close: '14:00' }, '2026-12-25': null } };
assert.equal(status(ex, new Date('2026-12-24T18:00:00Z')).text, 'Open until 2 PM');
assert.equal(status(ex, new Date('2026-12-25T18:00:00Z')).text, 'Closed. Opens tomorrow at 6 AM');
// Unconfirmed hours never show a state
assert.equal(status({ ...hours, confirmed: false }, new Date('2026-12-15T15:00:00Z')).state, 'unknown');
assert.equal(grouped(hours.week).length, 3);
console.log('hours: all checks passed');
