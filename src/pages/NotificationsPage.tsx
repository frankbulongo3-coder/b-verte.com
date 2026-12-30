import { useState } from 'react';
import {
  FaAt, FaBell, FaComments, FaGraduationCap, FaHeart, FaMessage, FaTriangleExclamation, FaUserPlus, FaUsers,
} from 'react-icons/fa6';
import { notifications as seed, type NotifItem } from '../lib/showcase';

function iconFor(type: NotifItem['type']) {
  switch (type) {
    case 'like': return <FaHeart size={15} aria-hidden />;
    case 'follow': return <FaUserPlus size={14} aria-hidden />;
    case 'comment': return <FaComments size={15} aria-hidden />;
    case 'mention': return <FaAt size={15} aria-hidden />;
    case 'message': return <FaMessage size={14} aria-hidden />;
    case 'community': return <FaUsers size={14} aria-hidden />;
    case 'course': return <FaGraduationCap size={15} aria-hidden />;
    case 'alert': return <FaTriangleExclamation size={14} aria-hidden />;
  }
}

const tileFor = (type: NotifItem['type'], unread: boolean) =>
  type === 'alert'
    ? 'bg-amber-50 text-amber-600 ring-amber-200/70'
    : unread
      ? 'bg-brand-600 text-white shadow-md shadow-brand-700/25'
      : 'bg-brand-50 text-brand-700 ring-1 ring-brand-600/15';

export default function NotificationsPage() {
  const [items, setItems] = useState<NotifItem[]>(seed);
  const unread = items.filter((i) => i.unread).length;

  const markAll = () => setItems((prev) => prev.map((i) => ({ ...i, unread: false })));
  const open = (id: string) => setItems((prev) => prev.map((i) => (i.id === id ? { ...i, unread: false } : i)));

  return (
    <main className="max-w-xl lg:max-w-2xl mx-auto px-3 sm:px-4 py-4 pb-28">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold tracking-tight text-[1.6rem] text-brand-950 flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-brand-700 text-white flex items-center justify-center shadow-lg shadow-brand-700/25">
              <FaBell size={17} aria-hidden />
            </span>
            Notifications
          </h1>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted mt-2">
            {unread} non lue{unread > 1 ? 's' : ''}
          </p>
        </div>
        {unread > 0 && (
          <button onClick={markAll} className="bg-brand-600 hover:bg-brand-700 text-white font-display font-bold text-[13px] rounded-full px-4 py-2 shadow-sm shadow-brand-700/25 transition active:scale-95 shrink-0">
            Tout marquer lu
          </button>
        )}
      </div>

      {(['Aujourd\'hui', 'Hier'] as const).map((group) => {
        const groupItems = items.filter((i) => i.group === group);
        if (!groupItems.length) return null;
        return (
          <section key={group} className="mt-5">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted px-1">{group}</h2>
            <ul className="mt-2.5 space-y-2">
              {groupItems.map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => open(n.id)}
                    className={`w-full flex items-start gap-3 text-left rounded-[1.2rem] px-4 py-3.5 ring-1 transition active:scale-[0.99] ${
                      n.unread ? 'bg-brand-50/70 ring-brand-600/15' : 'bg-white ring-line hover:ring-brand-600/25'
                    }`}
                  >
                    <span className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${tileFor(n.type, n.unread)}`}>
                      {iconFor(n.type)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-[14px] leading-snug ${n.unread ? 'font-semibold text-ink' : 'text-neutral-700'}`}>{n.text}</span>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-muted mt-1 block">{n.time}</span>
                    </span>
                    {n.unread && <span className="w-2.5 h-2.5 rounded-full bg-brand-600 shrink-0 mt-1.5" aria-label="Non lu" />}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
