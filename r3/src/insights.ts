/** Insights calculated from the logs.
 *
 *  Each check counts logged days and compares two groups (for example: days after dairy vs days
 *  after no dairy). It only reports a pattern when both groups have enough days and the gap is
 *  big enough. The history is built by re-running every check once a week from the start of the
 *  logs: the first week a pattern passes is when it was "recorded". */
import { useMemo } from 'react';
import { FEEL_MAX, FEELS } from './glyph';
import { daysIn, FIRST, fromOrd, MONTHS, ord, PRODUCT_DAY1, PRODUCT_NAME, TODAY } from './history';
import { useDays, useStore, type LoggedDay } from './store';

export type Layer = 'core' | 'break' | 'itch' | 'travel';

export interface Insight {
  id: string;
  tag: string;
  layer: Layer;
  title: string;
  body: string;
  /** Where tapping the insight goes. */
  to: string;
  /** How strong the pattern is, for ordering (bigger = stronger). */
  strength: number;
  /** Logged days the insight is based on. */
  n: number;
  /** For the product check: day X of 28. */
  progress?: { day: number; of: number };
}

export interface RecordedInsight extends Insight {
  /** Day number it was first recorded. */
  date: number;
}

/** Minimum logged days in each group before a pattern is reported. */
const MIN = 25;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const feelWord = (avg: number) => FEELS[Math.max(0, Math.min(FEEL_MAX, Math.round(avg)))].toLowerCase();

/** All days from the first log to `end`, indexed by day number − FIRST. */
type Days = LoggedDay[];
const at = (D: Days, o: number) => D[o - FIRST];

/** Compare how often `outcome` happens on days where `group` is true vs false. Days where group is null are skipped. */
function compare(D: Days, end: number, group: (o: number) => boolean | null, outcome: (d: LoggedDay) => boolean) {
  let aN = 0, aY = 0, bN = 0, bY = 0;
  for (let o = FIRST + 2; o <= end; o++) {
    const d = at(D, o);
    if (!d?.log) continue;
    const g = group(o);
    if (g == null) continue;
    const y = outcome(d);
    if (g) { aN++; if (y) aY++; } else { bN++; if (y) bY++; }
  }
  return { aN, bN, a: aN ? aY / aN : 0, b: bN ? bY / bN : 0 };
}

/** The day before, but only if it was logged (otherwise we don't know what happened). */
const prevKnown = (D: Days, o: number) => (at(D, o - 1)?.log ? at(D, o - 1).f : null);

type Check = (D: Days, end: number) => Insight | null;

