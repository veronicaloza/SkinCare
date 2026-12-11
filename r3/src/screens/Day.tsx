import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { fromOrd, PRODUCT_DAY1, PRODUCT_NAME, TODAY } from '../history';
import Glyph from '../components/Glyph';
import Nav from '../components/Nav';
import { noteUnderline, PageHeader } from '../components/ui';
import { Back, Pencil } from '../components/Icons';
import { CORES, FEELS, ITCH } from '../glyph';
import { ROUTINES, useDays, useNotesOn, useStore } from '../store';

/** One day's log. Today by default; any past day with ?o=<day number> (from the calendar or week strip). */
export default function Day() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { food, routine, trip } = useStore();
  const getDay = useDays();
  const notesOn = useNotesOn();

  const asked = Number(params.get('o'));
  const o = params.has('o') && asked <= TODAY ? asked : TODAY;
  const isToday = o === TODAY;
  const { log, f } = getDay(o);
  const notes = notesOn(o);
  const { y, m, d } = fromOrd(o);
  const dateText = new Date(y, m, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: isToday ? undefined : 'numeric' }).replace(/^(\w+),?/, '$1,');

  const skin = log ? `${FEELS[log.f]}${log.i ? ` · ${ITCH[log.i - 1].toLowerCase()} itch` : ''}${log.b ? ' · new spots' : ''}` : '';

  // What happened that day. Today has the full detail entered on the food and skincare screens.
  const cells: [string, string, boolean?][] = [];
  if (log) {
    cells.push(['Skin', skin]);
    if (isToday) {
      const foods = Object.keys(food.foods).filter((x) => food.foods[x]);
      cells.push(['Food & drink', [food.coffee ? `Caffeine ×${food.coffee}` : null, foods[0]?.toLowerCase()].filter(Boolean).join(' · ') || 'Nothing logged']);
      const amDone = ROUTINES[0].every((_, k) => routine.done[0][k]);
      const pmDone = ROUTINES[1].every((_, k) => routine.done[1][k]);
      cells.push(['Skincare', routine.skipped ? 'Skipped today' : amDone && pmDone ? 'AM + PM routine done' : amDone ? 'AM routine done' : pmDone ? 'PM routine done'
        : `${Object.values(routine.done[0]).filter(Boolean).length} of ${ROUTINES[0].length} AM steps`]);
    } else {
      const ate = [f.dairy ? 'dairy' : null, f.sweets ? 'sweets' : null].filter(Boolean).join(', ');
      cells.push(['Food & drink', [f.coffee ? `Caffeine ×${f.coffee}` : null, ate].filter(Boolean).join(' · ') || 'Nothing noted']);
      cells.push(['Skincare', f.nightRoutine ? 'Night routine done' : 'Skipped night routine']);
    }
    if (o >= PRODUCT_DAY1) cells.push([`New product · day ${o - PRODUCT_DAY1 + 1}`, PRODUCT_NAME, true]);
    if (isToday && trip) cells.push(['Travel', `${trip.dest.split(',')[0]} · ${trip.mode.toLowerCase()}${trip.hours ? `, ${trip.hours}h` : ''}`, true]);
    else if (!isToday && f.travel) cells.push(['Travel', 'Away from home', true]);
  }
  for (const n of notes) cells.push([`Note · ${n.kind}`, [n.picks.join(', '), n.text].filter(Boolean).join(' · ') || 'Added', true]);

  const back = () => (window.history.length > 1 ? navigate(-1) : navigate('/'));

  return (
    <main className="screen" style={{ padding: '56px 24px 24px', gap: 14 }}>
      <PageHeader
        left={<button type="button" className="iconbtn" aria-label="Back" onClick={back}><Back /></button>}
        title={log ? `${FEELS[log.f]} skin` : 'Not logged'}
        subtitle={<span style={noteUnderline(notes.length > 0)}>{dateText}</span>}
        right={<Link to={isToday ? '/entry' : `/entry?o=${o}`} className="iconbtn solid" aria-label={log ? 'Edit this day’s answers' : 'Log this day'}><Pencil /></Link>} />

      <div className="no-bar" style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14, margin: '0 -24px', padding: '0 24px' }}>
        <div className="row" style={{ justifyContent: 'center', padding: '6px 0', flexShrink: 0 }}>
          {log ? (
            <Glyph size={150} r={CORES[log.f]} breakouts={log.b} itch={log.i || false} travel={log.t} label={`Glyph for ${dateText}: ${skin.toLowerCase()}`} />
          ) : (
            <svg width="150" height="150" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="11" fill="#e6e6e6" /></svg>
          )}
        </div>

        {!log && <p style={{ margin: 0, textAlign: 'center', fontSize: 15, color: '#707070' }}>Nothing was logged this day.</p>}

        <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6, flexShrink: 0 }}>
          {cells.map(([dt, dd, span]) => (
            <div key={dt + dd} style={{ background: '#f0f0f0', borderRadius: 14, padding: '10px 12px', gridColumn: span ? 'span 2' : undefined }}>
              <dt style={{ fontSize: 12, color: '#5c5c5c' }}>{dt}</dt>
              <dd style={{ margin: 0, fontSize: 15, fontWeight: 500 }}>{dd}</dd>
            </div>
          ))}
        </dl>
      </div>

      <Nav active="none" />
    </main>
  );
}
