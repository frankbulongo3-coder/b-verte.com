import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PiArrowLeft, PiCheckCircle, PiCalendar, PiUsers } from 'react-icons/pi';
import { communities, events, type Community } from '../lib/showcase';
import { useLang, catLabel } from '../lib/i18n';

const CATS = ['Toutes', 'Climat', 'Énergie', 'Santé', 'Agriculture', 'Innovation', 'Environnement'];

function loadJoined(): string[] {
  try { return JSON.parse(localStorage.getItem('bv-joined-communities') || '[]'); } catch { return []; }
}

function useJoined() {
  const [joined, setJoined] = useState<string[]>(loadJoined);
  const toggle = (id: string) => {
    setJoined((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try { localStorage.setItem('bv-joined-communities', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };
  return { joined, toggle };
}

function JoinButton({ community, joined, toggle, block = false }: { community: Community; joined: string[]; toggle: (id: string) => void; block?: boolean }) {
  const { t } = useLang();
  const isIn = joined.includes(community.id);
  return (
    <button
      onClick={() => toggle(community.id)}
      aria-pressed={isIn}
      className={`font-display font-bold text-[13px] rounded-full px-4 py-2 transition active:scale-95 shrink-0 ${
        block ? 'w-full py-2.5 ' : ''
      }${isIn ? 'bg-brand-50 text-brand-800 ring-1 ring-brand-600/25' : 'bg-brand-600 text-white shadow-sm shadow-brand-700/25 hover:bg-brand-700'}`}
    >
      {isIn ? t.communities.member : t.communities.join}
    </button>
  );
}

export default function CommunitiesPage() {
  const { t, lang } = useLang();
  const [cat, setCat] = useState('Toutes');
  const [query, setQuery] = useState('');
  const [mineOnly, setMineOnly] = useState(false);
  const { joined, toggle } = useJoined();

  const list = useMemo(
    () =>
      communities.filter(
        (c) =>
          (cat === 'Toutes' || c.category === cat) &&
          (!mineOnly || joined.includes(c.id)) &&
          (!query.trim() || `${c.name} ${c.description}`.toLowerCase().includes(query.trim().toLowerCase())),
      ),
    [cat, mineOnly, joined, query],
  );

  return (
    <main className="max-w-xl lg:max-w-5xl mx-auto px-3 sm:px-4 py-4 pb-28 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold tracking-tight text-[1.6rem] text-brand-950">{t.nav.communities}</h1>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted mt-1">
            {t.communities.subtitle}
          </p>
        </div>
        <CreateCommunityInline />
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1" role="tablist" aria-label={t.communities.catsAria}>
        {CATS.map((c) => (
          <button
            key={c}
            role="tab"
            aria-selected={cat === c}
            onClick={() => setCat(c)}
            className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-display font-bold transition active:scale-95 ${
              cat === c ? 'bg-brand-700 text-white shadow-sm' : 'bg-white text-neutral-600 ring-1 ring-line hover:text-brand-800'
            }`}
          >
            {catLabel(c, lang)}
          </button>
        ))}
        <button
          onClick={() => setMineOnly(!mineOnly)}
          aria-pressed={mineOnly}
          className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-display font-bold transition active:scale-95 ${
            mineOnly ? 'bg-solar-400 text-brand-950 shadow-sm' : 'bg-white text-neutral-600 ring-1 ring-line hover:text-brand-800'
          }`}
        >
          {t.communities.mineOnly.replace('{n}', String(joined.length))}
        </button>
      </div>

      <label className="sr-only" htmlFor="comm-search">{t.communities.searchLabel}</label>
      <input
        id="comm-search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t.communities.searchPlaceholder}
        className="w-full bg-white ring-1 ring-line rounded-full px-4 py-2.5 text-[15px] outline-none focus:ring-brand-600/40 placeholder:text-muted"
      />

      {list.length === 0 ? (
        <p className="bg-white rounded-[1.4rem] ring-1 ring-line px-4 py-10 text-center text-sm text-muted">
          {t.communities.empty}
        </p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {list.map((c) => (
            <article key={c.id} className="bg-white rounded-[1.4rem] ring-1 ring-line overflow-hidden shadow-[0_1px_2px_rgba(23,37,29,0.05)] hover:ring-brand-600/25 transition">
              <Link to={`/community/${c.id}`} className="block relative">
                <img src={c.cover} alt="" className="h-28 w-full object-cover" loading="lazy" />
                <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 bg-white/90 backdrop-blur rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-800">
                  <PiUsers size={10} aria-hidden /> {c.members} {t.communities.members}
                </span>
              </Link>
              <div className="px-4 py-3.5">
                <div className="flex items-start gap-2">
                  <span className="w-10 h-10 rounded-2xl bg-brand-700 text-white font-display font-extrabold flex items-center justify-center shrink-0">{c.name[0]}</span>
                  <div className="min-w-0 flex-1">
                    <Link to={`/community/${c.id}`} className="font-display font-bold tracking-tight flex items-center gap-1.5 hover:text-brand-800">
                      <span className="truncate">{c.name}</span>
                      {c.verified && <PiCheckCircle size={13} className="text-brand-600 shrink-0" aria-label={t.common.verifiedCommunity} />}
                    </Link>
                    <p className="text-[13px] text-muted truncate">{c.description}</p>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-brand-700 mt-1">{catLabel(c.category, lang)}</p>
                  </div>
                  <JoinButton community={c} joined={joined} toggle={toggle} />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

function CreateCommunityInline() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [created, setCreated] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    let mine: Community[] = [];
    try { mine = JSON.parse(localStorage.getItem('bv-my-communities') || '[]'); } catch { /* ignore */ }
    mine.unshift({ id: `mine-${Date.now()}`, name: name.trim(), handle: `@${name.trim().replace(/\s+/g, '')}`, description: desc.trim() || t.communities.defaultDesc, members: '1', category: 'Climat', cover: '/demo/salongo.jpg', verified: false, about: desc.trim() || t.communities.defaultAbout });
    communities.unshift(mine[0]);
    try { localStorage.setItem('bv-my-communities', JSON.stringify(mine)); } catch { /* ignore */ }
    setCreated(name.trim());
    setName(''); setDesc(''); setOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="bg-brand-600 hover:bg-brand-700 text-white font-display font-bold text-[13px] rounded-full px-4 py-2.5 shadow-sm shadow-brand-700/25 transition active:scale-95 shrink-0"
      >
        + {t.communities.create}
      </button>
      {open && (
        <form onSubmit={submit} className="absolute right-0 top-12 z-30 w-72 bg-white rounded-2xl ring-1 ring-line shadow-xl p-4 space-y-2.5">
          <p className="font-display font-bold text-[15px]">{t.communities.createTitle}</p>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder={t.communities.namePlaceholder} className="w-full rounded-xl ring-1 ring-line px-3 py-2 text-sm outline-none focus:ring-brand-600/40" />
          <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={t.communities.descPlaceholder} className="w-full rounded-xl ring-1 ring-line px-3 py-2 text-sm outline-none focus:ring-brand-600/40" />
          <button className="w-full bg-brand-600 text-white font-display font-bold text-sm rounded-full py-2 active:scale-95 transition">{t.communities.create}</button>
        </form>
      )}
      {created && <p className="absolute right-0 top-12 z-30 w-64 bg-brand-50 ring-1 ring-brand-600/20 text-brand-800 text-[13px] font-semibold rounded-2xl px-3.5 py-2.5 shadow-lg">{t.communities.createdToast.replace('{name}', created)}</p>}
    </div>
  );
}

export function CommunityDetailPage() {
  const { t, lang } = useLang();
  const { id } = useParams();
  const community = communities.find((c) => c.id === id);
  const { joined, toggle } = useJoined();
  const [tab, setTab] = useState<'Publications' | 'Discussions' | 'Événements' | 'À propos'>('Publications');
  const tabLabel = (x: string) => ({ Publications: t.communities.tabPosts, Discussions: t.communities.tabDiscussions, Événements: t.communities.tabEvents, 'À propos': t.communities.tabAbout } as Record<string, string>)[x] ?? x;

  if (!community) {
    return (
      <main className="max-w-xl mx-auto px-4 py-10 pb-28 text-center">
        <p className="font-display font-bold">{t.communities.notFoundTitle}</p>
        <Link to="/communities" className="inline-block mt-3 text-brand-700 font-bold text-sm hover:underline">{t.communities.backToCommunities}</Link>
      </main>
    );
  }

  return (
    <main className="max-w-xl lg:max-w-3xl mx-auto pb-28">
      <div className="relative">
        <img src={community.cover} alt="" className="h-44 w-full object-cover sm:rounded-b-[1.6rem]" />
        <Link to="/communities" className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white/85 backdrop-blur flex items-center justify-center text-brand-900 shadow active:scale-95 transition" aria-label={t.common.back}>
          <PiArrowLeft size={14} aria-hidden />
        </Link>
      </div>

      <div className="px-4 -mt-10 relative">
        <div className="flex items-end gap-3">
          <span className="w-[72px] h-[72px] rounded-[1.3rem] bg-brand-700 text-white font-display font-extrabold text-2xl flex items-center justify-center ring-4 ring-white shrink-0">
            {community.name[0]}
          </span>
          <div className="min-w-0 pb-1">
            <h1 className="font-display font-extrabold tracking-tight text-xl flex items-center gap-1.5">
              <span className="truncate">{community.name}</span>
              {community.verified && <PiCheckCircle size={16} className="text-brand-600 shrink-0" aria-label={t.common.verifiedShort} />}
            </h1>
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted mt-0.5">{t.communities.metaLine.replace('{members}', community.members).replace('{category}', catLabel(community.category, lang))}</p>
          </div>
        </div>

        <p className="text-[15px] leading-relaxed text-neutral-700 mt-3">{community.description}</p>
        <div className="mt-4">
          <JoinButton community={community} joined={joined} toggle={toggle} block />
        </div>

        <div className="flex gap-5 mt-5 border-b border-line" role="tablist" aria-label={t.communities.sectionsAria}>
          {(['Publications', 'Discussions', 'Événements', 'À propos'] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`pb-2.5 text-sm font-display font-bold transition ${tab === t ? 'text-brand-700 border-b-[3px] border-brand-600 -mb-px' : 'text-neutral-500 hover:text-brand-800'}`}
            >
              {tabLabel(t)}
            </button>
          ))}
        </div>

        <div className="py-4">
          {tab === 'Publications' && (
            <p className="text-sm text-muted bg-white rounded-2xl ring-1 ring-line px-4 py-6 text-center">
              {t.communities.postsTabText.split('{name}')[0]}<strong className="text-neutral-800">{community.name}</strong>{t.communities.postsTabText.split('{name}')[1]}
              <span className="block mt-3"><Link to="/new" className="bg-brand-600 text-white font-display font-bold text-[13px] rounded-full px-4 py-2 active:scale-95 transition inline-block">{t.common.publish}</Link></span>
            </p>
          )}
          {tab === 'Discussions' && (
            <ul className="space-y-2.5">
              {t.communities.discussionTopics.map((d) => (
                <li key={d} className="bg-white rounded-2xl ring-1 ring-line px-4 py-3.5 font-semibold text-[14px]">{d}</li>
              ))}
            </ul>
          )}
          {tab === 'Événements' && (
            <ul className="space-y-2.5">
              {events.slice(0, 2).map((e) => (
                <li key={e.id} className="bg-white rounded-2xl ring-1 ring-line px-4 py-3.5 flex items-center gap-3">
                  <img src={e.image} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0" loading="lazy" />
                  <span className="min-w-0">
                    <span className="block font-display font-bold text-[14px] truncate">{e.title}</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-muted mt-0.5"><PiCalendar size={10} aria-hidden /> {e.date} · {e.location}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {tab === 'À propos' && (
            <div className="bg-white rounded-2xl ring-1 ring-line px-4 py-4">
              <p className="text-[15px] leading-relaxed text-neutral-700">{community.about}</p>
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted mt-3">{t.communities.aboutAdmin.replace('{handle}', community.handle)}</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
