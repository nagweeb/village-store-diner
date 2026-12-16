// Opening-hours logic. Shared by the pages, the browser script and the tests.
export type DayHours = { open: string; close: string } | null;
export type Week = Record<string, DayHours>;
export interface Hours {
  confirmed: boolean;
  timezone: string;
  kitchenClosesMinutesBefore: number;
  week: Week;
  /** Dated changes, e.g. "2026-12-25": null (closed) or { "open": "08:00", "close": "14:00" } */
  exceptions: Record<string, DayHours>;
}
export type State = 'open' | 'closed' | 'holiday' | 'unknown';
export interface Status { state: State; text: string; today: string }

export const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const mins = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

export function clock(t: string | number): string {
  const n = typeof t === 'number' ? t : mins(t);
  const h = Math.floor(n / 60), m = n % 60;
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}`;
}
export const range = (d: DayHours) => (d ? `${clock(d.open)} to ${clock(d.close)}` : 'Closed');
export const kitchenClose = (d: DayHours, before: number) => (d ? clock(mins(d.close) - before) : '');

/** Date parts as they read on a clock in the given time zone. */
export function zoned(now: Date, timeZone: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23', weekday: 'long',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    }).formatToParts(now).map((x) => [x.type, x.value]),
  );
  return {
    y: +p.year, m: +p.month, d: +p.day,
    key: `${p.year}-${p.month}-${p.day}`,
    day: p.weekday.toLowerCase(),
    minutes: +p.hour * 60 + +p.minute,
  };
}

/** Days when a regular schedule can't be trusted unless an exception is listed. */
export function isHoliday(y: number, m: number, d: number): boolean {
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  if ([[1, 1], [7, 4], [12, 24], [12, 25], [12, 31]].some(([a, b]) => a === m && b === d)) return true;
  if (m === 5 && dow === 1 && d >= 25) return true; // Memorial Day
  if (m === 9 && dow === 1 && d <= 7) return true; // Labor Day
  return m === 11 && dow === 4 && d >= 22 && d <= 28; // Thanksgiving
}

export function status(hours: Hours, now = new Date()): Status {
  const z = zoned(now, hours.timezone);
  const listed = z.key in hours.exceptions;
  const today = listed ? hours.exceptions[z.key] : hours.week[z.day];
  if (!hours.confirmed) return { state: 'unknown', text: 'Call for today\u2019s hours', today: z.day };
  if (!listed && isHoliday(z.y, z.m, z.d))
    return { state: 'holiday', text: 'Holiday hours may differ. Please call', today: z.day };

  if (today) {
    const o = mins(today.open), c = mins(today.close);
    if (z.minutes < o) return { state: 'closed', text: `Opens today at ${clock(today.open)}`, today: z.day };
    if (z.minutes < c) return { state: 'open', text: `Open until ${clock(today.close)}`, today: z.day };
  }
  for (let i = 1; i <= 7; i++) {
    const n = new Date(Date.UTC(z.y, z.m - 1, z.d + i));
    const key = n.toISOString().slice(0, 10), name = DAYS[n.getUTCDay()];
    const has = key in hours.exceptions;
    const day = has ? hours.exceptions[key] : hours.week[name];
    if (!day) continue;
    if (!has && isHoliday(n.getUTCFullYear(), n.getUTCMonth() + 1, n.getUTCDate()))
      return { state: 'closed', text: 'Closed now. Please call about holiday hours', today: z.day };
    return { state: 'closed', text: `Closed. Opens ${i === 1 ? 'tomorrow' : cap(name)} at ${clock(day.open)}`, today: z.day };
  }
  return { state: 'unknown', text: 'Call for today\u2019s hours', today: z.day };
}

/** Groups neighbouring days with the same hours: "Monday to Thursday". */
export function grouped(week: Week) {
  const order = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const out: { from: string; to: string; hours: DayHours }[] = [];
  for (const d of order) {
    const last = out.at(-1);
    if (last && JSON.stringify(last.hours) === JSON.stringify(week[d])) last.to = d;
    else out.push({ from: d, to: d, hours: week[d] });
  }
  return out.map((g) => ({
    label: g.from === g.to ? cap(g.from) : `${cap(g.from)} to ${cap(g.to)}`,
    text: range(g.hours),
  }));
}
