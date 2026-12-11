/** Demo log history (Jan 2024 → today) shared by Home, the calendar and insights.
 *
 *  Every past day has two parts:
 *   - factors: what happened that day (food, night routine, stress, travel, new product)
 *   - code: the skin glyph that was logged (feel, breakouts, itch, travel), or null if the day was missed
 *
 *  The skin results are generated *from* the factors with a few built-in tendencies, so the
 *  insights in insights.ts have real patterns to find by counting:
 *   - breakouts are more likely the day after dairy, or after skipping the night routine
 *   - breakouts become less likely once the new cleanser starts
 *   - itch is more likely within 2 days of a trip, and in January–February
 *   - skin feels rougher in the days after a stressful one
 *   - sweets and coffee have no effect (so "made little difference" can be shown honestly) */

export const NOW = { y: 2026, m: 10, d: 19 };
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** First day of demo history. */
export const START = { y: 2024, m: 0, d: 1 };
/** The day the new cleanser was started. */
export const PRODUCT_START = { y: 2026, m: 9, d: 28 };
export const PRODUCT_NAME = 'Gentle foaming cleanser';

export const monthIndex = (y: number, m: number) => y * 12 + m;
export const daysIn = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
/** Blank cells before day 1 in a Monday-first grid. */
export const offsetOf = (y: number, m: number) => (new Date(y, m, 1).getDay() + 6) % 7;

/** Day number since the epoch, so days can be counted across months. */
export const ord = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m, d) / 864e5);
export const fromOrd = (o: number) => { const t = new Date(o * 864e5); return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() }; };
export const TODAY = ord(NOW.y, NOW.m, NOW.d);
export const FIRST = ord(START.y, START.m, START.d);
export const PRODUCT_DAY1 = ord(PRODUCT_START.y, PRODUCT_START.m, PRODUCT_START.d);

export function isFuture(y: number, m: number, d: number) {
  const a = monthIndex(y, m), n = monthIndex(NOW.y, NOW.m);
  return a > n || (a === n && d > NOW.d);
}

export interface DayFactors {
  dairy: boolean;
  sweets: boolean;
  coffee: number;
  /** Did the night skincare routine. */
  nightRoutine: boolean;
  /** Noted a stressful event. */
  stress: boolean;
  /** Away from home. */
  travel: boolean;
}

