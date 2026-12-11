import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Chevron, Note } from '../components/Icons';
import { TopBar } from '../components/ui';
import { useStore } from '../store';

export default function Profile() {
  const { name, reminders } = useStore();
  const onCount = reminders.filter((r) => r.on).length;

  return (
    <main className="screen">
      <TopBar back="/" title="Profile" />

      <div className="col" style={{ alignItems: 'center', gap: 10, padding: '8px 0 4px' }}>
        <span aria-hidden="true" style={{ width: 88, height: 88, borderRadius: 999, background: '#FF99DD', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, fontWeight: 600 }}>
          {name.charAt(0)}
        </span>
        <span style={{ fontSize: 24, lineHeight: '30px', fontWeight: 500 }}>{name}</span>
      </div>

      <nav aria-label="Profile" className="col" style={{ borderTop: '1px solid #e6e6e6' }}>
        <Row to="/reminders" icon={<Bell size={20} />} title="Reminders"
          sub={onCount ? `${onCount} of ${reminders.length} on` : 'All off'} />
        <Row to="/learn" icon={<span style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', fontWeight: 600, fontSize: 18 }}>i</span>}
          title="Why we ask" sub="The research behind each question" />
        <Row to="/summary" icon={<Note size={20} />} title="Summary for your dermatologist" sub="Last 3 months on one page, ready to print" />
      </nav>
    </main>
  );
}

function Row({ to, icon, title, sub }: { to: string; icon: ReactNode; title: string; sub: string }) {
  return (
    <Link to={to} className="row" style={{ gap: 14, minHeight: 72, borderBottom: '1px solid #e6e6e6', textDecoration: 'none', color: '#000' }}>
      <span style={{ width: 44, height: 44, borderRadius: 999, border: '1.5px solid #000', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{icon}</span>
      <span className="col" style={{ flex: 1 }}>
        <span style={{ fontSize: 17, lineHeight: '22px', fontWeight: 500 }}>{title}</span>
        <span className="small muted">{sub}</span>
      </span>
      <Chevron size={18} />
    </Link>
  );
}
