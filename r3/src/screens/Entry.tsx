import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Glyph from '../components/Glyph';
import { Back, Bottle, Cup, Note, Plane } from '../components/Icons';
import { CORES, FEELS, ITCH, parseCode } from '../glyph';
import { noteUnderline, PageHeader, Segmented } from '../components/ui';
import { fromOrd, NOW, TODAY } from '../history';
import { codeOfEntry, ROUTINES, useCodeAt, useStore, type Entry as DayEntry } from '../store';

const MARKS: [string, string, string][] = [
  ['spots', 'New spots', '#8D7AE7'], ['itch', 'Itchy or dry', '#FF99DD'], ['red', 'Red', '#000'], ['oily', 'Oily', '#000'],
];

const MORE = [
  { to: '/food', label: 'Food', Icon: Cup },
  { to: '/routine', label: 'Skincare', Icon: Bottle },
  { to: '/travel', label: 'Travel', Icon: Plane },
  { to: '/notes', label: 'Note', Icon: Note },
];

/** A logged glyph code turned back into answers. */
function entryFromCode(code: string | null): DayEntry {
  if (!code) return { feel: 1, marks: {}, itchLevel: 1, travel: false };
  const c = parseCode(code);
  return { feel: c.f, marks: c.b || c.i ? { spots: c.b, itch: c.i > 0 } : { none: true }, itchLevel: c.i || 1, travel: c.t };
}

