import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Back } from './Icons';
import { COLORS } from '../glyph';

/** Back arrow · centred title · optional right slot. */
export function TopBar({ back, backLabel = 'Back', title, right, wide }: {
  back?: string; backLabel?: string; title: ReactNode; right?: ReactNode; wide?: boolean;
}) {
  const navigate = useNavigate();
  return (
    <div className={`topbar${wide ? ' wide-right' : ''}`}>
      {back ? (
        <Link to={back} className="iconbtn" aria-label={backLabel}><Back /></Link>
      ) : (
        <button type="button" className="iconbtn" aria-label={backLabel} onClick={() => navigate(-1)}><Back /></button>
      )}
      {typeof title === 'string' ? <h1 className="h-bar">{title}</h1> : title}
      {right ?? <span style={{ width: 44 }} />}
    </div>
  );
}

export function Switch({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="switch" onClick={onToggle}>
      <span />
    </button>
  );
}

/** Pill segmented control (single choice). */
export function Segmented({ options, value, onChange, label }: {
  options: string[]; value: number; onChange: (k: number) => void; label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="seg" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o, k) => (
        <button key={o} type="button" role="radio" aria-checked={value === k} onClick={() => onChange(k)}>{o}</button>
      ))}
    </div>
  );
}

/** Wrapping row of single-choice chips. */
export function ChipRadio({ options, value, onChange, label, small }: {
  options: string[]; value: number; onChange: (k: number) => void; label: string; small?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="wrap">
      {options.map((o, k) => (
        <button key={o} type="button" role="radio" aria-checked={value === k} className={`chip${small ? ' sm' : ''}${value === k ? ' on' : ''}`} onClick={() => onChange(k)}>{o}</button>
      ))}
    </div>
  );
}

/** Wrapping row of multi-select chips. */
export function ChipToggles({ options, on, onToggle, dim }: {
  options: string[]; on: Record<string, boolean>; onToggle: (o: string) => void; dim?: boolean;
}) {
  return (
    <div className="wrap" style={dim ? { opacity: 0.4 } : undefined}>
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={!!on[o]} className={`chip${on[o] ? ' on' : ''}`} onClick={() => onToggle(o)}>{o}</button>
      ))}
    </div>
  );
}

export const toggleKey = (rec: Record<string, boolean>, k: string) => ({ ...rec, [k]: !rec[k] });

/** The one header style for Home, the log screen and the day view:
 *  a 44px button slot on each side, a big centred title and a grey subtitle under it. */
export function PageHeader({ left, title, subtitle, right }: { left?: ReactNode; title: ReactNode; subtitle?: ReactNode; right?: ReactNode }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '44px 1fr 44px', alignItems: 'center', gap: 8 }}>
      {left ?? <span />}
      <div className="col" style={{ gap: 2, alignItems: 'center', textAlign: 'center', minWidth: 0 }}>
        <h1 style={{ margin: 0, fontSize: 26, lineHeight: '32px', fontWeight: 500, letterSpacing: '-0.02em' }}>{title}</h1>
        {subtitle && <p style={{ margin: 0, fontSize: 16, lineHeight: '22px', fontWeight: 500, color: '#707070' }}>{subtitle}</p>}
      </div>
      {right ?? <span />}
    </div>
  );
}

/** A day with a note has its date underlined in blue. One style everywhere. */
export const noteUnderline = (on: boolean): CSSProperties =>
  on ? { textDecoration: 'underline', textDecorationColor: COLORS.note, textDecorationThickness: 2, textUnderlineOffset: 3 } : {};

/** A compact pick-one menu in the app's style (pill button, rounded panel, black pill for the chosen item),
 *  in place of the browser's own dropdown. Keyboard: arrows move, Enter picks, Escape closes. */
export function PillMenu<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly T[]; onChange: (v: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState(0);
  const wrap = useRef<HTMLSpanElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open) return;
    setFocus(Math.max(0, options.indexOf(value)));
    list.current?.focus();
    const away = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (v: T) => { onChange(v); setOpen(false); };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setFocus((k) => Math.min(options.length - 1, k + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setFocus((k) => Math.max(0, k - 1)); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(options[focus]); }
    else if (e.key === 'Escape' || e.key === 'Tab') setOpen(false);
  };

  return (
    <span ref={wrap} style={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }}>
      <button type="button" aria-label={`${label}: ${value}`} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        style={{ height: 40, padding: '0 14px 0 16px', borderRadius: 999, border: '1.5px solid #000', background: open ? '#000' : '#fff', color: open ? '#fff' : '#000', fontSize: 15, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
        {value}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
          style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform 0.15s' }}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && (
        <ul ref={list} role="listbox" aria-label={label} tabIndex={-1} onKeyDown={onKey} aria-activedescendant={`${label}-opt-${focus}`}
          style={{ position: 'absolute', top: 'calc(100% + 6px)', right: 0, zIndex: 20, minWidth: '100%', margin: 0, padding: 4, listStyle: 'none', background: '#fff', border: '1.5px solid #000', borderRadius: 20, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', outline: 'none', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {options.map((o, k) => {
            const on = o === value;
            return (
              <li key={String(o)} id={`${label}-opt-${k}`} role="option" aria-selected={on} onClick={() => pick(o)} onPointerEnter={() => setFocus(k)}
                style={{ height: 36, padding: '0 14px', borderRadius: 999, display: 'flex', alignItems: 'center', fontSize: 15, fontWeight: on ? 600 : 500, cursor: 'pointer',
                  background: on ? '#000' : k === focus ? '#f0f0f0' : 'transparent', color: on ? '#fff' : '#000' }}>
                {o}
              </li>
            );
          })}
        </ul>
      )}
    </span>
  );
}
