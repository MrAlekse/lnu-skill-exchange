import { useEffect, useState } from 'react'
import { ArrowRightLeft, MessageSquare, Undo2, Users } from 'lucide-react'
import { api } from '../api.js'
import { Avatar, Empty, PageTitle, Spinner } from '../components/ui.jsx'
import { Reveal } from '../motion.jsx'

function Score({ value }) {
  const tone = value >= 70 ? 'text-emerald-600 dark:text-emerald-400' : value >= 40 ? 'text-amber-600 dark:text-amber-400' : 'text-ink/60'
  const bar = value >= 70 ? 'bg-emerald-500' : value >= 40 ? 'bg-amber-500' : 'bg-ink/30'
  return (
    <div className="w-full sm:w-32 sm:text-center">
      <p className={`text-2xl font-semibold ${tone}`}>{value}% <span className="text-xs font-normal text-ink/60 sm:block">good fit</span></p>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-brand-100"><div className={`h-full ${bar}`} style={{ width: `${value}%` }} /></div>
    </div>
  )
}

export default function FindMatch({ requestExchange, cancelRequest, go }) {
  const [rows, setRows] = useState(null)
  const load = () => api('/matches').then(setRows).catch(() => setRows([]))
  useEffect(() => { load() }, [])

  return (
    <Reveal deps={[rows]}>
      <PageTitle title="Find a Partner" hint="Classmates who can teach what you want to learn, and want to learn what you can teach. Best fits come first." />
      {!rows && <Spinner />}
      {rows && rows.length === 0 && (
        <Empty icon={Users} title="No partners yet" action={<button className="btn" onClick={() => go('offer')}>Add my skills</button>}>
          Add at least one skill you can teach and one you want to learn, and we will show the best people for you here.
        </Empty>
      )}
      <div className="space-y-3">
        {rows?.map((p) => (
          <article key={p.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
            <button onClick={() => go('student', { id: p.id })} className="flex min-w-0 flex-1 items-center gap-4 text-left" aria-label={`View ${p.name}'s profile`}>
              <Avatar person={p} size="h-16 w-16" dot />
              <span className="min-w-0">
                <span className="block font-semibold hover:text-link">{p.name}</span>
                <span className="block text-sm text-ink/60">{[p.course, p.year].filter(Boolean).join(' • ')}</span>
                <span className="mt-1 block text-sm"><span className="text-ink/60">Can teach you:</span> {p.they_teach_me.join(', ') || <span className="text-ink/50">nothing on your list yet</span>}</span>
                <span className="block text-sm"><span className="text-ink/60">Wants to learn from you:</span> {p.i_teach_them.join(', ') || <span className="text-ink/50">nothing on your list yet</span>}</span>
              </span>
            </button>
            <Score value={p.compatibility} />
            <div className="flex gap-2 sm:flex-col">
              {p.request_sent
                ? <button className="btn-ghost flex-1" onClick={async () => { if (await cancelRequest(p.pending_request_id, p.name)) load() }}><Undo2 className="h-4 w-4" aria-hidden /> Cancel request</button>
                : <button className="btn flex-1" onClick={async () => { if (await requestExchange(p.id, p.they_teach_me[0])) load() }}><ArrowRightLeft className="h-4 w-4" aria-hidden /> Request swap</button>}
              <button className="btn-ghost flex-1" onClick={() => go('messages', { with: p.id })}><MessageSquare className="h-4 w-4" aria-hidden /> Message</button>
            </div>
          </article>
        ))}
      </div>
    </Reveal>
  )
}