/** Small seeded random numbers, so the same day always gives the same demo data. */
function rng(seed: number) {
  let h = (seed * 2654435761) >>> 0;
  return () => { h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; h = Math.imul(h, 3266489917) >>> 0; h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}

const weekOf = (o: number) => Math.floor((o + 3) / 7); // weeks start on Monday
const dowOf = (o: number) => new Date(o * 864e5).getUTCDay(); // 0 Sun … 6 Sat

const factorCache = new Map<number, DayFactors>();
/** What happened on a day (demo). */
export function factorsOn(o: number): DayFactors {
  const hit = factorCache.get(o);
  if (hit) return hit;
  const r = rng(o * 7 + 1);
  const w = weekOf(o), dow = dowOf(o);
  // Weekend trips in roughly 1 week in 9; stressful stretches Mon–Thu in roughly 1 week in 10.
  const tripWeek = rng(w * 13 + 5)() < 0.11;
  const stressWeek = rng(w * 17 + 9)() < 0.1;
  const f: DayFactors = {
    dairy: r() < 0.35,
    sweets: r() < 0.4,
    coffee: Math.floor(r() * 4),
    nightRoutine: r() < 0.8,
    stress: stressWeek && dow >= 1 && dow <= 4,
    travel: tripWeek && (dow === 5 || dow === 6 || dow === 0),
  };
  factorCache.set(o, f);
  return f;
}

const codeCache = new Map<number, string | null>();
/** The glyph code logged on a past day (demo), or null if it was missed. Today and later: null. */
export function demoCodeOn(o: number): string | null {
  if (o >= TODAY || o < FIRST) return null;
  if (codeCache.has(o)) return codeCache.get(o)!;
  const r = rng(o * 11 + 3);
  let code: string | null = null;
  if (r() >= 0.15) { // ~15% of days missed
    const { m } = fromOrd(o);
    const today = factorsOn(o), yday = factorsOn(o - 1);
    const winter = m === 0 || m === 1;
    const recentTrip = today.travel || yday.travel || factorsOn(o - 2).travel;
    const recentStress = yday.stress || factorsOn(o - 2).stress;

    let pBreak = 0.1 + (yday.dairy ? 0.22 : 0) + (!yday.nightRoutine ? 0.18 : 0) - (o >= PRODUCT_DAY1 ? 0.08 : 0);
    pBreak = Math.min(0.8, Math.max(0.03, pBreak));
    const b = r() < pBreak;

    const pItch = 0.12 + (recentTrip ? 0.4 : 0) + (winter ? 0.18 : 0);
    const itchy = r() < pItch;
    const i = itchy ? Math.min(3, 1 + (r() < 0.45 ? 1 : 0) + (winter && r() < 0.35 ? 1 : 0)) : 0;

    let f = Math.floor(r() * r() * 3) + (b ? 1 : 0) + (recentStress ? 1 : 0) + (i >= 2 ? 1 : 0);
    f = Math.min(3, f); // Great, Good, Meh, Rough
    code = `${f}${b ? 1 : 0}${i}${today.travel ? 1 : 0}`;
  }
  codeCache.set(o, code);
  return code;
}

/** Saved code for a past day, ignoring today (today comes from the store). */
export function pastCode(y: number, m: number, d: number): string | null {
  if (isFuture(y, m, d)) return null;
  return demoCodeOn(ord(y, m, d));
}

/** Which day of using the new product today is (day 1 = the start day). */
export const PRODUCT_DAY = TODAY - PRODUCT_DAY1 + 1;

/* ---------------- Notes (demo) ---------------- */

export interface Note {
  /** One of the kinds on the Note screen, e.g. "Stressful event". */
  kind: string;
  picks: string[];
  text: string;
}

const STRESS_WHY = ['Exam week', 'Big deadline at work', 'Moving flat', 'Presentation on Friday', 'Family visiting', 'Job interview'];
const STRESS_HOW = ['A bit', 'A lot', 'Overwhelming'];
const FREE = ['Slept badly', 'New pillowcase', 'Swam in a chlorinated pool', 'Wore a face mask all day', 'Forgot sunscreen at the park', 'Long day at the beach', 'Tried a sheet mask'];
const HEAT = ['Hot and sticky all day', 'Sweaty commute', 'Too warm to sleep'];

/** The first logged day on or after a day (notes can only go on logged days). */
function firstLoggedFrom(o: number) {
  while (o < TODAY && !demoCodeOn(o)) o++;
  return o;
}

const noteCache = new Map<number, Note[]>();
/** Notes written on a past logged day (demo). Days that weren't logged have none. */
export function demoNotesOn(o: number): Note[] {
  if (o >= TODAY || o < FIRST || !demoCodeOn(o)) return [];
  const hit = noteCache.get(o);
  if (hit) return hit;
  const out: Note[] = [];
  const f = factorsOn(o);
  const { m, d } = fromOrd(o);
  const r = rng(o * 23 + 17);
  const pick = <T,>(xs: T[], x: number) => xs[Math.floor(x * xs.length) % xs.length];

  if (f.stress) {
    const w = weekOf(o), wr = rng(w * 29 + 7);
    out.push({ kind: 'Stressful event', picks: [pick(STRESS_HOW, wr())], text: pick(STRESS_WHY, wr()) });
  }
  // A cycle roughly every 28 days.
  const cycle = (o - FIRST + 9) % 28;
  if (cycle === 0) out.push({ kind: 'Hormones', picks: ['Period'], text: '' });
  else if (cycle === 25 && r() < 0.5) out.push({ kind: 'Hormones', picks: ['PMS'], text: 'Chin feels bumpy' });
  // Heating comes on in early October; heatwaves in July and August.
  if (m === 9 && d === 4) out.push({ kind: 'Environment', picks: ['Heating on'], text: 'Heating went on at home' });
  if ((m === 6 || m === 7) && r() < 0.06) out.push({ kind: 'Environment', picks: ['Heatwave'], text: pick(HEAT, r()) });
  // The new cleanser's first days.
  if (o === firstLoggedFrom(PRODUCT_DAY1 + 2)) out.push({ kind: 'Product reaction', picks: ['Foaming cleanser', 'Stinging'], text: 'Tingled for a minute after washing, gone by lunch' });
  if (o === PRODUCT_DAY1 + 9) out.push({ kind: 'Something else', picks: [], text: 'Skin feels less tight in the mornings' });
  // A dermatologist visit every ~4 months.
  if ((o - FIRST) % 120 === 60) {
    const first = o - FIRST < 120;
    out.push(first
      ? { kind: 'Doctor visit', picks: ['New prescription'], text: 'Prescribed retinol 0.2%, 3 nights a week' }
      : { kind: 'Doctor visit', picks: ['Check-up'], text: 'Derm says keep going with the routine' });
  }
  if (!out.length && r() < 0.03) out.push({ kind: 'Something else', picks: [], text: pick(FREE, r()) });

  noteCache.set(o, out);
  return out;
}
