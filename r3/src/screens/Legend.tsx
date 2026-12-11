import { useState } from 'react';
import { Link } from 'react-router-dom';
import Nav from '../components/Nav';
import Glyph from '../components/Glyph';
import MonthlyAverages from '../components/MonthlyAverages';
import { Chevron } from '../components/Icons';
import { noteUnderline } from '../components/ui';
import { COLORS, CORES, FEELS, ITCH, ITCH_W } from '../glyph';
import { MONTHS } from '../history';
import { useInsights, type RecordedInsight } from '../insights';
import { fromOrd } from '../history';

type Id = 'core' | 'break' | 'itch' | 'travel' | 'note';
interface Mark { r: number; fill: string; stroke: string; w: number; dash: string }
interface Scale extends Mark { label: string }

const core = (r: number): Mark => ({ r, fill: COLORS.core, stroke: 'none', w: 0, dash: 'none' });
const ring = (r: number, stroke: string, w: number, dash = 'none'): Mark => ({ r, fill: 'none', stroke, w, dash });

const CORE_SCALE: Scale[] = FEELS.map((label, k) => ({ label, ...core(CORES[k]) }));

const LAYERS: { id: Id; name: string; title: string; body: string; scale: Scale[]; icon: Mark }[] = [
  { id: 'core', name: 'How it feels', title: 'How your skin feels',
    body: 'Bigger dot, rougher day. A tiny dot means your skin feels great.', scale: CORE_SCALE, icon: core(8) },
  { id: 'break', name: 'Breakouts', title: 'New breakouts',
    body: 'Appears only on days you log new spots.',
    scale: [{ label: 'None', ...ring(13.4, '#d0d0d0', 1.6, '3 3') }, { label: 'Breakouts', ...ring(13.4, COLORS.break, 1.6) }], icon: ring(14, COLORS.break, 2.4) },
  { id: 'itch', name: 'Itch or dryness', title: 'Itch or dryness',
    body: 'Thicker dashes mean itchier: mild, medium or severe.',
    scale: ITCH.map((label, k) => ({ label, ...ring(15, COLORS.itch, ITCH_W[k] * 1.25, '2.6 1.8') })), icon: ring(14, COLORS.itch, 2.6, '3.4 2.4') },
  { id: 'travel', name: 'Travel', title: 'Travel',
    body: 'The outer dots mark days away from home.',
    scale: [{ label: 'Home', ...ring(17, '#d0d0d0', 2.2, '0.01 3.2') }, { label: 'Away', ...ring(17, COLORS.travel, 2.2, '0.01 3.2') }], icon: ring(14, COLORS.travel, 3, '0.01 4') },
  { id: 'note', name: 'Note added', title: 'Notes',
    body: 'A blue underline under the date means you added a note that day, like a stressful event or a product reaction.',
    scale: [{ label: 'No note', r: 6, fill: '#d0d0d0', stroke: 'none', w: 0, dash: 'none' }, { label: 'Note', r: 6, fill: COLORS.note, stroke: 'none', w: 0, dash: 'none' }],
    icon: { r: 7, fill: COLORS.note, stroke: 'none', w: 0, dash: 'none' } },
];
const ICON: Record<Id, Mark> = Object.fromEntries(LAYERS.map((l) => [l.id, l.icon])) as Record<Id, Mark>;

const Dot = ({ m, size, box }: { m: Mark; size: number; box: number }) => (
  <svg width={size} height={size} viewBox={`0 0 ${box} ${box}`} aria-hidden="true" style={{ flexShrink: 0 }}>
    <circle cx={box / 2} cy={box / 2} r={m.r} fill={m.fill} stroke={m.stroke} strokeWidth={m.w} strokeDasharray={m.dash} strokeLinecap="round" />
  </svg>
);

/** Insights grouped by month, newest first. */
function byMonth(list: RecordedInsight[]) {
  const groups: { label: string; items: RecordedInsight[] }[] = [];
  for (const it of list) {
    const { y, m } = fromOrd(it.date);
    const label = `${MONTHS[m]} ${y}`;
    const g = groups[groups.length - 1];
    if (g && g.label === label) g.items.push(it); else groups.push({ label, items: [it] });
  }
  return groups;
}

