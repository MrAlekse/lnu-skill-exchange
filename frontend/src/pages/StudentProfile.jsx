import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRightLeft, GraduationCap, Lightbulb, MessageSquare, Pencil, UserX, Undo2 } from 'lucide-react'
import { api } from '../api.js'
import { Avatar, CATEGORY_STYLE, Empty, Spinner, STATUS } from '../components/ui.jsx'

function Skills({ title, icon: Icon, items, highlight = [] }) {
  return (
    <section className="card p-5">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><Icon className="h-5 w-5 text-gold" aria-hidden /> {title}</h2>
      {items.length === 0 && <p className="text-sm text-ink/60">Nothing listed yet.</p>}
      <ul className="flex flex-wrap gap-2">
        {items.map((s) => {
          const st = CATEGORY_STYLE[s.category] || CATEGORY_STYLE.Others, C = st.icon, hit = highlight.includes(s.name)
          return (
            <li key={s.entry_id} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${hit ? 'bg-emerald-100 ring-1 ring-emerald-400 dark:bg-emerald-500/15' : 'bg-brand-50'}`}>
              <C className={`h-4 w-4 ${st.color}`} aria-hidden /> <span className="font-medium">{s.name}</span> <span className="text-xs text-ink/55">{s.level}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* "View profile": what a student's public page looks like. Opened from names and photos all over the site. */
export default function StudentProfile({ params, go, requestExchange, cancelRequest }) {
  const [p, setP] = useState(null)
  const [missing, setMissing] = useState(false)
  const load = () => api(`/students/${params.id}`).then(setP).catch(() => setMissing(true))
  useEffect(() => { if (params.id) load(); else setMissing(true) }, [params.id])

  if (missing) return <Empty icon={UserX} title="Profile not found" action={<button className="btn" onClick={() => go('explore')}>Explore students</button>}>This student may have left LNU Skill Exchange.</Empty>
  if (!p) return <Spinner label="Loading profile..." />

  const last = p.last_status && STATUS[p.last_status]
  return (
    <div className="space-y-4">
      <button onClick={() => history.length > 1 ? history.back() : go('dashboard')} className="inline-flex items-center gap-1.5 rounded-lg py-1 text-sm font-medium text-link hover:underline"><ArrowLeft className="h-4 w-4" /> Back</button>
      {p.is_me && <p className="rounded-xl bg-brand-100 px-4 py-3 text-sm">This is how other students see your profile.</p>}
      <section className="card overflow-hidden">
        <div className="h-28 bg-gradient-to-r from-[#09122c] via-[#17275c] to-[#2563eb] sm:h-36" />
        <div className="flex flex-col items-center gap-4 px-5 pb-5 sm:flex-row sm:items-end">
          <div className="-mt-14 rounded-full bg-surface p-1.5"><Avatar person={p} size="h-28 w-28" text="text-3xl" dot /></div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h1 className="text-2xl font-semibold sm:text-3xl">{p.name}</h1>
            <p className="text-sm text-ink/65">@{p.username} &bull; {[p.course, p.year].filter(Boolean).join(' • ') || 'LNU student'} {p.online && <span className="ml-1 text-emerald-600 dark:text-emerald-400">&bull; Online now</span>}</p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            {p.is_me ? (
              <button className="btn" onClick={() => go('profile')}><Pencil className="h-4 w-4" aria-hidden /> Edit my profile</button>
            ) : (<>
              {p.pending_request_id
                ? <button className="btn-ghost" onClick={async () => { if (await cancelRequest(p.pending_request_id, p.name)) load() }}><Undo2 className="h-4 w-4" aria-hidden /> Cancel request</button>
                : p.incoming_request_id
                  ? <button className="btn" onClick={() => go('requests')}><ArrowRightLeft className="h-4 w-4" aria-hidden /> Answer their request</button>
                  : <button className="btn" onClick={async () => { if (await requestExchange(p.id, p.they_teach_me[0] || p.teach[0]?.name)) load() }}><ArrowRightLeft className="h-4 w-4" aria-hidden /> Request swap</button>}
              <button className="btn-ghost" onClick={() => go('messages', { with: p.id })}><MessageSquare className="h-4 w-4" aria-hidden /> Message</button>
            </>)}
          </div>
        </div>
      </section>
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <section className="card p-5">
            <h2 className="mb-2 text-lg font-semibold">About</h2>
            <p className="whitespace-pre-wrap text-[15px] text-ink/80">{p.bio || (p.is_me ? 'You have not written a bio yet.' : `${p.name.split(' ')[0]} has not written a bio yet.`)}</p>
          </section>
          <Skills title="Can teach" icon={GraduationCap} items={p.teach} highlight={p.they_teach_me || []} />
          <Skills title="Wants to learn" icon={Lightbulb} items={p.learn} highlight={p.i_teach_them || []} />
        </div>
        {!p.is_me && (
          <section className="card h-fit p-5">
            <h2 className="mb-3 font-semibold">You and {p.name.split(' ')[0]}</h2>
            <p className="font-display text-4xl font-semibold text-link">{p.compatibility}%</p>
            <p className="text-sm text-ink/60">good fit for a skill swap</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-brand-100"><div className="h-full bg-emerald-500" style={{ width: `${p.compatibility}%` }} /></div>
            <dl className="mt-4 space-y-2 text-sm">
              <div><dt className="text-ink/60">They can teach you</dt><dd className="font-medium">{p.they_teach_me.join(', ') || 'Nothing on your list yet'}</dd></div>
              <div><dt className="text-ink/60">You can teach them</dt><dd className="font-medium">{p.i_teach_them.join(', ') || 'Nothing on their list yet'}</dd></div>
            </dl>
            {last && <p className="mt-4 text-sm">Last request: <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${last.cls}`}>{last.label}</span></p>}
            <p className="mt-4 text-xs text-ink/50">Skills highlighted in green are the ones you match on.</p>
          </section>
        )}
      </div>
    </div>
  )
}
