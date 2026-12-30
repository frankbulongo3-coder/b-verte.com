import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PiArrowLeft, PiChecks, PiMagnifyingGlass, PiPaperclip, PiPaperPlaneTilt, PiNotePencil, PiSmiley } from 'react-icons/pi';
import Avatar from '../components/Avatar';
import { conversations, type Conversation } from '../lib/showcase';
import type { Profile } from '../lib/types';

function toProfile(name: string): Profile {
  return { id: name, display_name: name, avatar_path: null, bio: '', created_at: new Date().toISOString() };
}

/** Messages footer notice — text only, no logos. Pinned just on top of the bottom bar. */
function MessagesFooterNote({ className = '' }: { className?: string }) {
  return (
    <p
      role="note"
      className={`mx-auto w-fit max-w-full truncate rounded-full bg-appbg/85 backdrop-blur px-3 py-1 font-futura text-[10px] font-semibold uppercase tracking-[0.2em] text-muted ${className}`}
    >
      Messages chiffrés · © {new Date().getFullYear()} B-VERTE — Tous droits réservés
    </p>
  );
}

export default function MessagesPage() {
  const [query, setQuery] = useState('');
  const list = conversations.filter((c) => !query.trim() || c.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <main className="max-w-xl lg:max-w-2xl mx-auto px-3 sm:px-4 py-4 pb-40">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold tracking-tight text-[1.6rem] text-brand-950">Messages</h1>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted mt-1">
            Conversations · {conversations.reduce((s, c) => s + c.unread, 0)} non lues
          </p>
        </div>
        <Link to="/explore" aria-label="Nouveau message" className="w-10 h-10 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-lg shadow-brand-700/25 active:scale-95 transition">
          <PiNotePencil size={15} aria-hidden />
        </Link>
      </div>

      <label className="flex items-center gap-2.5 bg-white ring-1 ring-line rounded-full px-4 py-3 mt-4 shadow-[0_1px_2px_rgba(23,37,29,0.05)] focus-within:ring-brand-600/40">
        <PiMagnifyingGlass size={15} className="text-muted shrink-0" aria-hidden />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher une conversation…" className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-muted min-w-0" aria-label="Rechercher une conversation" />
      </label>

      <ul className="mt-4 space-y-2">
        {list.map((c) => (
          <li key={c.id}>
            <Link to={`/messages/${c.id}`} className="flex items-center gap-3 bg-white rounded-[1.2rem] ring-1 ring-line px-4 py-3.5 hover:ring-brand-600/25 transition active:scale-[0.99]">
              <span className="relative shrink-0">
                <Avatar profile={toProfile(c.name)} size={50} />
                <span className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full ring-2 ring-white ${c.online ? 'bg-brand-500' : 'bg-neutral-300'}`} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className={`font-display font-bold tracking-tight truncate ${c.unread ? 'text-ink' : 'text-neutral-800'}`}>{c.name}</span>
                  <span className={`font-mono text-[10px] shrink-0 ${c.unread ? 'text-brand-700 font-bold' : 'text-muted'}`}>{c.time}</span>
                </span>
                <span className="block text-[12px] text-brand-600 font-medium">{c.role} · {c.online ? 'en ligne' : `vu ${c.lastSeen}`}</span>
                <span className="flex items-center justify-between gap-2 mt-0.5">
                  <span className={`text-[14px] truncate ${c.unread ? 'font-semibold text-neutral-800' : 'text-muted'}`}>{c.lastMessage}</span>
                  {c.unread > 0 && (
                    <span className="min-w-[20px] h-5 px-1 rounded-full bg-brand-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">{c.unread}</span>
                  )}
                </span>
              </span>
            </Link>
          </li>
        ))}
        {list.length === 0 && (
          <li className="bg-white rounded-[1.4rem] ring-1 ring-line px-4 py-8 text-center text-sm text-muted">Aucune conversation trouvée.</li>
        )}
      </ul>

      {/* Fixed just on top of the bottom bar */}
      <div className="fixed inset-x-0 bottom-[96px] z-30 pointer-events-none px-3">
        <MessagesFooterNote />
      </div>
    </main>
  );
}

type Msg = Conversation['messages'][number];

export function ConversationPage() {
  const { id } = useParams();
  const conv = conversations.find((c) => c.id === id);
  const [msgs, setMsgs] = useState<Msg[]>(conv?.messages ?? []);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs, typing]);

  if (!conv) {
    return (
      <main className="max-w-xl mx-auto px-4 py-10 pb-28 text-center">
        <p className="font-display font-bold">Conversation introuvable</p>
        <Link to="/messages" className="inline-block mt-3 text-brand-700 font-bold text-sm hover:underline">← Tous les messages</Link>
      </main>
    );
  }

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    setMsgs((m) => [...m, { from: 'me', text: value, time }]);
    setText('');
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      setMsgs((m) => [...m, { from: 'them', text: 'Merci pour ton message ! On continue l’action ensemble. 🌱', time }]);
    }, 1300);
  };

  return (
    <main className="max-w-xl lg:max-w-2xl mx-auto px-3 sm:px-4 py-4 pb-52 flex flex-col min-h-[calc(100dvh-64px)]">
      <div className="sticky top-[72px] z-20 flex items-center gap-3 bg-white rounded-[1.3rem] ring-1 ring-line px-4 py-3 shadow-[0_4px_18px_-6px_rgba(7,91,54,0.18)]">
        <Link to="/messages" aria-label="Retour aux messages" className="text-brand-800 active:scale-95 transition">
          <PiArrowLeft size={16} aria-hidden />
        </Link>
        <span className="relative shrink-0">
          <Avatar profile={toProfile(conv.name)} size={42} />
          <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-white ${conv.online || typing ? 'bg-brand-500' : 'bg-neutral-300'}`} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display font-bold tracking-tight truncate">{conv.name}</span>
          <span className={`flex items-center gap-1.5 text-[12px] font-medium ${conv.online || typing ? 'text-brand-600' : 'text-muted'}`}>
            <span className={`w-2 h-2 rounded-full shrink-0 ${conv.online || typing ? 'bg-brand-500' : 'bg-neutral-300'}`} aria-hidden />
            <span className="truncate">{typing ? 'écrit…' : conv.online ? 'En ligne' : `Vu ${conv.lastSeen}`}</span>
          </span>
        </span>
      </div>

      <div
        className="flex-1 py-5 px-1"
        aria-live="polite"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(17,148,71,0.08) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      >
        <div className="flex justify-center pb-4">
          <span className="rounded-full bg-white ring-1 ring-line px-3 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-muted shadow-sm">
            {conv.messages[0]?.time === 'Hier' ? 'Hier' : "Aujourd'hui"}
          </span>
        </div>

        {msgs.map((m, i) => {
          const grouped = msgs[i - 1]?.from === m.from;
          const lastInGroup = !msgs[i + 1] || msgs[i + 1].from !== m.from;
          const read = m.from === 'me' && msgs.slice(i + 1).some((x) => x.from === 'them');
          return (
            <div key={i} className={`flex items-end gap-2 ${grouped ? 'mt-1' : 'mt-3.5'} ${m.from === 'me' ? 'justify-end' : 'justify-start'}`}>
              {m.from === 'them' &&
                (lastInGroup ? (
                  <Avatar profile={toProfile(conv.name)} size={30} />
                ) : (
                  <span className="w-[30px] shrink-0" aria-hidden />
                ))}
              <div
                className={`max-w-[78%] px-4 py-2.5 ${
                  m.from === 'me'
                    ? 'bg-brand-600 text-white shadow-md shadow-brand-700/20 rounded-[1.25rem] rounded-br-md'
                    : 'bg-white text-neutral-800 ring-1 ring-line shadow-sm rounded-[1.25rem] rounded-bl-md'
                }`}
              >
                <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">{m.text}</p>
                <p className={`flex items-center justify-end gap-1 font-mono text-[9px] uppercase tracking-wider mt-1 ${m.from === 'me' ? 'text-white/75' : 'text-muted'}`}>
                  {m.time}
                  {m.from === 'me' && <PiChecks size={14} className={read ? 'text-sky-300' : 'text-white/70'} aria-hidden />}
                </p>
              </div>
            </div>
          );
        })}

        {typing && (
          <div className="flex items-end gap-2 mt-3.5" aria-label={`${conv.name} est en train d’écrire`}>
            <Avatar profile={toProfile(conv.name)} size={30} />
            <div className="bg-white ring-1 ring-line shadow-sm rounded-[1.25rem] rounded-bl-md px-4 py-3.5 flex items-center gap-1.5">
              {[0, 1, 2].map((d) => (
                <span key={d} className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce" style={{ animationDelay: `${d * 180}ms` }} aria-hidden />
              ))}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="fixed bottom-[118px] inset-x-0 z-30 pointer-events-none">
        <div className="max-w-xl lg:max-w-2xl mx-auto px-3 sm:px-4">
          <div className="pointer-events-auto flex items-center gap-2 bg-white/85 backdrop-blur-xl ring-1 ring-line rounded-full p-1.5 shadow-[0_10px_35px_-10px_rgba(7,91,54,0.35)]">
            <button type="button" onClick={() => setText((t) => `${t} 🌱`)} aria-label="Ajouter un emoji" className="w-10 h-10 rounded-full text-brand-700 hover:bg-brand-50 flex items-center justify-center shrink-0 transition active:scale-95">
              <PiSmiley size={18} aria-hidden />
            </button>
            <button type="button" aria-label="Joindre un fichier" className="w-10 h-10 rounded-full text-brand-700 hover:bg-brand-50 flex items-center justify-center shrink-0 transition active:scale-95">
              <PiPaperclip size={16} aria-hidden />
            </button>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Écrire un message…"
              aria-label="Écrire un message"
              className="flex-1 min-w-0 bg-transparent outline-none text-[15px] px-1 placeholder:text-muted"
            />
            <button type="submit" aria-label="Envoyer" disabled={!text.trim()} className="w-10 h-10 rounded-full bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white flex items-center justify-center shrink-0 shadow shadow-brand-700/25 transition active:scale-95">
              <PiPaperPlaneTilt size={15} aria-hidden />
            </button>
          </div>
        </div>
      </form>

      {/* Fixed just on top of the bottom bar, under the composer */}
      <div className="fixed inset-x-0 bottom-[96px] z-30 pointer-events-none px-3">
        <MessagesFooterNote />
      </div>
    </main>
  );
}