/** Log today, or with ?o=<day number> change the answers for a past day. */
export default function Entry() {
  const store = useStore();
  const { saveToday, food, routine, trip, logDays } = store;
  const codeAt = useCodeAt();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  // Which day: today unless a past day was asked for
  const asked = Number(params.get('o'));
  const past = params.has('o') && asked < TODAY ? asked : null;
  const day = fromOrd(past ?? TODAY);
  const [draft, setDraft] = useState<DayEntry>(() => entryFromCode(past == null ? null : codeAt(day.y, day.m, day.d)));
  const entry = past == null ? store.entry : draft;
  const setEntry = past == null ? store.setEntry : (e: Partial<DayEntry>) => setDraft((s) => ({ ...s, ...e }));
  const notes = past == null ? store.notes : [];
  const { feel, marks } = entry;
  // "Anything new?" Yes shows the options; No logs nothing new and hides them.
  const anyMark = MARKS.some(([id]) => marks[id]);
  const [yesOpen, setYesOpen] = useState(anyMark);
  const answer: 'yes' | 'no' | null = anyMark || yesOpen ? 'yes' : marks.none ? 'no' : null;
  const answerYes = () => { setYesOpen(true); if (marks.none) setEntry({ marks: {} }); };
  const answerNo = () => { setYesOpen(false); setEntry({ marks: { none: true } }); };

  // "Same as yesterday": copy the day before's skin answers in one tap.
  const yd = new Date(day.y, day.m, day.d - 1);
  const ydCode = codeAt(yd.getFullYear(), yd.getMonth(), yd.getDate());
  const sameAsYesterday = () => {
    if (!ydCode) return;
    const y = parseCode(ydCode);
    setYesOpen(!!(y.b || y.i));
    setEntry({ feel: y.f, marks: y.b || y.i ? { spots: y.b, itch: y.i > 0 } : { none: true }, itchLevel: y.i || entry.itchLevel });
  };

  // What each add-on holds: a filled tile turns black, and screen readers hear the summary.
  const coffee = food.coffee ? `${food.coffee} caffeinated drink${food.coffee === 1 ? '' : 's'}` : '';
  const foodsOn = Object.keys(food.foods).filter((f) => food.foods[f]).length;
  const amDone = ROUTINES[0].every((_, k) => routine.done[0][k]);
  const stepsDone = [0, 1].reduce((n, t) => n + Object.values(routine.done[t]).filter(Boolean).length, 0);
  const pmDone = ROUTINES[1].every((_, k) => routine.done[1][k]);
  const status: Record<string, string> = {
    '/food': coffee || (foodsOn ? `${foodsOn} foods` : ''),
    '/routine': routine.skipped ? 'Skipped' : amDone && pmDone ? 'AM + PM' : amDone ? 'AM done' : pmDone ? 'PM done' : stepsDone ? `${stepsDone} of ${ROUTINES[0].length + ROUTINES[1].length}` : '',
    '/travel': trip ? trip.dest.split(',')[0] : '',
    '/notes': notes.length ? `${notes.length} added` : '',
  };

  const toggle = (id: string) => {
    const n = { ...marks, [id]: !marks[id] };
    delete n.none;
    setEntry({ marks: n });
  };

  // Same date format as Home ("Thursday, 19 Nov"); past days in another year also show the year.
  const date = new Date(day.y, day.m, day.d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: day.y === NOW.y ? undefined : 'numeric' }).replace(/^(\w+),?/, '$1,');
  const save = () => {
    if (past == null) { saveToday(); navigate('/'); return; }
    logDays({ [`${day.y}-${day.m}-${day.d}`]: codeOfEntry(entry) });
    navigate(`/day?o=${past}`, { replace: true });
  };
  const label = `${past == null ? 'Today’s' : 'This day’s'} glyph: ${FEELS[feel].toLowerCase()}${marks.spots ? ', new spots' : ''}${marks.itch ? `, ${ITCH[entry.itchLevel - 1].toLowerCase()} itch` : ''}${entry.travel ? ', travelling' : ''}${notes.length ? ', note added' : ''}`;

  return (
    <main className="screen">
      <PageHeader
        left={past == null
          ? <Link to="/" className="iconbtn" aria-label="Back to home"><Back /></Link>
          : <Link to={`/day?o=${past}`} replace className="iconbtn" aria-label="Back without saving"><Back /></Link>}
        title={past == null ? 'Today’s glyph' : 'Edit this day'} subtitle={<span style={noteUnderline(notes.length > 0)}>{date}</span>} />

      {/* The questions scroll if they outgrow the screen; Log stays full size at the bottom */}
      <div className="scroll no-bar">
      <div className="col" style={{ alignItems: 'center', gap: 8, flexShrink: 0 }}>
        <Glyph size={120} feel={feel} breakouts={marks.spots} itch={marks.itch ? entry.itchLevel : false} travel={entry.travel} label={label} />
        {ydCode && (
          <button type="button" className="chip sm" onClick={sameAsYesterday} style={{ gap: 6 }}>
            <Glyph size={20} r={CORES[parseCode(ydCode).f]} breakouts={parseCode(ydCode).b} itch={parseCode(ydCode).i || false} travel={parseCode(ydCode).t} />
            Same as yesterday
          </button>
        )}
      </div>

      <div className="col" style={{ gap: 10 }}>
        <h1 className="h-q">{past == null ? 'How does your skin feel today?' : 'How did your skin feel?'}</h1>
        <div role="radiogroup" aria-label="How your skin feels" style={{ display: 'grid', gridTemplateColumns: `repeat(${FEELS.length}, minmax(0, 1fr))`, gap: 6 }}>
          {FEELS.map((l, k) => {
            const on = feel === k;
            return (
              <button key={l} type="button" role="radio" aria-checked={on} onClick={() => setEntry({ feel: k })}
                style={{ height: 68, padding: 0, borderRadius: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 12, fontWeight: 500, border: '1.5px solid #000', background: on ? '#000' : '#fff', color: on ? '#fff' : '#000' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r={CORES[k] * 0.9} fill={on ? '#fff' : '#EB4213'} /></svg>
                <span>{l}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="col" style={{ gap: 10 }}>
        <div className="row" style={{ gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 id="q-new" className="h-q" style={{ flex: 1, minWidth: 0, whiteSpace: 'nowrap' }}>Anything new on your skin?</h2>
          <div role="radiogroup" aria-labelledby="q-new" className="row" style={{ gap: 4, flexShrink: 0 }}>
            {/* Check = yes, cross = no */}
            {([['yes', 'Yes', answerYes, 'M5 12.5l4.5 4.5L19 7.5'], ['no', 'No', answerNo, 'M6.5 6.5l11 11M17.5 6.5l-11 11']] as const).map(([k, l, fn, d]) => (
              <button key={k} type="button" role="radio" aria-checked={answer === k} aria-label={l} title={l} onClick={fn}
                style={{ width: 38, height: 38, padding: 0, borderRadius: 999, border: '1.5px solid #000', background: answer === k ? '#000' : '#fff', color: answer === k ? '#fff' : '#000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
              </button>
            ))}
          </div>
        </div>
        {answer === 'yes' && <div className="wrap">
          {MARKS.map(([id, l, c]) => (
            <button key={id} type="button" aria-pressed={!!marks[id]} className={`chip${marks[id] ? ' on' : ''}`} onClick={() => toggle(id)}>
              <span style={{ width: 10, height: 10, borderRadius: 999, background: c, boxShadow: marks[id] && c === '#000' ? '0 0 0 1.5px #fff' : undefined }} />{l}
            </button>
          ))}
        </div>}
        {answer === 'yes' && marks.itch && (
          <div className="row" style={{ gap: 10 }}>
            <span style={{ fontSize: 14, fontWeight: 500, flexShrink: 0 }}>How itchy?</span>
            <div style={{ flex: 1 }}>
              <Segmented label="How itchy" options={ITCH} value={entry.itchLevel - 1} onChange={(k) => setEntry({ itchLevel: k + 1 })} />
            </div>
          </div>
        )}
      </div>

      {/* Food, skincare, travel and notes are about today, so they're only offered there */}
      {past == null && <div className="col" style={{ gap: 8 }}>
        <span className="eyebrow">Add more (optional)</span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
          {MORE.map(({ to, label: l, Icon }) => (
            <Link key={to} to={to} aria-label={`${l}${status[to] ? `: ${status[to]}` : ''}`}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, height: 76, borderRadius: 16, border: '1.5px solid #000', textDecoration: 'none', fontSize: 12, fontWeight: 600, background: status[to] ? '#000' : '#fff', color: status[to] ? '#fff' : '#000' }}>
              <Icon />{l}
            </Link>
          ))}
        </div>
      </div>}

      </div>
      <button type="button" className="cta" style={{ flexShrink: 0 }} onClick={save}>{past == null ? 'Log' : 'Save changes'}</button>
    </main>
  );
}