export default function Legend() {
  const [sel, setSel] = useState<Id | null>(null);
  const cur = LAYERS.find((l) => l.id === sel);
  const detail = cur ?? { title: 'One glyph per day', body: 'Each layer answers one question. Tap a layer to see what it means.' };
  const dim = (id: Id) => (!sel || sel === id ? COLORS[id] : '#e6e6e6');
  const { history } = useInsights();
  const groups = byMonth(history);

  return (
    <main className="screen tabbed" style={{ gap: 14 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1 className="h-title">Your skin key</h1>
        <Link to="/learn" className="iconbtn info" aria-label="Learn how Clearday works">i</Link>
      </div>

      <div className="no-bar" style={{ flex: 1, minHeight: 0, overflowY: 'auto', margin: '0 -24px', padding: '0 24px 12px', display: 'flex', flexDirection: 'column', gap: 22 }}>

        {/* ---- Compact key ---- */}
        <section aria-label="Skin key" className="col" style={{ gap: 12, border: '1.5px solid #e0e0e0', borderRadius: 20, padding: 12, flexShrink: 0 }}>
          <div className="row" style={{ gap: 12 }}>
            <Glyph size={76} feel={3} breakouts itch travel
              colors={{ core: dim('core'), break: dim('break'), itch: dim('itch'), travel: dim('travel') }}
              label={`Example glyph${cur ? `, showing only ${cur.name.toLowerCase()}` : ' with all four layers'}`} />
            <div className="col" style={{ gap: 2, minWidth: 0 }}>
              <span style={{ fontSize: 16, lineHeight: '21px', fontWeight: 600 }}>{detail.title}</span>
              <span style={{ fontSize: 13, lineHeight: '18px', color: '#5c5c5c' }}>{detail.body}</span>
            </div>
          </div>

          <div role="radiogroup" aria-label="Glyph layers" className="grid2" style={{ gap: 6 }}>
            {LAYERS.map((l) => {
              const on = sel === l.id;
              return (
                <button key={l.id} type="button" role="radio" aria-checked={on} onClick={() => setSel(on ? null : l.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, height: 44, padding: '0 10px', borderRadius: 12, color: on ? '#fff' : '#000', background: on ? '#000' : '#f4f4f4', border: 0, fontSize: 13, fontWeight: 600, textAlign: 'left',
                    // The notes key sits on its own row below the other four.
                    gridColumn: l.id === 'note' ? 'span 2' : undefined }}>
                  {l.id === 'note'
                    ? <span aria-hidden="true" style={{ width: 22, textAlign: 'center', fontSize: 12, fontWeight: 600, ...noteUnderline(true) }}>18</span>
                    : <Dot m={l.icon} size={22} box={36} />}
                  {l.name}
                </button>
              );
            })}
          </div>

          {cur && (
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cur.scale.length}, minmax(0, 1fr))`, gap: 4 }}>
              {cur.scale.map((s) => (
                <div key={s.label} className="col" style={{ alignItems: 'center', gap: 2 }}>
                  {cur.id === 'note'
                    ? <span aria-hidden="true" style={{ height: 32, display: 'flex', alignItems: 'center', fontSize: 15, fontWeight: 600, ...noteUnderline(s.label === 'Note') }}>18</span>
                    : <Dot m={s} size={32} box={40} />}
                  <span style={{ fontSize: 11, lineHeight: '14px', color: '#5c5c5c' }}>{s.label}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ---- One average glyph per month ---- */}
        <MonthlyAverages />

        {/* ---- History of every insight ---- */}
        <section aria-label="Insight history" className="col" style={{ gap: 6, flexShrink: 0 }}>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h2 style={{ margin: 0, fontSize: 20, lineHeight: '26px', fontWeight: 500 }}>All insights</h2>
            <span style={{ fontSize: 12, color: '#5c5c5c' }}>{history.length} recorded</span>
          </div>

          {groups.map((g) => (
            <div key={g.label} className="col">
              <h3 style={{ margin: '14px 0 4px', fontSize: 15, lineHeight: '20px', fontWeight: 600 }}>{g.label}</h3>
              {g.items.map((it) => {
                const { y, m, d: day } = fromOrd(it.date);
                const d = new Date(y, m, day);
                return (
                  <Link key={it.id} to={it.to} className="row"
                    style={{ gap: 12, alignItems: 'flex-start', padding: '12px 0', borderBottom: '1px solid #ececec', textDecoration: 'none', color: '#000' }}>
                    <span className="col" style={{ width: 34, alignItems: 'center', flexShrink: 0 }}>
                      <span style={{ fontSize: 18, lineHeight: '22px', fontWeight: 600 }}>{d.getDate()}</span>
                      <span style={{ fontSize: 11, lineHeight: '14px', color: '#5c5c5c' }}>{d.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
                    </span>
                    <span className="col" style={{ flex: 1, gap: 2, minWidth: 0 }}>
                      <span className="row" style={{ gap: 6 }}>
                        <Dot m={ICON[it.layer]} size={14} box={36} />
                        <span style={{ fontSize: 11, lineHeight: '14px', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#5c5c5c' }}>{it.tag}</span>
                      </span>
                      <span style={{ fontSize: 15, lineHeight: '20px', fontWeight: 600 }}>{it.title}</span>
                      <span style={{ fontSize: 13, lineHeight: '18px', color: '#5c5c5c' }}>{it.body}</span>
                    </span>
                    <Chevron size={14} style={{ marginTop: 4, flexShrink: 0, color: '#9a9a9a' }} />
                  </Link>
                );
              })}
            </div>
          ))}
        </section>
      </div>

      <Nav active="insights" />
    </main>
  );
}
