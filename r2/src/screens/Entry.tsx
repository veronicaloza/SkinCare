import { Link, useNavigate } from 'react-router-dom';
import Glyph from '../components/Glyph';
import { Back, Bottle, Cup, Note, Plane } from '../components/Icons';
import { CORES, FEELS, ITCH } from '../glyph';
import { Segmented } from '../components/ui';
import { NOW } from '../history';
import { useStore } from '../store';

const MARKS: [string, string, string][] = [
  ['spots', 'New spots', '#8D7AE7'], ['itch', 'Itchy or dry', '#FF99DD'], ['red', 'Red', '#000'], ['oily', 'Oily', '#000'], ['none', 'Nothing new', '#d0d0d0'],
];

const MORE = [
  { to: '/food', label: 'Food', Icon: Cup },
  { to: '/routine', label: 'Skincare', Icon: Bottle },
  { to: '/travel', label: 'Travel', Icon: Plane },
  { to: '/notes', label: 'Note', Icon: Note },
];

export default function Entry() {
  const { entry, setEntry, saveToday } = useStore();
  const navigate = useNavigate();
  const { feel, marks } = entry;

  const toggle = (id: string) => {
    let n = { ...marks };
    if (id === 'none') n = n.none ? {} : { none: true };
    else { n[id] = !n[id]; delete n.none; }
    setEntry({ marks: n });
  };

  // Same date format as Home ("Thursday, 19 Nov"); the demo data is pinned to NOW.
  const date = new Date(NOW.y, NOW.m, NOW.d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }).replace(/^(\w+)/, '$1,');
  const label = `Today’s glyph: ${FEELS[feel].toLowerCase()}${marks.spots ? ', new spots' : ''}${marks.itch ? `, ${ITCH[entry.itchLevel - 1].toLowerCase()} itch` : ''}`;

  return (
    <main className="screen">
      {/* Header like Home's "Hey Eric,": big centred title with the date under it */}
      <div style={{ display: 'grid', gridTemplateColumns: '44px 1fr 44px', alignItems: 'center', gap: 8 }}>
        <Link to="/" className="iconbtn" aria-label="Back to home"><Back /></Link>
        <div className="col" style={{ gap: 2, alignItems: 'center', textAlign: 'center' }}>
          <h1 className="h-hello" style={{ fontSize: 24, lineHeight: '30px' }}>Today’s glyph</h1>
          <p className="muted" style={{ margin: 0, fontSize: 15, lineHeight: '20px', fontWeight: 500, opacity: 0.6 }}>{date}</p>
        </div>
        <span />
      </div>

      <div className="row" style={{ justifyContent: 'center' }}>
        <Glyph size={120} feel={feel} breakouts={marks.spots} itch={marks.itch ? entry.itchLevel : false} label={label} />
      </div>

      <div className="col" style={{ gap: 10 }}>
        <h1 className="h-q">How does your skin feel today?</h1>
        <div role="radiogroup" aria-label="How your skin feels" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 6 }}>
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
        <h2 className="h-q">Anything new on your skin?</h2>
        <div className="wrap">
          {MARKS.map(([id, l, c]) => (
            <button key={id} type="button" aria-pressed={!!marks[id]} className={`chip${marks[id] ? ' on' : ''}`} onClick={() => toggle(id)}>
              <span style={{ width: 10, height: 10, borderRadius: 999, background: c, boxShadow: marks[id] && c === '#000' ? '0 0 0 1.5px #fff' : undefined }} />{l}
            </button>
          ))}
        </div>
        {marks.itch && (
          <div className="row" style={{ gap: 10 }}>
            <span style={{ fontSize: 14, fontWeight: 500, flexShrink: 0 }}>How itchy?</span>
            <div style={{ flex: 1 }}>
              <Segmented label="How itchy" options={ITCH} value={entry.itchLevel - 1} onChange={(k) => setEntry({ itchLevel: k + 1 })} />
            </div>
          </div>
        )}
      </div>

      <div className="col" style={{ gap: 8 }}>
        <span className="eyebrow">Add more (optional)</span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
          {MORE.map(({ to, label: l, Icon }) => (
            <Link key={to} to={to} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, height: 76, borderRadius: 16, border: '1.5px solid #000', textDecoration: 'none', color: '#000', fontSize: 12, fontWeight: 600 }}>
              <Icon />{l}
            </Link>
          ))}
        </div>
      </div>

      <div className="spacer" />
      <button type="button" className="cta" onClick={() => { saveToday(); navigate('/day'); }}>Log</button>
    </main>
  );
}
