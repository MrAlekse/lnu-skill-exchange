import { useEffect, useState } from 'react'
import { ArrowRightLeft, Check, Inbox, MessageSquare, Send, Undo2, X } from 'lucide-react'
import { api } from '../api.js'
import { Empty, PageTitle, Spinner, STATUS } from '../components/ui.jsx'

function when(iso) {
  try { return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) } catch { return '' }
}

export default function Requests({ notify, refresh, ask, cancelRequest, go, params }) {
  const [data, setData] = useState(null)
  const tab = params.tab === 'sent' ? 'sent' : 'received'
  const load = () => api('/requests').then(setData).catch((err) => { notify(err.message, false); setData((d) => d || { received: [], sent: [] }) })
  useEffect(() => { load(); api('/notifications/read', { method: 'POST' }).then(refresh).catch(() => {}) }, [])

  async function answer(r, action) {
    if (action === 'reject' && !(await ask({ title: `Decline ${r.sender_name}'s request?`, message: 'They will be told that you declined. You can still message them.', confirmLabel: 'Decline', danger: true }))) return
    try {
      await api(`/requests/${r.id}/${action}`, { method: 'POST' })
      notify(action === 'accept' ? `You accepted! Say hi to ${r.sender_name} in Messages to plan your first session.` : 'Request declined.')
      load(); refresh()
    } catch (err) { notify(err.message, false) }
  }

  const items = data?.[tab] || []
  const pendingIn = data?.received.filter((r) => r.status === 'pending').length || 0

  return (
    <div>
      <PageTitle title="Exchange Requests" hint="Requests other students sent you, and the ones you sent. Accept a request to start swapping skills." />
      <div className="mb-4 inline-grid grid-cols-2 rounded-xl bg-brand-100/60 p-1 text-sm font-semibold" role="tablist">
        {[['received', 'Received', Inbox, pendingIn], ['sent', 'Sent', Send, 0]].map(([id, label, Icon, n]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => go('requests', id === 'sent' ? { tab: 'sent' } : {})}
            className={`flex min-h-[40px] items-center justify-center gap-2 rounded-lg px-5 transition ${tab === id ? 'bg-surface text-link shadow-sm' : 'text-ink/60'}`}>
            <Icon className="h-4 w-4" aria-hidden /> {label}
            {n > 0 && <span className="rounded-full bg-red-500 px-1.5 text-[11px] text-white">{n}</span>}
          </button>
        ))}
      </div>
      {!data && <Spinner />}
      {data && items.length === 0 && (
        <Empty icon={ArrowRightLeft} title={tab === 'sent' ? 'You have not sent any requests' : 'No requests yet'}
          action={<button className="btn" onClick={() => go('match')}>Find a partner</button>}>
          {tab === 'sent' ? 'Find a classmate whose skills you like and send them a request.' : 'When someone wants to swap skills with you, it shows up here.'}
        </Empty>
      )}
      <ul className="space-y-3">
        {items.map((r) => {
          const incoming = tab === 'received'
          const other = incoming ? { id: r.sender_id, name: r.sender_name } : { id: r.receiver_id, name: r.receiver_name }
          const st = STATUS[r.status] || STATUS.cancelled
          return (
            <li key={r.id} className="card p-4">
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <button onClick={() => go('student', { id: other.id })} className="font-semibold hover:text-link hover:underline">{other.name}</button>
                  <p className="text-sm text-ink/75">
                    {incoming
                      ? <>wants to learn <b>{r.skill_wanted || 'a skill'}</b>{r.skill_offered && <> and can teach you <b>{r.skill_offered}</b></>}</>
                      : <>You asked to learn <b>{r.skill_wanted || 'a skill'}</b>{r.skill_offered && <>, offering <b>{r.skill_offered}</b></>}</>}
                  </p>
                  <p className="mt-0.5 text-xs text-ink/50">Sent {when(r.date_sent)}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${st.cls}`}>{st.label}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {r.status === 'pending' && incoming && (<>
                  <button className="btn flex-1 sm:flex-none" onClick={() => answer(r, 'accept')}><Check className="h-4 w-4" aria-hidden /> Accept</button>
                  <button className="btn-ghost flex-1 sm:flex-none" onClick={() => answer(r, 'reject')}><X className="h-4 w-4" aria-hidden /> Decline</button>
                </>)}
                {r.status === 'pending' && !incoming && (
                  <button className="btn-ghost flex-1 sm:flex-none" onClick={async () => { if (await cancelRequest(r.id, other.name)) load() }}><Undo2 className="h-4 w-4" aria-hidden /> Cancel request</button>
                )}
                <button className="btn-ghost flex-1 sm:flex-none" onClick={() => go('messages', { with: other.id })}><MessageSquare className="h-4 w-4" aria-hidden /> Message</button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
