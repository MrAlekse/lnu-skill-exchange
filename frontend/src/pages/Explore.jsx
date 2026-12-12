import { useEffect, useState } from 'react'
import { ArrowRightLeft, SearchX } from 'lucide-react'
import { api } from '../api.js'
import { Avatar, CATEGORY_STYLE, Empty, PageTitle, Spinner } from '../components/ui.jsx'
import { Reveal } from '../motion.jsx'

export default function Explore({ params, user, requestExchange, go }) {
  const [category, setCategory] = useState(params.category || '')
  const [q, setQ] = useState(params.q || '')
  const [rows, setRows] = useState(null)

  useEffect(() => {
    const t = setTimeout(() => {
      api('/skills?' + new URLSearchParams({ q, category })).then(setRows).catch(() => setRows([]))
      // remember the filter in the address bar, so a refresh shows the same results
      history.replaceState(null, '', '#/explore' + (q || category ? '?' + new URLSearchParams(Object.fromEntries(Object.entries({ q, category }).filter(([, v]) => v))) : ''))
    }, 200)
    return () => clearTimeout(t)
  }, [q, category])

  const visible = (rows || []).filter((r) => r.student_id !== user.id)
  return (
    <Reveal deps={[rows]}>
      <PageTitle title="Explore Skills" hint="See what other LNU students can teach. Tap a name to see their profile, or tap Request to ask for a swap." />
      <div className="-mx-3 mb-4 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <button onClick={() => setCategory('')} className={`chip shrink-0 !px-4 !py-2 !text-sm ${!category ? '!bg-brand !text-white' : ''}`}>All</button>
        {Object.keys(CATEGORY_STYLE).map((c) => (
          <button key={c} onClick={() => setCategory(c)} className={`chip shrink-0 !px-4 !py-2 !text-sm ${category === c ? '!bg-brand !text-white' : ''}`}>{c}</button>
        ))}
      </div>
      <input className="input mb-4 max-w-md" type="search" placeholder="Type a skill or a name, e.g. Excel" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter skills" />
      {!rows && <Spinner />}
      {rows && visible.length === 0 && (
        <Empty icon={SearchX} title="No skills found" action={<button className="btn-ghost" onClick={() => { setQ(''); setCategory('') }}>Show all skills</button>}>
          Try another word or category.
        </Empty>
      )}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((r, i) => {
          const st = CATEGORY_STYLE[r.category] || CATEGORY_STYLE.Others, Icon = st.icon
          return (
            <article key={i} className="card flex flex-col gap-3 p-4 transition hover:shadow-lift">
              <div className="flex items-start gap-3">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${st.tile}`}><Icon className="h-5 w-5" aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">{r.skill_name}</h3>
                  <p className="text-xs text-ink/60">{r.category} &bull; {r.level}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 border-t border-brand-100 pt-3">
                <button className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => go('student', { id: r.student_id })}>
                  <Avatar person={{ name: r.name, avatar: r.avatar ? `/api/uploads/${r.avatar}` : '', online: r.online }} size="h-9 w-9" text="text-xs" dot />
                  <span className="min-w-0"><span className="block truncate text-sm font-medium hover:text-link hover:underline">{r.name}</span><span className="block text-xs text-ink/60">{r.course}</span></span>
                </button>
                <button className="btn !min-h-[40px] !px-3" onClick={() => requestExchange(r.student_id, r.skill_name)}>
                  <ArrowRightLeft className="h-4 w-4" aria-hidden /> Request
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </Reveal>
  )
}
