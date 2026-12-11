import { useState } from 'react';
import Glyph from '../components/Glyph';
import { Switch, TopBar } from '../components/ui';
import { useStore, type Reminder } from '../store';

const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_LETTER = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAY_FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** "13:30" → { time: "1:30", ampm: "PM" } */
function split12(t: string) {
  const [h, m] = t.split(':').map(Number);
  return { time: `${h % 12 || 12}:${String(m).padStart(2, '0')}`, ampm: h < 12 ? 'AM' : 'PM' };
}
/** "13:30" → "1:30 PM" */
const clock = (t: string) => { const s = split12(t); return `${s.time} ${s.ampm}`; };

/** Name a set of days: "Every day", "Weekdays", "Weekends" or "Mon, Wed, Fri". */
function dayLabel(days: boolean[]) {
  const n = days.filter(Boolean).length;
  if (n === 7) return 'Every day';
  if (n === 5 && days.slice(0, 5).every(Boolean)) return 'Weekdays';
  if (n === 2 && days[5] && days[6]) return 'Weekends';
  return DAY_SHORT.filter((_, i) => days[i]).join(', ');
}

/** The days line under the big time, e.g. "Weekdays · weekends at 10:00 AM". */
function scheduleLine(r: Pick<Reminder, 'days' | 'time' | 'weekendTime'>) {
  if (!r.days.some(Boolean)) return 'No days set';
  const weekdays = r.days.slice(0, 5).some(Boolean), weekend = r.days[5] || r.days[6];
  if (r.weekendTime && weekdays && weekend) {
    const wd = [...r.days.slice(0, 5), false, false];
    const we = [false, false, false, false, false, r.days[5], r.days[6]];
    const weLabel = dayLabel(we) === 'Weekends' ? 'weekends' : dayLabel(we);
    return `${dayLabel(wd)} · ${weLabel} at ${clock(r.weekendTime)}`;
  }
  return dayLabel(r.days);
}