const CHECKS: Check[] = [
  // Dairy → breakouts the next day
  (D, end) => {
    const r = compare(D, end, (o) => prevKnown(D, o)?.dairy ?? null, (d) => d.log!.b);
    if (r.aN < MIN || r.bN < MIN || r.a < 1.5 * r.b || r.a - r.b < 0.08) return null;
    return { id: 'dairy', tag: 'Food', layer: 'break', to: '/food', title: 'Dairy shows up before breakouts',
      body: `Breakouts showed up on ${pct(r.a)} of days after dairy, vs ${pct(r.b)} after days without.`,
      strength: r.a / Math.max(r.b, 0.01), n: r.aN + r.bN };
  },
  // Skipped night routine → breakouts the next day
  (D, end) => {
    const r = compare(D, end, (o) => { const p = prevKnown(D, o); return p ? !p.nightRoutine : null; }, (d) => d.log!.b);
    if (r.aN < MIN || r.bN < MIN || r.a < 1.5 * r.b || r.a - r.b < 0.08) return null;
    return { id: 'night', tag: 'Skincare', layer: 'break', to: '/routine', title: 'Skipped nights come before breakouts',
      body: `After a night without your routine, breakouts showed up ${pct(r.a)} of the time, vs ${pct(r.b)} after nights you did it.`,
      strength: r.a / Math.max(r.b, 0.01), n: r.aN + r.bN };
  },
  // Travel → itch during or within 2 days of a trip
  (D, end) => {
    const near = (o: number) => [0, 1, 2].some((k) => at(D, o - k)?.f.travel);
    const r = compare(D, end, near, (d) => d.log!.i > 0);
    if (r.aN < MIN || r.bN < MIN || r.a < 1.5 * r.b || r.a - r.b < 0.1) return null;
    return { id: 'travel', tag: 'Travel', layer: 'travel', to: '/travel', title: 'Trips make you itchy',
      body: `You were itchy on ${pct(r.a)} of days during or just after a trip, vs ${pct(r.b)} at home.`,
      strength: r.a / Math.max(r.b, 0.01), n: r.aN + r.bN };
  },
  // Stressful day → rougher skin over the next 2 days
  (D, end) => {
    let aN = 0, aS = 0, bN = 0, bS = 0;
    for (let o = FIRST + 2; o <= end; o++) {
      const d = at(D, o);
      if (!d?.log) continue;
      const after = at(D, o - 1)?.f.stress || at(D, o - 2)?.f.stress;
      if (after) { aN++; aS += d.log.f; } else { bN++; bS += d.log.f; }
    }
    if (aN < 8 || bN < MIN) return null;
    const a = aS / aN, b = bS / bN;
    if (a - b < 0.5) return null;
    return { id: 'stress', tag: 'Notes', layer: 'core', to: '/notes', title: 'Stressful days, rougher skin',
      body: `In the 2 days after a stressful day your skin was mostly ${feelWord(a)}, vs mostly ${feelWord(b)} otherwise.`,
      strength: 1 + (a - b), n: aN + bN };
  },
  // New product: breakout days since starting vs the 4 weeks before
  (D, end) => {
    if (end < PRODUCT_DAY1 + 10) return null;
    const count = (from: number, to: number) => {
      let n = 0, b = 0;
      for (let o = from; o <= to; o++) { const d = at(D, o); if (d?.log) { n++; if (d.log.b) b++; } }
      return { n, b, rate: n ? b / n : 0 };
    };
    const before = count(PRODUCT_DAY1 - 28, PRODUCT_DAY1 - 1);
    const since = count(PRODUCT_DAY1, end);
    const day = Math.min(28, end - PRODUCT_DAY1 + 1);
    if (since.n < 8 || before.n < 8) return null;
    const helping = since.rate <= before.rate * 0.75;
    return { id: helping ? 'product' : 'product-tracking', tag: `Product · day ${day} of 28`, layer: 'break', to: '/compare',
      title: helping ? 'Your new cleanser is helping' : 'Tracking your new cleanser',
      body: `Breakouts on ${since.b} of ${since.n} logged days since you started, vs ${before.b} of ${before.n} in the 4 weeks before.`,
      strength: helping ? 1 + (before.rate - since.rate) * 5 : 0.6, n: since.n + before.n, progress: { day, of: 28 } };
  },
  // Sweets: honestly report when something made little difference
  (D, end) => {
    const r = compare(D, end, (o) => prevKnown(D, o)?.sweets ?? null, (d) => d.log!.b);
    if (r.aN < 40 || r.bN < 40 || Math.abs(r.a - r.b) >= 0.05) return null;
    return { id: 'sweets', tag: 'Food', layer: 'core', to: '/food', title: 'Sweets made little difference',
      body: `Breakouts after sweets: ${pct(r.a)}. Without: ${pct(r.b)}. About the same.`,
      strength: 0.5, n: r.aN + r.bN };
  },
  // Winter itch
  (D, end) => {
    const winter = (o: number) => { const m = fromOrd(o).m; return m === 0 || m === 1; };
    const r = compare(D, end, winter, (d) => d.log!.i > 0);
    if (r.aN < 30 || r.bN < 60 || r.a < 1.4 * r.b) return null;
    return { id: 'winter', tag: 'Season', layer: 'itch', to: '/calendar', title: 'Winter brings more itch',
      body: `You were itchy on ${pct(r.a)} of days in January and February, vs ${pct(r.b)} the rest of the year.`,
      strength: r.a / Math.max(r.b, 0.01), n: r.aN + r.bN };
  },
];

export function analyse(D: Days) {
  // Current patterns, strongest first.
  const current = CHECKS.map((c) => c(D, TODAY)).filter((x): x is Insight => !!x).sort((a, b) => b.strength - a.strength);

  // History: the first weekly checkpoint at which each pattern passed, with its wording at that time.
  const seen = new Set<string>();
  const history: RecordedInsight[] = [];
  const checkpoints: number[] = [];
  for (let o = FIRST + 28; o < TODAY; o += 7) checkpoints.push(o);
  checkpoints.push(TODAY);
  for (const cp of checkpoints) {
    for (const c of CHECKS) {
      const r = c(D, cp);
      if (r && r.id !== 'product-tracking' && !seen.has(r.id)) { seen.add(r.id); history.push({ ...r, date: cp }); }
    }
  }

  // Events: the 30th logged day, and the day the new product started.
  let logged = 0;
  for (let o = FIRST; o <= TODAY; o++) {
    if (at(D, o)?.log && ++logged === 30) {
      history.push({ id: 'milestone', tag: 'Milestone', layer: 'core', to: '/calendar', title: 'Your first 30 days logged',
        body: 'Enough days to start comparing. Patterns appear here once the numbers back them up.', strength: 0, n: 30, date: o });
      break;
    }
  }
  if (PRODUCT_DAY1 <= TODAY) {
    history.push({ id: 'product-start', tag: 'Product', layer: 'core', to: '/product', title: `Started ${PRODUCT_NAME}`,
      body: 'Day 1. Clearday compares the next 4 weeks with the 4 weeks before.', strength: 0, n: 0, date: PRODUCT_DAY1 });
  }
  // Itchy trips are noted until "Trips make you itchy" is established; after that only the calm exceptions.
  const tripPattern = history.find((h) => h.id === 'travel')?.date ?? Infinity;
  history.push(...tripNotes(D).filter((t) => t.date < tripPattern || t.title.startsWith('Skin stayed calm')), ...monthRecaps(D));
  history.sort((a, b) => b.date - a.date);
  return { current, history };
}

