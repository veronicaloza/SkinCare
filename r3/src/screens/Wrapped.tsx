import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Glyph from '../components/Glyph';
import { Close } from '../components/Icons';
import { noteUnderline } from '../components/ui';
import { average, MonthGlyph } from '../components/MonthlyAverages';
import { CORES, FEEL_MAX, FEELS, ITCH, parseCode, type DayCode } from '../glyph';
import { MONTHS, NOW, offsetOf } from '../history';
import { useCodeAt, useDays } from '../store';
import { monthRecap, type Recap } from '../wrapped';

interface Slide { body: ReactNode; label: string }

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const word = (f: number) => FEELS[Math.round(f)].toLowerCase();
const dayName = (y: number, m: number, d: number) => new Date(y, m, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

/** Compare two counts in words: "3 fewer than October". */
function vs(now: number, before: number | null, monthName: string) {
  if (before == null) return null;
  if (now === before) return `Same as ${monthName}`;
  return `${Math.abs(now - before)} ${now < before ? 'fewer' : 'more'} than ${monthName}`;
}

/** A month's logs as a tap-through, story-style recap ("Wrapped"). Opened from Monthly averages. */
export default function Wrapped() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const getDay = useDays();
  const codeAt = useCodeAt();
  const y = Number(params.get('y') ?? NOW.y), m = Number(params.get('m') ?? NOW.m);
  const prevI = y * 12 + m - 1, py = Math.floor(prevI / 12), pm = prevI % 12;

  const r = useMemo(() => monthRecap(getDay, y, m), [y, m]); // eslint-disable-line react-hooks/exhaustive-deps
  const prev = useMemo(() => monthRecap(getDay, py, pm), [py, pm]); // eslint-disable-line react-hooks/exhaustive-deps
  // This month and the one before it, for the comparison charts
  const recent = useMemo(() => (prev.logged ? [prev, r] : [r]), [prev, r]);
  const avg = average(codeAt, y, m);
  const slides = buildSlides(r, prev.logged ? prev : null, avg, recent);
  const [k, setK] = useState(0);
  const s = slides[Math.min(k, slides.length - 1)];
  const ink = '#000';

  const close = () => (window.history.length > 1 ? navigate(-1) : navigate('/key'));
  const next = () => (k < slides.length - 1 ? setK(k + 1) : close());
  const back = () => setK(Math.max(0, k - 1));

  return (
    <main className="screen" aria-roledescription="story" aria-label={`${MONTHS[m]} ${y} wrapped`}
      style={{ background: '#fff', color: ink, padding: '52px 24px 32px', gap: 0 }}>
      {/* Progress: one segment per slide */}
      <div className="row" style={{ gap: 4, position: 'relative', zIndex: 3 }} aria-hidden="true">
        {slides.map((_, i) => (
          <span key={i} style={{ flex: 1, height: 4, borderRadius: 999, background: ink, opacity: i <= k ? 0.9 : 0.25 }} />
        ))}
      </div>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', margin: '12px 0 0', position: 'relative', zIndex: 3 }}>
        <span style={{ fontSize: 14, fontWeight: 600 }}>{MONTHS[m]} {y} · wrapped</span>
        <button type="button" onClick={close} aria-label="Close"
          style={{ width: 44, height: 44, borderRadius: 999, border: `1.5px solid ${ink}`, background: 'transparent', color: ink, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>
          <Close />
        </button>
      </div>

      {/* Tap left to go back, right to go on (behind the content) */}
      <button type="button" aria-label="Previous" onClick={back} disabled={k === 0}
        style={{ position: 'absolute', left: 0, top: 110, bottom: 0, width: '35%', border: 0, background: 'transparent', zIndex: 1, cursor: k ? 'w-resize' : 'default' }} />
      <button type="button" aria-label={k < slides.length - 1 ? 'Next' : 'Finish'} onClick={next}
        style={{ position: 'absolute', right: 0, top: 110, bottom: 0, width: '65%', border: 0, background: 'transparent', zIndex: 1, cursor: 'e-resize' }} />

      <section key={k} aria-live="polite" aria-label={s.label} className="col wrapped-slide"
        style={{ flex: 1, justifyContent: 'flex-start', paddingTop: 28, gap: 16, position: 'relative', zIndex: 2, pointerEvents: 'none', minHeight: 0 }}>
        {s.body}
      </section>

    </main>
  );
}

/** A month's count as a share of its logged days. */
const share = (f: (x: Recap) => number) => (x: Recap) => (x.logged ? f(x) / x.logged : 0);
const pct = (f: (x: Recap) => number) => (x: Recap) => `${Math.round(f(x) * 100)}%`;
const maxOf = (rows: Recap[], f: (x: Recap) => number) => Math.max(0.01, ...rows.map(f));

/** How this month compares with the previous one (higher score = better), e.g. "Better skin than September." */
function diffNote(rows: Recap[], cur: Recap, score: (x: Recap) => number | null, better: string, worse: string, same = 0.03) {
  const before = rows.find((x) => x !== cur);
  if (!before || !cur.logged) return null;
  const a = score(cur), b = score(before);
  if (a == null || b == null) return null;
  const name = MONTHS[before.m];
  return Math.abs(a - b) < same ? `About the same as ${name}.` : `${a > b ? better : worse} than ${name}.`;
}

/** Bars for this month and the previous one: this month black, the previous grey, values labelled. */
function Compare({ title, rows, current, value, max, show, note }: {
  title: string; rows: Recap[]; current: Recap; value: (x: Recap) => number | null; max: number; show: (x: Recap) => string; note?: string | null;
}) {
  if (rows.length < 2) return null;
  return (
    <div className="col" style={{ gap: 6, marginTop: 6 }} role="img"
      aria-label={`${title}: ${rows.map((x) => `${MONTHS[x.m]} ${show(x)}`).join(', ')}`}>
      <span style={{ fontSize: 13, lineHeight: '18px', fontWeight: 600, color: '#5c5c5c' }}>{title}</span>
      {rows.map((x) => {
        const cur = x === current, v = value(x);
        return (
          <div key={`${x.y}-${x.m}`} className="row" style={{ gap: 10, alignItems: 'center', fontSize: 13, lineHeight: '18px', fontWeight: cur ? 600 : 400, color: cur ? '#000' : '#5c5c5c' }}>
            <span style={{ width: 30 }}>{MONTHS[x.m].slice(0, 3)}</span>
            <span style={{ flex: 1, height: 10 }}>
              <span style={{ display: 'block', height: '100%', borderRadius: 999, minWidth: v ? 4 : 0, width: `${v == null ? 0 : Math.min(1, v / max) * 100}%`, background: cur ? '#000' : '#d6d6d6' }} />
            </span>
            <span style={{ width: 52, textAlign: 'right' }}>{show(x)}</span>
          </div>
        );
      })}
      {note && <span style={{ fontSize: 15, lineHeight: '21px', fontWeight: 600, marginTop: 4 }}>{note}</span>}
    </div>
  );
}

const Big = ({ children }: { children: ReactNode }) => (
  <span style={{ fontSize: 64, lineHeight: '68px', fontWeight: 600, letterSpacing: '-0.04em' }}>{children}</span>
);
const Title = ({ children }: { children: ReactNode }) => (
  <span style={{ fontSize: 30, lineHeight: '36px', fontWeight: 500, letterSpacing: '-0.02em' }}>{children}</span>
);
const Line = ({ children }: { children: ReactNode }) => (
  <span style={{ fontSize: 18, lineHeight: '26px', fontWeight: 500 }}>{children}</span>
);
const DayGlyph = ({ log, size }: { log: DayCode; size: number }) => (
  <Glyph size={size} disc r={CORES[log.f]} breakouts={log.b} itch={log.i || false} travel={log.t} />
);

function buildSlides(r: Recap, prev: Recap | null, avg: ReturnType<typeof average>, recent: Recap[]): Slide[] {
  const mn = MONTHS[r.m], pmn = prev ? MONTHS[prev.m] : '';
  const soFar = r.y === NOW.y && r.m === NOW.m;
  const out: Slide[] = [];

  out.push({ label: 'Intro', body: (
    <>
      <span style={{ fontSize: 16, fontWeight: 600, color: '#5c5c5c' }}>Your {mn}{soFar ? ' so far' : ''}</span>
      <Title>{r.avgFeel == null ? 'Nothing logged yet' : <>Your skin was mostly <b style={{ fontWeight: 600 }}>{word(r.avgFeel)}</b>.</>}</Title>
      <div style={{ alignSelf: 'center', margin: '8px 0' }}><MonthGlyph a={avg} size={180} /></div>
      {r.avgFeel != null && recent.length > 1 && (
        <Compare title="Average skin" rows={recent} value={(x) => (x.avgFeel == null ? null : FEEL_MAX - x.avgFeel)} max={FEEL_MAX}
          show={(x) => (x.avgFeel == null ? '—' : FEELS[Math.round(x.avgFeel)])} current={r}
          note={diffNote(recent, r, (x) => (x.avgFeel == null ? null : -Math.round(x.avgFeel)), 'Better skin', 'Rougher skin', 0.5)} />
      )}
    </>
  ) });

  if (!r.logged) return out;

  out.push({ label: 'Days logged', body: (
    <>
      <Line>You logged</Line>
      <Big>{r.logged}<span style={{ fontSize: 34 }}> / {r.days}</span></Big>
      <Title>days in {mn}.</Title>
      {r.streak >= 3 && <Line>Your longest run: <b>{r.streak} days in a row</b>.</Line>}
      <Compare title="Share of days logged" rows={recent} current={r} value={(x) => x.logged / x.days} max={1} show={pct((x) => x.logged / x.days)}
        note={diffNote(recent, r, (x) => x.logged / x.days, 'You logged more', 'You logged less')} />
    </>
  ) });

  if (r.best && r.roughest && r.best.d !== r.roughest.d) {
    out.push({ label: 'Best and roughest day', body: (
      <>
        <Title>Your best and roughest days</Title>
        {[['Best', r.best], ['Roughest', r.roughest]].map(([t, d]) => {
          const day = d as typeof r.best;
          return (
            <div key={t as string} className="row" style={{ gap: 14 }}>
              <DayGlyph log={day!.log!} size={72} />
              <span className="col">
                <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{t as string}</span>
                <span style={{ fontSize: 20, lineHeight: '26px', fontWeight: 600, ...noteUnderline(day!.note) }}>{dayName(r.y, r.m, day!.d)}</span>
                <span style={{ fontSize: 15 }}>{FEELS[day!.log!.f]} skin{day!.log!.b ? ' · breakouts' : ''}{day!.log!.i ? ` · ${ITCH[day!.log!.i - 1].toLowerCase()} itch` : ''}</span>
              </span>
            </div>
          );
        })}
      </>
    ) });
  }

  out.push({ label: 'Breakouts', body: (
    <>
      <Big>{r.breakoutDays}</Big>
      <Title>{r.breakoutDays === 1 ? 'day' : 'days'} with new breakouts.</Title>
      {vs(r.breakoutDays, prev?.breakoutDays ?? null, pmn) && <Line>{vs(r.breakoutDays, prev!.breakoutDays, pmn)}.</Line>}
      {r.afterDairy && r.afterDairy.yes / r.afterDairy.ofYes > r.afterDairy.no / Math.max(1, r.afterDairy.ofNo) && (
        <Line>After dairy, breakouts showed up on <b>{r.afterDairy.yes} of {r.afterDairy.ofYes}</b> days. Without it: {r.afterDairy.no} of {r.afterDairy.ofNo}.</Line>
      )}
      <Compare title="Breakout days, share of logged days" rows={recent} current={r} value={share((x) => x.breakoutDays)} max={maxOf(recent, share((x) => x.breakoutDays))} show={pct(share((x) => x.breakoutDays))} />
    </>
  ) });

  out.push({ label: 'Itch', body: (
    <>
      <Big>{r.itchyDays}</Big>
      <Title>itchy or dry {r.itchyDays === 1 ? 'day' : 'days'}{r.itchyDays ? <>, mostly <b style={{ fontWeight: 600 }}>{ITCH[r.itchLevel - 1].toLowerCase()}</b></> : ''}.</Title>
      {vs(r.itchyDays, prev?.itchyDays ?? null, pmn) && <Line>{vs(r.itchyDays, prev!.itchyDays, pmn)}.</Line>}
      <Compare title="Itchy or dry days, share of logged days" rows={recent} current={r} value={share((x) => x.itchyDays)} max={maxOf(recent, share((x) => x.itchyDays))} show={pct(share((x) => x.itchyDays))} />
    </>
  ) });

  if (r.travelDays) {
    out.push({ label: 'Travel', body: (
      <>
        <Big>{r.travelDays}</Big>
        <Title>{r.travelDays === 1 ? 'day' : 'days'} away, over {plural(r.trips, 'trip')}.</Title>
        {r.tripItchy.of > 0 && <Line>During and just after, you were itchy on <b>{r.tripItchy.itchy} of {r.tripItchy.of}</b> logged days.</Line>}
      </>
    ) });
  }

  out.push({ label: 'Habits', body: (
    <>
      <Title>Your {mn} habits</Title>
      <div className="col" style={{ gap: 12 }}>
        <Line><b>{r.nightsDone} of {r.nightsLogged}</b> nights with your full routine</Line>
        <Line><b>{plural(r.dairyDays, 'day')}</b> with dairy</Line>
        <Line><b>{r.avgCoffee.toFixed(1)}</b> caffeinated drinks a day on average</Line>
        {r.stressDays > 0 && <Line><b>{plural(r.stressDays, 'stressful day')}</b> noted</Line>}
      </div>
      <Compare title="Nights with your full routine" rows={recent} current={r} value={share((x) => x.nightsDone)} max={1} show={pct(share((x) => x.nightsDone))}
        note={diffNote(recent, r, share((x) => x.nightsDone), 'A more regular routine', 'A less regular routine')} />
    </>
  ) });

  out.push({ label: 'Your month in glyphs', body: <Mosaic r={r} /> });
  return out;
}

/** The whole month as glyphs, plus the most common day and links out. */
function Mosaic({ r }: { r: Recap }) {
  const common = r.commonCode ? parseCode(r.commonCode) : null;
  return (
    <>
      <Title>{MONTHS[r.m]} in glyphs</Title>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', rowGap: 6 }}>
        {Array.from({ length: offsetOf(r.y, r.m) }, (_, i) => <span key={`b${i}`} />)}
        {r.list.map((x) => (
          <span key={x.d} style={{ display: 'flex', justifyContent: 'center' }}>
            {x.log ? <DayGlyph log={x.log} size={36} /> : (
              <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="11" fill="#e6e6e6" /></svg>
            )}
          </span>
        ))}
      </div>
      {common && (
        <Line>Your most common day: <b>{FEELS[common.f].toLowerCase()} skin{common.b ? ', breakouts' : ''}{common.i ? `, ${ITCH[common.i - 1].toLowerCase()} itch` : ''}{!common.b && !common.i ? ', nothing new' : ''}</b> ({plural(r.commonCount, 'day')}).</Line>
      )}
      <div className="row" style={{ gap: 8, pointerEvents: 'auto' }}>
        <Link to={`/calendar?y=${r.y}&m=${r.m}`} className="cta ghost" style={{ flex: 1, height: 52 }}>Open in calendar</Link>
      </div>
    </>
  );
}