export default function Reminders() {
  const { reminders, setReminder } = useStore();
  const [pv, setPv] = useState(0);
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState<Pick<Reminder, 'days' | 'time' | 'weekendTime'> | null>(null);
  const preview = reminders[pv];

  const open = (k: number) => {
    const r = reminders[k];
    setPv(k);
    setEditing(k);
    setDraft({ days: [...r.days], time: r.time, weekendTime: r.weekendTime });
  };
  const close = () => { setEditing(null); setDraft(null); };
  const save = () => {
    if (editing == null || !draft) return;
    setReminder(editing, { ...draft, on: true });
    close();
  };

  const hasWeekend = !!draft && (draft.days[5] || draft.days[6]);
  const hasWeekdays = !!draft && draft.days.slice(0, 5).some(Boolean);

  return (
    <main className="screen">
      <TopBar back="/profile" title="Reminders" />

      <div role="group" aria-label="Preview on your lock screen" style={{ background: '#1a1a1a', borderRadius: 24, padding: 14 }}>
        <div className="row" style={{ background: 'rgba(255,255,255,0.92)', borderRadius: 18, padding: 12, gap: 10, alignItems: 'flex-start' }}>
          {/* App icon: the Clearday glyph, all four layers in black on a white tile */}
          <span style={{ width: 36, height: 36, borderRadius: 10, background: '#fff', border: '1px solid #d6d6d6', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Glyph size={32} r={6.5} breakouts itch travel label="Clearday"
              colors={{ core: '#000', break: '#000', itch: '#000', travel: '#000' }} />
          </span>
          <span className="col" style={{ flex: 1, gap: 2 }}>
            <span className="row" style={{ justifyContent: 'space-between', fontSize: 12, color: '#5c5c5c' }}>
              <span style={{ fontWeight: 600, color: '#000' }}>CLEARDAY</span><span>{clock(draft && editing === pv ? draft.time : preview.time)}</span>
            </span>
            <span style={{ fontSize: 15, lineHeight: '20px', fontWeight: 600 }}>{preview.title}</span>
            <span style={{ fontSize: 14, lineHeight: '19px' }}>{preview.body}</span>
          </span>
        </div>
      </div>

      <div className="col" style={{ borderTop: '1px solid #e6e6e6' }}>
        {reminders.map((r, k) => {
          return (
            <div key={r.moment} className="row" style={{ gap: 12, minHeight: 84, borderBottom: '1px solid #e6e6e6' }}>
              <button type="button" onClick={() => open(k)} aria-label={`${r.what}, ${clock(r.time)}, ${scheduleLine(r)}${r.on ? '' : ', off'}. Change days and time`}
                className="col" style={{ flex: 1, gap: 4, textAlign: 'left', border: 0, background: 'transparent', padding: '12px 0', color: r.on ? '#000' : '#9a9a9a' }}>
                {/* What it's for is the main line; time and days sit below */}
                <span style={{ fontSize: 24, lineHeight: '30px', fontWeight: 400, letterSpacing: '-0.01em' }}>{r.what}</span>
                <span style={{ fontSize: 14, lineHeight: '19px', color: r.on ? '#5c5c5c' : '#9a9a9a' }}>
                  <b style={{ fontWeight: 600, color: r.on ? '#000' : '#9a9a9a' }}>{clock(r.time)}</b> · {scheduleLine(r)}
                </span>
              </button>
              <Switch on={r.on} label={`${clock(r.time)} reminder, ${r.what}`} onToggle={() => setReminder(k, { on: !r.on })} />
            </div>
          );
        })}
      </div>

      {editing != null && draft && (
        <div className="overlay sheet-bg" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div role="dialog" aria-label={`Edit reminder: ${reminders[editing].what}`} className="sheet" style={{ gap: 16 }}>
            <span className="grabber" />
            <span style={{ fontSize: 20, lineHeight: '26px', fontWeight: 500 }}>{reminders[editing].what}</span>

            <div className="col" style={{ gap: 8 }}>
              <span className="row" style={{ justifyContent: 'space-between' }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>Days</span>
                <span className="small muted">{draft.days.some(Boolean) ? dayLabel(draft.days) : 'Pick at least one day'}</span>
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6 }}>
                {DAY_LETTER.map((l, i) => {
                  const on = draft.days[i];
                  return (
                    <button key={i} type="button" aria-pressed={on} aria-label={DAY_FULL[i]}
                      onClick={() => setDraft({ ...draft, days: draft.days.map((v, j) => (j === i ? !v : v)) })}
                      style={{ aspectRatio: '1 / 1', minHeight: 40, borderRadius: 999, border: '1.5px solid #000', padding: 0, fontSize: 14, fontWeight: 600, background: on ? '#000' : '#fff', color: on ? '#fff' : '#000' }}>
                      {l}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>{draft.weekendTime && hasWeekend && hasWeekdays ? 'Weekday time' : 'Time'}</span>
              <input type="time" value={draft.time} onChange={(e) => e.target.value && setDraft({ ...draft, time: e.target.value })}
                className="text-input" style={{ width: 140, height: 48, fontSize: 18, fontWeight: 600, textAlign: 'center' }} />
            </label>

            {hasWeekend && hasWeekdays && (
              <>
                <div className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>Different time on weekends</span>
                  <Switch on={!!draft.weekendTime} label="Different time on weekends"
                    onToggle={() => setDraft({ ...draft, weekendTime: draft.weekendTime ? null : draft.time })} />
                </div>
                {draft.weekendTime && (
                  <label className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>Weekend time</span>
                    <input type="time" value={draft.weekendTime} onChange={(e) => e.target.value && setDraft({ ...draft, weekendTime: e.target.value })}
                      className="text-input" style={{ width: 140, height: 48, fontSize: 18, fontWeight: 600, textAlign: 'center' }} />
                  </label>
                )}
              </>
            )}

            <div className="row" style={{ gap: 8 }}>
              <button type="button" className="cta ghost" style={{ flex: 1, height: 52 }} onClick={close}>Cancel</button>
              <button type="button" className="cta" style={{ flex: 1.6, height: 52, fontWeight: 600, opacity: draft.days.some(Boolean) ? 1 : 0.4 }}
                disabled={!draft.days.some(Boolean)} onClick={save}>Save</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
