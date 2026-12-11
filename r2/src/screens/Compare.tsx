import { useState } from 'react';
import Glyph from '../components/Glyph';
import { TopBar } from '../components/ui';
import { FEELS, parseCode } from '../glyph';
import { codeOfEntry, useStore } from '../store';

/** Days to compare today against: label, short date, that day's glyph code, deltas, note. */
const PICKS = [
  { label: 'Before new cleanser · 30 Oct', short: 'Fri 30 Oct', code: '4121', d: [['Skin', 'Rough → Okay'], ['Breakout days', '7 → 2'], ['Itch', '3 → 2']], note: 'Since you started the new cleanser on 28 Oct, breakout days dropped from 7 to 2 in three weeks.' },
  { label: 'Start of trip · 10 Nov', short: 'Tue 10 Nov', code: '1001', d: [['Skin', 'Good → Okay'], ['Breakout days', '1 → 2'], ['Itch', '0 → 2']], note: 'Itch came back after the trip. That matches your flight pattern.' },
  { label: 'Best day · 4 Nov', short: 'Wed 4 Nov', code: '0000', d: [['Skin', 'Great → Okay'], ['Breakout days', '0 → 2'], ['Itch', '0 → 2']], note: 'Your best day this month. You slept 8 hours and skipped dairy the day before.' },
];

export default function Compare() {
  const { loggedAt, entry } = useStore();
  const [pick, setPick] = useState(0);
  const cur = PICKS[pick];
  const then = parseCode(cur.code);
  const today = loggedAt ? parseCode(codeOfEntry(entry)) : null;

  const side = (title: string, log: ReturnType<typeof parseCode> | null, dark?: boolean) => (
    <div className="col" style={{ alignItems: 'center', gap: 8, borderRadius: 22, padding: '16px 8px 14px', background: dark ? '#000' : '#f0f0f0', color: dark ? '#fff' : '#000' }}>
      <span className="badge" style={dark ? { background: '#fff', color: '#000' } : undefined}>{title}</span>
      {log ? (
        <Glyph size={120} feel={log.f} breakouts={log.b} itch={log.i || false} travel={log.t} disc={dark} label={`${title}: ${FEELS[log.f].toLowerCase()} skin`} />
      ) : (
        <svg width="120" height="120" viewBox="0 0 40 40" role="img" aria-label={`${title}: not logged yet`}>
          <circle cx="20" cy="20" r="11" fill="none" stroke={dark ? '#fff' : '#000'} strokeWidth="0.6" strokeDasharray="1.4 1.4" />
        </svg>
      )}
      <span style={{ fontSize: 15, fontWeight: 500 }}>{log ? `${FEELS[log.f]} skin` : 'Not logged yet'}</span>
    </div>
  );

  return (
    <main className="screen" style={{ gap: 14 }}>
      <TopBar backLabel="Back" title="Am I making progress?" />

      <div className="col" style={{ gap: 6 }}>
        <span className="eyebrow">Compare today with</span>
        <div role="radiogroup" aria-label="Day to compare with" className="wrap">
          {PICKS.map((p, i) => (
            <button key={p.label} type="button" role="radio" aria-checked={pick === i} className={`chip sm${pick === i ? ' on' : ''}`} onClick={() => setPick(i)}>{p.label}</button>
          ))}
        </div>
      </div>

      <div className="grid2" style={{ gap: 8 }}>
        {side(cur.short, then)}
        {side('Today', today, true)}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
        {cur.d.map(([label, value]) => (
          <div key={label} className="col" style={{ background: '#f0f0f0', borderRadius: 16, padding: '10px 12px', gap: 2 }}>
            <span style={{ fontSize: 12, lineHeight: '16px', color: '#5c5c5c' }}>{label}</span>
            <span style={{ fontSize: 15, lineHeight: '20px', fontWeight: 600 }}>{value}</span>
          </div>
        ))}
      </div>
      <p style={{ margin: 0, fontSize: 14, lineHeight: '20px' }}>{cur.note}</p>
    </main>
  );
}
