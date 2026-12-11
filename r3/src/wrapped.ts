/** Numbers for a month's "Wrapped" recap, all counted from that month's logged days. */
import type { DayCode } from './glyph';
import { daysIn, isFuture, ord } from './history';
import type { LoggedDay } from './store';

export interface RecapDay { d: number; log: DayCode | null; f: LoggedDay['f']; note: boolean }

export interface Recap {
  y: number;
  m: number;
  /** Days in the month so far. */
  days: number;
  logged: number;
  /** Longest run of logged days in a row. */
  streak: number;
  avgFeel: number | null;
  best: RecapDay | null;
  roughest: RecapDay | null;
  breakoutDays: number;
  itchyDays: number;
  /** Typical itch level on itchy days (1–3), or 0. */
  itchLevel: number;
  travelDays: number;
  trips: number;
  /** Logged travel days (and the 2 days after a trip) that were itchy, of how many. */
  tripItchy: { itchy: number; of: number };
  dairyDays: number;
  /** Breakouts the day after dairy vs after no dairy, when both groups have at least 3 days. */
  afterDairy: { yes: number; ofYes: number; no: number; ofNo: number } | null;
  nightsDone: number;
  nightsLogged: number;
  stressDays: number;
  avgCoffee: number;
  /** The glyph that came up most often. */
  commonCode: string | null;
  commonCount: number;
  list: RecapDay[];
}

/** "Badness" of a day, to pick the best and roughest: feel first, then breakouts and itch. */
const score = (l: DayCode) => l.f * 10 + (l.b ? 3 : 0) + l.i;

export function monthRecap(getDay: (o: number) => LoggedDay, y: number, m: number): Recap {
  const list: RecapDay[] = [];
  for (let d = 1; d <= daysIn(y, m); d++) {
    if (isFuture(y, m, d)) break;
    const day = getDay(ord(y, m, d));
    list.push({ d, log: day.log, f: day.f, note: day.note });
  }
  const logged = list.filter((x) => x.log);

  let streak = 0, run = 0;
  for (const x of list) { run = x.log ? run + 1 : 0; streak = Math.max(streak, run); }

  const best = logged.reduce<RecapDay | null>((a, x) => (!a || score(x.log!) < score(a.log!) ? x : a), null);
  const roughest = logged.reduce<RecapDay | null>((a, x) => (!a || score(x.log!) > score(a.log!) ? x : a), null);
  const itchy = logged.filter((x) => x.log!.i > 0);

  // Trips: runs of travel days. Itch counted on trip days and the 2 days after.
  let trips = 0;
  const nearTrip = new Set<number>();
  list.forEach((x, k) => {
    if (x.f.travel && !(list[k - 1]?.f.travel)) trips++;
    if (x.f.travel) [0, 1, 2].forEach((j) => nearTrip.add(x.d + j));
  });
  const tripLogged = logged.filter((x) => nearTrip.has(x.d));

  // Breakouts the day after dairy vs not (both days logged).
  let yes = 0, ofYes = 0, no = 0, ofNo = 0;
  logged.forEach((x) => {
    const prev = list.find((p) => p.d === x.d - 1);
    if (!prev?.log) return;
    if (prev.f.dairy) { ofYes++; if (x.log!.b) yes++; } else { ofNo++; if (x.log!.b) no++; }
  });

  const counts = new Map<string, number>();
  logged.forEach((x) => { const c = `${x.log!.f}${x.log!.b ? 1 : 0}${x.log!.i}${x.log!.t ? 1 : 0}`; counts.set(c, (counts.get(c) ?? 0) + 1); });
  let commonCode: string | null = null, commonCount = 0;
  counts.forEach((n, c) => { if (n > commonCount) { commonCode = c; commonCount = n; } });

  return {
    y, m, days: list.length, logged: logged.length, streak,
    avgFeel: logged.length ? logged.reduce((s, x) => s + x.log!.f, 0) / logged.length : null,
    best, roughest,
    breakoutDays: logged.filter((x) => x.log!.b).length,
    itchyDays: itchy.length,
    itchLevel: itchy.length ? Math.round(itchy.reduce((s, x) => s + x.log!.i, 0) / itchy.length) : 0,
    travelDays: list.filter((x) => x.f.travel).length,
    trips,
    tripItchy: { itchy: tripLogged.filter((x) => x.log!.i > 0).length, of: tripLogged.length },
    dairyDays: logged.filter((x) => x.f.dairy).length,
    afterDairy: ofYes >= 3 && ofNo >= 3 ? { yes, ofYes, no, ofNo } : null,
    nightsDone: logged.filter((x) => x.f.nightRoutine).length,
    nightsLogged: logged.length,
    stressDays: list.filter((x) => x.f.stress).length,
    avgCoffee: logged.length ? logged.reduce((s, x) => s + x.f.coffee, 0) / logged.length : 0,
    commonCode, commonCount, list,
  };
}
