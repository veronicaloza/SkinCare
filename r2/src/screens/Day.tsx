import { Link } from 'react-router-dom';
import Glyph from '../components/Glyph';
import Nav from '../components/Nav';
import { Back, Pencil } from '../components/Icons';
import { FEELS, ITCH } from '../glyph';
import { itchOf, ROUTINES, useStore } from '../store';

export default function Day() {
  const { entry, food, routine } = useStore();
  const itch = itchOf(entry);

  const skin = `${FEELS[entry.feel]}${itch ? ` · ${ITCH[itch - 1].toLowerCase()} itch` : ''}${entry.marks.spots ? ' · new spots' : ''}`;
  const foods = Object.keys(food.foods).filter((f) => food.foods[f]);
  const foodLine = [food.coffee ? `Coffee ×${food.coffee}` : null, foods[0]?.toLowerCase()].filter(Boolean).join(' · ') || 'Nothing logged';
  const amDone = ROUTINES[0].every((_, k) => routine.done[0][k]);
  const pmDone = ROUTINES[1].every((_, k) => routine.done[1][k]);
  const skincare = routine.skipped ? 'Skipped today'
    : amDone && pmDone ? 'AM + PM routine done'
    : amDone ? 'AM routine done'
    : pmDone ? 'PM routine done'
    : `${Object.values(routine.done[0]).filter(Boolean).length} of ${ROUTINES[0].length} AM steps`;
  const vits = Object.keys(food.vits).filter((v) => food.vits[v]).map((v) => v.replace('Vitamin ', ''));
  const vitLine = food.vit ? `Taken${vits.length ? ` · ${vits.join(', ').toLowerCase().replace(/\bd\b/, 'D')}` : ''}` : 'Not today';

  const cells: [string, string, boolean?][] = [
    ['Skin', skin], ['Food & drink', foodLine], ['Skincare', skincare], ['Vitamins', vitLine],
    ['New product · day 22', 'Gentle foaming cleanser', true],
  ];

  return (
    <main className="screen" style={{ padding: '56px 24px 24px', gap: 14 }}>
      {/* Header like Home's "Hey Eric,": skin as the big title, date underneath */}
      <div style={{ display: 'grid', gridTemplateColumns: '44px 1fr 44px', alignItems: 'center', gap: 8 }}>
        <Link to="/" className="iconbtn" aria-label="Back"><Back /></Link>
        <div className="col" style={{ gap: 2, alignItems: 'center', textAlign: 'center' }}>
          <h1 className="h-hello">{FEELS[entry.feel]} skin</h1>
          <p className="muted" style={{ margin: 0, fontSize: 18, lineHeight: '24px', fontWeight: 500, opacity: 0.6 }}>Thursday, 19 Nov</p>
        </div>
        <Link to="/entry" className="iconbtn solid" aria-label="Edit this entry"><Pencil /></Link>
      </div>

      {/* Glyph on plain white, centred */}
      <div className="row" style={{ justifyContent: 'center', padding: '6px 0', flexShrink: 0 }}>
        <Glyph size={150} feel={entry.feel} breakouts={entry.marks.spots} itch={itch} label={`Glyph for 19 November: ${skin.toLowerCase()}`} />
      </div>

      <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6 }}>
        {cells.map(([dt, dd, span]) => (
          <div key={dt} style={{ background: '#f0f0f0', borderRadius: 14, padding: '10px 12px', gridColumn: span ? 'span 2' : undefined }}>
            <dt style={{ fontSize: 12, color: '#5c5c5c' }}>{dt}</dt>
            <dd style={{ margin: 0, fontSize: 15, fontWeight: 500 }}>{dd}</dd>
          </div>
        ))}
      </dl>

      <div className="spacer" />
      <Nav active="none" />
    </main>
  );
}
