import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Glyph from '../components/Glyph';
import Nav, { LogButton } from '../components/Nav';
import { Chevron } from '../components/Icons';
import { COLORS, CORES, FEELS, parseCode, type DayCode } from '../glyph';
import { NOW } from '../history';
import { useCodeAt, useStore } from '../store';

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
  const codeAt = useCodeAt();
  const date = new Date(NOW.y, NOW.m, NOW.d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }).replace(/^(\w+)/, '$1,');

  const weeks = buildWeeks(codeAt);
  const [thisW, lastW] = weeks;

  // Skin: lower feel index = better skin.
  const skinDelta = thisW.avg != null && lastW.avg != null ? lastW.avg - thisW.avg : 0;
  const skinTrend = Math.abs(skinDelta) < 0.25 ? 'About the same as last week' : skinDelta > 0 ? 'Better than last week' : 'Rougher than last week';

  return (
    <main className="screen tabbed" style={{ gap: 14 }}>
      {/* Reminders left · greeting centred · log button right */}
      <div style={{ display: 'grid', gridTemplateColumns: '44px 1fr 44px', alignItems: 'center', gap: 8 }}>
        {/* Profile: same 44px circle as the + on the right */}
        <Link to="/profile" aria-label={`Profile: ${name}`}
          style={{ justifySelf: 'start', width: 44, height: 44, borderRadius: 999, background: '#FF99DD', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', fontSize: 18, fontWeight: 600 }}>
          {name.charAt(0)}
        </Link>
        <div className="col" style={{ gap: 2, alignItems: 'center', textAlign: 'center' }}>
          <h1 className="h-hello">Hey {name},</h1>
          <p className="muted" style={{ margin: 0, fontSize: 18, lineHeight: '24px', fontWeight: 500, opacity: 0.6 }}>{date}{loggedAt ? ' · logged' : ''}</p>
        </div>
        <LogButton />
      </div>

      <div className="no-bar" style={{ flex: 1, minHeight: 0, overflowY: 'auto', margin: '0 -24px', padding: '4px 24px 8px', display: 'flex', flexDirection: 'column', gap: 24 }}>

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
                <Link key={k} to={log ? '/day' : today ? '/entry' : '/calendar'}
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
                  <span style={{ fontSize: 11, lineHeight: '13px', fontWeight: today ? 700 : 400 }}>{d.getDate()}</span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* ---- Patterns ---- */}
        <section aria-label="Patterns from your logs" className="col" style={{ gap: 10, flexShrink: 0 }}>
          <Insight to="/compare" tag="PRODUCT · DAY 22 OF 28" title="Your new cleanser is helping"
            body={<>Fewer breakout days since you switched: <b style={{ fontWeight: 600 }}>2 in 3 weeks</b>, down from 7.</>}
            viz={<Progress value={22} max={28} />} />
          <Insight to="/travel" tag="TRAVEL" title="Flights make you itchy"
            body="Dry places and flights over 3 hours made you itchy within 2 days. Pack the barrier cream."
            viz={<Ring color={COLORS.travel} dash="0.01 3.2" size={40} w={2.4} />} />
          <Insight to="/food" tag="FOOD" title="Dairy shows up before breakouts"
            body="On days after you had dairy, new spots showed up more often. Try a week without it to check."
            viz={<Ring color={COLORS.break} size={40} w={2} />} />
        </section>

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
            <Trend label="Days logged" value={`${thisW.logged.length}/${ELAPSED}`}
              change={`${lastW.logged.length}/${ELAPSED} last week`} good={thisW.logged.length > lastW.logged.length ? true : thisW.logged.length < lastW.logged.length ? false : null}
              dir={thisW.logged.length > lastW.logged.length ? 'up' : thisW.logged.length < lastW.logged.length ? 'down' : 'same'} />
          </div>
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
function Trend({ label, value, change, good, dir, icon }: { label: string; value: string; change: string; good: boolean | null; dir: 'up' | 'down' | 'same'; icon?: ReactNode }) {
  // Arrow = which way the number moved; filled circle = that's a good change, outlined = a worse one.
  const arrow = dir === 'same' ? '→' : dir === 'up' ? '↑' : '↓';
  return (
    <div className="col" style={{ border: '1.5px solid #000', borderRadius: 18, padding: '12px 14px', gap: 4 }}>
      <span className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
        <span style={{ fontSize: 12, lineHeight: '16px', color: '#5c5c5c' }}>{label}</span>
        {icon}
      </span>
      <span style={{ fontSize: 26, lineHeight: '30px', fontWeight: 500, letterSpacing: '-0.01em' }}>{value}</span>
      <span className="row" style={{ gap: 4, fontSize: 12, lineHeight: '16px', fontWeight: 600, alignItems: 'flex-start' }}>
        <span aria-hidden="true" style={{ width: 16, height: 16, borderRadius: 999, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, background: good == null ? '#f0f0f0' : good ? '#000' : '#fff', color: good ? '#fff' : '#000', border: good === false ? '1.5px solid #000' : undefined }}>{arrow}</span>
        <span>{change}</span>
      </span>
    </div>
  );
}

function Insight({ to, tag, title, body, viz }: { to: string; tag: string; title: string; body: ReactNode; viz: ReactNode }) {
  return (
    <Link to={to} className="row" style={{ gap: 14, alignItems: 'flex-start', textDecoration: 'none', color: '#000', background: '#f0f0f0', borderRadius: 20, padding: 14 }}>
      <span style={{ width: 44, height: 44, borderRadius: 14, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{viz}</span>
      <span className="col" style={{ flex: 1, gap: 3, minWidth: 0 }}>
        <span style={{ fontSize: 11, lineHeight: '14px', fontWeight: 600, letterSpacing: '0.06em', color: '#5c5c5c' }}>{tag}</span>
        <span style={{ fontSize: 16, lineHeight: '21px', fontWeight: 600 }}>{title}</span>
        <span style={{ fontSize: 14, lineHeight: '20px' }}>{body}</span>
      </span>
      <Chevron size={16} style={{ marginTop: 14, flexShrink: 0 }} />
    </Link>
  );
}

const Dot = ({ r, size = 24 }: { r: number; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r={r * 0.75} fill={COLORS.core} /></svg>
);
const Ring = ({ color, dash, size = 24, w = 1.8 }: { color: string; dash?: string; size?: number; w?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke={color} strokeWidth={w} strokeDasharray={dash} strokeLinecap="round" /></svg>
);
const Progress = ({ value, max }: { value: number; max: number }) => (
  <svg width="40" height="40" viewBox="0 0 40 40" role="img" aria-label={`Day ${value} of ${max}`}>
    <circle cx="20" cy="20" r="15" fill="none" stroke="#e6e6e6" strokeWidth="4" />
    <circle cx="20" cy="20" r="15" fill="none" stroke="#000" strokeWidth="4" strokeLinecap="round"
      strokeDasharray={`${(value / max) * 94.25} 94.25`} transform="rotate(-90 20 20)" />
  </svg>
);
