import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Glyph from '../components/Glyph';
import Nav, { LogButton } from '../components/Nav';
import { noteUnderline, PageHeader } from '../components/ui';
import { Chevron } from '../components/Icons';
import { COLORS, CORES, FEELS, parseCode, type DayCode } from '../glyph';
import { MONTHS, NOW, ord } from '../history';
import { useCodeAt, useNoteOn, useStore } from '../store';
import { average, MonthGlyph, type MonthAverage } from '../components/MonthlyAverages';
import { useInsights, type Layer } from '../insights';

const WEEKDAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
/** Only this week and last week are compared. */
const WEEKS = 2;

interface Day { date: Date; log: DayCode | null }
interface Week { start: Date; days: Day[]; logged: DayCode[]; avg: number | null; breakouts: number; itchy: number; travel: number }

/** Average feel rounded to a word (0 Great … 4 Rough). */
const feelWord = (avg: number) => FEELS[Math.round(avg)];

/** Days from Monday to today, inclusive (Mon = 1 … Sun = 7). */
const ELAPSED = ((new Date(NOW.y, NOW.m, NOW.d).getDay() + 6) % 7) + 1;

/** Monday-to-Sunday weeks: index 0 = this week, 1 = last week, …
 *  Stats only count Monday up to today's weekday, so both weeks cover the same days. */
function buildWeeks(codeAt: ReturnType<typeof useCodeAt>): Week[] {
  return Array.from({ length: WEEKS }, (_, w) => {
    const days: Day[] = Array.from({ length: 7 }, (_, k) => {
      const date = new Date(NOW.y, NOW.m, NOW.d - (ELAPSED - 1) - w * 7 + k);
      const c = w === 0 && k >= ELAPSED ? null : codeAt(date.getFullYear(), date.getMonth(), date.getDate());
      return { date, log: c ? parseCode(c) : null };
    });
    const logged = days.slice(0, ELAPSED).flatMap((d) => (d.log ? [d.log] : []));
    return {
      start: days[0].date, days, logged,
      avg: logged.length ? logged.reduce((s, l) => s + l.f, 0) / logged.length : null,
      breakouts: logged.filter((l) => l.b).length,
      itchy: logged.filter((l) => l.i > 0).length,
      travel: logged.filter((l) => l.t).length,
    };
  });
}

