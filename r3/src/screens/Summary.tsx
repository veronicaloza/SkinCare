import type { ReactNode } from 'react';
import { average } from '../components/MonthlyAverages';
import { TopBar } from '../components/ui';
import { FEELS, ITCH } from '../glyph';
import { MONTHS, NOW, PRODUCT_NAME, PRODUCT_START } from '../history';
import { useInsights } from '../insights';
import { ROUTINES, useCodeAt, useStore } from '../store';

/** A printable one-page summary to bring to a dermatologist. */
export default function Summary() {
  const { name } = useStore();
  const codeAt = useCodeAt();
  const { current } = useInsights();

  // The last 3 months, oldest first.
  const months = [2, 1, 0].map((k) => {
    const i = NOW.y * 12 + NOW.m - k;
    return average(codeAt, Math.floor(i / 12), i % 12);
  });
  const range = `${MONTHS[months[0].m].slice(0, 3)}–${MONTHS[months[2].m].slice(0, 3)} ${NOW.y}`;
  const start = new Date(PRODUCT_START.y, PRODUCT_START.m, PRODUCT_START.d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const patterns = current.filter((p) => p.id !== 'sweets');
  const noEffect = current.filter((p) => p.id === 'sweets');

  return (
    <main className="screen summary">
      <div className="no-print">
        <TopBar back="/profile" title="Skin summary" wide
          right={<button type="button" className="pill-link" onClick={() => window.print()}>Print</button>} />
      </div>

      <div className="scroll no-bar print-flow" style={{ gap: 18 }}>
        <div className="col" style={{ gap: 2 }}>
          <span style={{ fontSize: 22, lineHeight: '28px', fontWeight: 600 }}>{name} · skin summary</span>
          <span style={{ fontSize: 14, color: '#707070' }}>{range}, from daily Clearday logs</span>
        </div>

        <Block title="Month by month">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: '#707070' }}>
                <Th>Month</Th><Th>Mostly</Th><Th>Breakouts</Th><Th>Itchy</Th><Th>Logged</Th>
              </tr>
            </thead>
            <tbody>
              {months.map((a) => (
                <tr key={a.m} style={{ borderTop: '1px solid #e6e6e6' }}>
                  <Td bold>{MONTHS[a.m].slice(0, 3)}{a.y === NOW.y && a.m === NOW.m ? '*' : ''}</Td>
                  <Td>{a.feel == null ? '—' : FEELS[Math.round(a.feel)]}</Td>
                  <Td>{a.breakoutDays} days</Td>
                  <Td>{a.itchyDays} days{a.itchyDays ? `, ${ITCH[a.itchLevel - 1].toLowerCase()}` : ''}</Td>
                  <Td>{a.logged}/{a.days}</Td>
                </tr>
              ))}
            </tbody>
          </table>
          <span style={{ fontSize: 12, color: '#707070' }}>* {MONTHS[NOW.m]} so far.</span>
        </Block>

        <Block title="Patterns in the logs">
          {patterns.map((p) => (
            <div key={p.id} className="col" style={{ gap: 2, padding: '8px 0', borderTop: '1px solid #e6e6e6' }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>{p.title}</span>
              <span style={{ fontSize: 13, lineHeight: '18px' }}>{p.body}</span>
              <span style={{ fontSize: 12, color: '#707070' }}>Based on {p.n} logged days</span>
            </div>
          ))}
          {noEffect.map((p) => (
            <span key={p.id} style={{ fontSize: 13, color: '#707070', paddingTop: 6 }}>No link found: {p.body}</span>
          ))}
        </Block>

        <Block title="Current routine">
          {(['Morning', 'Night'] as const).map((when, k) => (
            <div key={when} style={{ fontSize: 13, lineHeight: '19px' }}>
              <b style={{ fontWeight: 600 }}>{when}:</b> {ROUTINES[k].map(([, product]) => product).join(' · ')}
            </div>
          ))}
          <div style={{ fontSize: 13, lineHeight: '19px' }}>
            <b style={{ fontWeight: 600 }}>New product:</b> {PRODUCT_NAME}, started {start}
          </div>
        </Block>

        <p style={{ margin: 0, fontSize: 12, color: '#707070' }}>Self-logged daily. These are patterns, not a diagnosis.</p>
      </div>
    </main>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="col" style={{ gap: 6 }}>
      <h2 className="eyebrow">{title}</h2>
      {children}
    </section>
  );
}
const Th = ({ children }: { children: ReactNode }) => <th style={{ fontWeight: 500, padding: '4px 6px 6px 0' }}>{children}</th>;
const Td = ({ children, bold }: { children: ReactNode; bold?: boolean }) => <td style={{ padding: '7px 6px 7px 0', fontWeight: bold ? 600 : 400 }}>{children}</td>;
