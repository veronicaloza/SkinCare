import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Glyph from './Glyph';
import { CORES, FEEL_MAX, FEELS, parseCode } from '../glyph';
import { daysIn, isFuture, MONTHS, NOW } from '../history';
import { useCodeAt } from '../store';

/** A layer counts toward the month's glyph when it shows up on at least this share of logged days. */
const SHARE = 0.25;
const YEARS = [2024, 2025, 2026];

export interface MonthAverage {
  y: number;
  m: number;
  logged: number;
  /** Days in the month so far (all days for past months). */
  days: number;
  /** Average feel 0 (Great) … 3 (Rough), or null with nothing logged. */
  feel: number | null;
  breakoutDays: number;
  itchyDays: number;
  /** Typical itch level on itchy days, 1–3, or 0 if none. */
  itchLevel: number;
  travelDays: number;
}

export function average(codeAt: ReturnType<typeof useCodeAt>, y: number, m: number): MonthAverage {
  const days = y === NOW.y && m === NOW.m ? NOW.d : daysIn(y, m);
  const logs = [];
  for (let d = 1; d <= days; d++) {
    if (isFuture(y, m, d)) break;
    const c = codeAt(y, m, d);
    if (c) logs.push(parseCode(c));
  }
  const itchy = logs.filter((l) => l.i > 0);
  return {
    y, m, days, logged: logs.length,
    feel: logs.length ? logs.reduce((s, l) => s + l.f, 0) / logs.length : null,
    breakoutDays: logs.filter((l) => l.b).length,
    itchyDays: itchy.length,
    itchLevel: itchy.length ? Math.round(itchy.reduce((s, l) => s + l.i, 0) / itchy.length) : 0,
    travelDays: logs.filter((l) => l.t).length,
  };
}

/** Centre radius for an average feel, between the four fixed sizes. */
export function coreR(feel: number) {
  const lo = Math.floor(feel), hi = Math.min(FEEL_MAX, lo + 1), t = feel - lo;
  return CORES[lo] + (CORES[hi] - CORES[lo]) * t;
}

export function MonthGlyph({ a, size }: { a: MonthAverage; size: number }) {
  if (a.feel == null) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="11" fill="none" stroke="#d0d0d0" strokeWidth="0.8" />
      </svg>
    );
  }
  return (
    <Glyph size={size} r={coreR(a.feel)}
      breakouts={a.breakoutDays / a.logged >= SHARE}
      itch={a.itchyDays / a.logged >= SHARE ? a.itchLevel : false}
      travel={a.travelDays > 0} />
  );
}

/** One average glyph per month for a chosen year; tap a month to open its Wrapped recap. */
export default function MonthlyAverages() {
  const codeAt = useCodeAt();
  const navigate = useNavigate();
  const [year, setYear] = useState(NOW.y);
  const months = MONTHS.map((_, m) => average(codeAt, year, m));
  const pickYear = (y: number) => setYear(y);

  return (
    <section aria-label="Monthly averages" className="col" style={{ gap: 10, flexShrink: 0 }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: 20, lineHeight: '26px', fontWeight: 500 }}>Monthly averages</h2>
        <div role="radiogroup" aria-label="Year" className="row" style={{ gap: 4 }}>
          {YEARS.map((y) => (
            <button key={y} type="button" role="radio" aria-checked={year === y} onClick={() => pickYear(y)}
              style={{ height: 32, padding: '0 10px', borderRadius: 999, border: year === y ? 0 : '1.5px solid #e0e0e0', background: year === y ? '#000' : '#fff', color: year === y ? '#fff' : '#000', fontSize: 13, fontWeight: 600 }}>
              {y}
            </button>
          ))}
        </div>
      </div>

      <div role="group" aria-label={`Months of ${year}`} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
        {months.map((a) => {
          const empty = a.feel == null;
          return (
            <button key={a.m} type="button" disabled={empty}
              aria-label={`${MONTHS[a.m]} ${year}${empty ? ', nothing logged' : `: mostly ${FEELS[Math.round(a.feel!)].toLowerCase()}. Open ${MONTHS[a.m]} wrapped`}`}
              onClick={() => navigate(`/wrapped?y=${year}&m=${a.m}`)}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, padding: '8px 0 6px', borderRadius: 14, border: 0, background: 'transparent', color: empty ? '#b0b0b0' : '#000', cursor: empty ? 'default' : 'pointer' }}>
              <MonthGlyph a={a} size={44} />
              <span style={{ fontSize: 12, lineHeight: '16px', fontWeight: 400 }}>{MONTHS[a.m].slice(0, 3)}</span>
            </button>
          );
        })}
      </div>

    </section>
  );
}