export default function Home() {
  const { name, loggedAt } = useStore();
  const { current: patterns } = useInsights();
  const codeAt = useCodeAt();
  const noteOn = useNoteOn();
  const date = new Date(NOW.y, NOW.m, NOW.d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }).replace(/^(\w+)/, '$1,');

  const weeks = buildWeeks(codeAt);
  const [thisW, lastW] = weeks;

  // Skin: lower feel index = better skin.
  const skinDelta = thisW.avg != null && lastW.avg != null ? lastW.avg - thisW.avg : 0;
  const skinTrend = Math.abs(skinDelta) < 0.25 ? 'About the same as last week' : skinDelta > 0 ? 'Better than last week' : 'Rougher than last week';

  return (
    <main className="screen tabbed" style={{ gap: 14 }}>
      {/* Profile left · greeting centred · log button right */}
      <PageHeader
        left={
          <Link to="/profile" aria-label={`Profile: ${name}`}
            style={{ width: 44, height: 44, borderRadius: 999, background: '#FF99DD', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', fontSize: 18, fontWeight: 600 }}>
            {name.charAt(0)}
          </Link>
        }
        title={`Hey ${name},`}
        subtitle={`${date}${loggedAt ? ' · logged' : ''}`}
        right={<LogButton />} />

      <div className="no-bar" style={{ flex: 1, minHeight: 0, overflowY: 'auto', margin: '0 -24px', padding: '4px 24px 8px', display: 'flex', flexDirection: 'column', gap: 24 }}>

        {/* ---- Trends: this week vs last week ---- */}
        <section aria-label="This week compared with the same days last week" style={{ flexShrink: 0 }}>
          <div className="grid2" style={{ gap: 8 }}>
            <Trend label="Skin overall" value={thisW.avg != null ? feelWord(thisW.avg) : '—'}
              change={skinTrend} good={skinDelta > 0.25 ? true : skinDelta < -0.25 ? false : null}
              dir={skinDelta > 0.25 ? 'up' : skinDelta < -0.25 ? 'down' : 'same'}
              icon={<Dot r={thisW.avg != null ? CORES[Math.round(thisW.avg)] : CORES[2]} />} />
            <Trend label="Breakout days" value={String(thisW.breakouts)} {...countChange(thisW.breakouts, lastW.breakouts)}
              icon={<Ring color={COLORS.break} />} />
            <Trend label="Itchy or dry days" value={String(thisW.itchy)} {...countChange(thisW.itchy, lastW.itchy)}
              icon={<Ring color={COLORS.itch} dash="2.6 1.8" />} />
            <WrappedTile month={average(codeAt, NOW.y, NOW.m)} />
          </div>
        </section>

        {/* ---- This week's logs ---- */}
        <section aria-label="This week" style={{ flexShrink: 0 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', background: '#f0f0f0', borderRadius: 22, padding: '14px 4px 12px' }}>
            {thisW.days.map(({ date: d, log }, k) => {
              const today = k === ELAPSED - 1;
              if (k >= ELAPSED) {
                // Later this week: not loggable yet, so a tap opens the calendar instead.
                return (
                  <Link key={k} to="/calendar" className="col" style={{ alignItems: 'center', gap: 4, color: '#9a9a9a', textDecoration: 'none' }}
                    aria-label={`${d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}: upcoming, open calendar`}>
                    <span style={{ fontSize: 11, lineHeight: '14px', fontWeight: 500 }}>{WEEKDAY[d.getDay()]}</span>
                    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="11" fill="none" stroke="#d0d0d0" strokeWidth="0.8" /></svg>
                    <span style={{ fontSize: 11, lineHeight: '13px' }}>{d.getDate()}</span>
                  </Link>
                );
              }
              return (
                <Link key={k} to={log ? `/day?o=${ord(d.getFullYear(), d.getMonth(), d.getDate())}` : today ? '/entry' : '/calendar'}
                  aria-label={`${d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}: ${log ? `${FEELS[log.f].toLowerCase()} skin` : today ? 'not logged yet, log today' : 'not logged'}`}
                  aria-current={today ? 'date' : undefined}
                  className="col" style={{ alignItems: 'center', gap: 4, textDecoration: 'none', color: '#000',
                    // Today: a lighter (white) pill behind the whole column instead of an underline.
                    ...(today ? { background: '#fff', borderRadius: 16, margin: '-8px 2px', padding: '8px 0' } : null) }}>
                  <span style={{ fontSize: 11, lineHeight: '14px', color: '#5c5c5c', fontWeight: today ? 700 : 500 }}>{WEEKDAY[d.getDay()]}</span>
                  {log ? (
                    <Glyph size={40} r={CORES[log.f]} breakouts={log.b} itch={log.i || false} travel={log.t} />
                  ) : (
                    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
                      <circle cx="20" cy="20" r="11" fill="none" stroke="#000" strokeWidth="0.8" strokeDasharray="1.6 1.6" />
                      {today && <path d="M20 15v10M15 20h10" stroke="#000" strokeWidth="1.4" strokeLinecap="round" />}
                    </svg>
                  )}
                  <span style={{ fontSize: 11, lineHeight: '13px', fontWeight: today ? 700 : 400, ...noteUnderline(!!log && noteOn(ord(d.getFullYear(), d.getMonth(), d.getDate()))) }}>{d.getDate()}</span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* ---- Patterns ---- */}
        <section aria-labelledby="week-insights" className="col" style={{ gap: 10, flexShrink: 0 }}>
          <h2 id="week-insights" style={{ margin: 0, fontSize: 20, lineHeight: '26px', fontWeight: 500 }}>This week’s insights</h2>
          {/* The 3 strongest patterns, calculated from your logs */}
          {patterns.slice(0, 3).map((p, i) => (
            <div key={p.id} className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
            {/* Rank sits outside the card */}
            <span aria-hidden="true" style={{ width: 16, flexShrink: 0, paddingTop: 14, fontSize: 20, lineHeight: '24px', fontWeight: 500, textAlign: 'center' }}>{i + 1}</span>
            <Insight to={p.to} title={p.title} body={p.body} n={p.n} tint={TINT[p.layer]} ink={INK[p.layer]}
              // "Product · day 23 of 28" → subtopic "Product" under the icon, "day 23 of 28" above the title.
              topic={p.tag.split(' · ')[0]}
              tag={p.tag.split(' · ').slice(1).join(' · ').toUpperCase()}
              viz={p.progress ? <Progress value={p.progress.day} max={p.progress.of} color={INK[p.layer]} /> : layerViz(p.layer, INK[p.layer])} />
            </div>
          ))}
        </section>



      </div>

      <Nav active="home" />
    </main>
  );
}

/** "2 fewer than last week" etc. Fewer breakouts / itchy days is good. */
function countChange(now: number, before: number): { change: string; good: boolean | null; dir: 'up' | 'down' | 'same' } {
  if (now === before) return { change: 'Same as last week', good: null, dir: 'same' };
  const n = Math.abs(now - before);
  return { change: `${n} ${now < before ? 'fewer' : 'more'} than last week`, good: now < before, dir: now < before ? 'down' : 'up' };
}

/** Stat tile with a this-week value and a change vs last week (arrow + words, never color alone). */
/** Link to this month's Wrapped recap, laid out like the trend tiles (same rows, so everything lines up). */
function WrappedTile({ month }: { month: MonthAverage }) {
  const name = MONTHS[NOW.m];
  return (
    <Link to={`/wrapped?y=${NOW.y}&m=${NOW.m}`} className="col" aria-label={`Open ${name} wrapped`}
      style={{ border: '1.5px solid #000', borderRadius: 18, padding: '12px 14px', gap: 6, background: '#000', color: '#fff', textDecoration: 'none' }}>
      <span className="row" aria-hidden="true" style={{ height: 24, justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 12, lineHeight: '16px', color: '#bdbdbd' }}>{name}</span>
        <span style={{ width: 24, height: 24, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {month.feel != null ? <MonthGlyph a={month} size={24} /> : null}
        </span>
      </span>
      <span className="row" aria-hidden="true" style={{ height: 32, gap: 8, alignItems: 'center' }}>
        <span style={{ fontSize: 26, lineHeight: '32px', fontWeight: 500, letterSpacing: '-0.01em' }}>Wrapped</span>
        <Chevron size={16} style={{ marginLeft: 'auto' }} />
      </span>
    </Link>
  );
}

function Trend({ label, value, change, dir, icon }: { label: string; value: string; change: string; good?: boolean | null; dir: 'up' | 'down' | 'same'; icon?: ReactNode }) {
  // The arrow, then the value. The arrow shows which way it moved: up, down, or right for no change.
  // The words ("Better than last week") are kept for screen readers and the hover tooltip.
  return (
    <div className="col" role="group" aria-label={`${label}: ${value}, ${change.toLowerCase()}`}
      // Fixed rows so every tile lines up: a 24px label row (with a fixed 24px icon slot) and a 32px value row.
      style={{ border: '1.5px solid #000', borderRadius: 18, padding: '12px 14px', gap: 6 }}>
      <span className="row" aria-hidden="true" style={{ height: 24, justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 12, lineHeight: '16px', color: '#5c5c5c' }}>{label}</span>
        <span style={{ width: 24, height: 24, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{icon}</span>
      </span>
      <span className="row" aria-hidden="true" style={{ height: 32, gap: 8, alignItems: 'center' }}>
        {/* One arrow for every tile: same black circle and drawn arrow, only rotated (up, right, down). */}
        <span title={change} style={{ width: 22, height: 22, borderRadius: 999, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#000', color: '#fff' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
            style={{ transform: `rotate(${dir === 'up' ? 0 : dir === 'same' ? 90 : 180}deg)` }}>
            <path d="M12 19V5M6 11l6-6 6 6" />
          </svg>
        </span>
        <span style={{ fontSize: 26, lineHeight: '32px', fontWeight: 500, letterSpacing: '-0.01em' }}>{value}</span>
      </span>
    </div>
  );
}

/** Each pattern card takes its layer's full colour. Only black text is readable on all four
 *  (red 5.3:1, purple 6.1:1, green 6.5:1, pink 10.9:1), so every line on the card is black. */
/** Card fills: brighter, fully saturated versions of the key colours (lightness raised, not faded), so black text reads at 8.1:1 or more. */
const TINT: Record<Layer, string> = { core: '#FF7A4D', break: '#A796FF', itch: '#FF99DD', travel: '#B2D13C' };
/** Text colour per card: black on every card. */
const INK: Record<Layer, string> = { core: '#000', break: '#000', itch: '#000', travel: '#000' };

function Insight({ to, tag, topic, title, body, viz, n, tint = '#f0f0f0', ink = '#000' }: { to: string; tag: string; topic: string; title: string; body: ReactNode; viz: ReactNode; n?: number; tint?: string; ink?: string }) {
  return (
    <Link to={to} className="row" style={{ flex: 1, minWidth: 0, gap: 14, alignItems: 'flex-start', textDecoration: 'none', color: ink, background: tint, borderRadius: 20, padding: 14 }}>
      {/* Icon in the card's own colour (drawn in the text colour), with its subtopic underneath */}
      <span className="col" style={{ width: 52, alignItems: 'center', gap: 4, flexShrink: 0 }}>
        <span style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{viz}</span>
        <span style={{ fontSize: 10, lineHeight: '13px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', textAlign: 'center' }}>{topic}</span>
      </span>
      <span className="col" style={{ flex: 1, gap: 3, minWidth: 0 }}>
        {tag ? <span style={{ fontSize: 11, lineHeight: '14px', fontWeight: 600, letterSpacing: '0.06em', opacity: 0.7 }}>{tag}</span> : null}
        <span style={{ fontSize: 16, lineHeight: '21px', fontWeight: 600 }}>{title}</span>
        <span style={{ fontSize: 14, lineHeight: '20px' }}>{body}</span>
        {n ? <span style={{ fontSize: 12, lineHeight: '16px', marginTop: 2, opacity: 0.7 }}>Based on {n} logged days</span> : null}
      </span>
      <Chevron size={16} style={{ marginTop: 14, flexShrink: 0 }} />
    </Link>
  );
}

const Dot = ({ r, size = 24, color = COLORS.core }: { r: number; size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r={r * 0.75} fill={color} /></svg>
);
const Ring = ({ color, dash, size = 24, w = 1.8 }: { color: string; dash?: string; size?: number; w?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke={color} strokeWidth={w} strokeDasharray={dash} strokeLinecap="round" /></svg>
);
const Progress = ({ value, max, color = '#000' }: { value: number; max: number; color?: string }) => (
  <svg width="40" height="40" viewBox="0 0 40 40" role="img" aria-label={`Day ${value} of ${max}`}>
    <circle cx="20" cy="20" r="15" fill="none" stroke={color} strokeOpacity="0.3" strokeWidth="4" />
    <circle cx="20" cy="20" r="15" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"
      strokeDasharray={`${(value / max) * 94.25} 94.25`} transform="rotate(-90 20 20)" />
  </svg>
);

/** The mark of the glyph layer an insight is about, drawn in the card's text colour. */
function layerViz(layer: Layer, color: string) {
  if (layer === 'core') return <Dot r={CORES[2] + 1.5} size={40} color={color} />;
  if (layer === 'break') return <Ring color={color} size={40} w={2} />;
  if (layer === 'itch') return <Ring color={color} dash="2.6 1.8" size={40} w={2.2} />;
  return <Ring color={color} dash="0.01 3.2" size={40} w={2.4} />;
}