/** Current insights (strongest first) and the history of every insight recorded, newest first. */
export function useInsights() {
  const getDay = useDays();
  const { loggedAt, entry, food, routine, notes, bulk } = useStore();
  return useMemo(() => {
    const D: Days = [];
    for (let o = FIRST; o <= TODAY; o++) D.push(getDay(o));
    return analyse(D);
    // getDay reads these store values; recalculate when any of them change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loggedAt, entry, food, routine, notes, bulk]);
}

/** One note after each trip: was the skin itchy during it and in the 2 days after? */
function tripNotes(D: Days): RecordedInsight[] {
  const out: RecordedInsight[] = [];
  for (let o = FIRST; o <= TODAY; o++) {
    if (!at(D, o)?.f.travel || at(D, o - 1)?.f.travel) continue; // first day of a trip
    let end = o;
    while (end + 1 <= TODAY && at(D, end + 1)?.f.travel) end++;
    const noteDay = end + 2;
    if (noteDay > TODAY) break;
    let n = 0, itchy = 0;
    for (let k = o; k <= noteDay; k++) { const d = at(D, k); if (d?.log) { n++; if (d.log.i > 0) itchy++; } }
    if (n >= 2) {
      const len = end - o + 1;
      out.push(itchy >= 2
        ? { id: `trip-${o}`, tag: 'Travel', layer: 'itch', to: '/travel', title: 'Itchy after your trip',
            body: `Itchy on ${itchy} of ${n} logged days during your ${len}-day trip and the 2 days after.`, strength: 0, n, date: noteDay }
        : { id: `trip-${o}`, tag: 'Travel', layer: 'travel', to: '/travel', title: 'Skin stayed calm on your trip',
            body: `Itchy on ${itchy} of ${n} logged days during your ${len}-day trip and the 2 days after.`, strength: 0, n, date: noteDay });
    }
    o = end;
  }
  return out;
}

/** A recap at the end of a month that was clearly better or rougher than the 3 months before it. */
function monthRecaps(D: Days): RecordedInsight[] {
  const out: RecordedInsight[] = [];
  const avg = (y: number, m: number) => {
    let n = 0, s = 0;
    for (let d = 1; d <= daysIn(y, m); d++) { const x = at(D, ord(y, m, d)); if (x?.log) { n++; s += x.log.f; } }
    return n >= 10 ? s / n : null;
  };
  const first = fromOrd(FIRST), now = fromOrd(TODAY);
  for (let i = first.y * 12 + first.m + 3; i < now.y * 12 + now.m; i++) {
    const y = Math.floor(i / 12), m = i % 12;
    const cur = avg(y, m);
    const prev = [1, 2, 3].map((k) => avg(Math.floor((i - k) / 12), (i - k) % 12)).filter((x): x is number => x != null);
    if (cur == null || prev.length < 2) continue;
    const base = prev.reduce((a, b) => a + b, 0) / prev.length;
    const diff = base - cur; // positive = better (lower feel is better)
    // Only when the difference is big enough to change how it reads (e.g. "good" → "meh").
    if (Math.abs(diff) < 0.3 || feelWord(cur) === feelWord(base)) continue;
    const end = ord(y, m, daysIn(y, m));
    out.push({ id: `month-${i}`, tag: 'Month', layer: 'core', to: '/calendar',
      title: diff > 0 ? `${MONTHS[m]} was a better month` : `${MONTHS[m]} was a rougher month`,
      body: `Your skin was mostly ${feelWord(cur)} in ${MONTHS[m]}, vs mostly ${feelWord(base)} in the 3 months before.`,
      strength: 0, n: 0, date: end });
  }
  return out;
}
