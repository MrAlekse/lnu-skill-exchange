import { useEffect, useState } from 'react'
import {
  ArrowRightLeft, Calendar, Check, CheckCircle2, Clock, Inbox,
  MapPin, MessageSquare, Navigation, Send, Star, Undo2, X,
} from 'lucide-react'
import { api } from '../api.js'
import LocationTrackerModal, { formatSessionDateTime } from '../components/LocationTrackerModal.jsx'
import ReviewModal from '../components/ReviewModal.jsx'
import SessionModal, { mapsLink } from '../components/SessionModal.jsx'
import { Empty, PageTitle, Spinner, StarRow, STATUS } from '../components/ui.jsx'

function when(iso) {
  try { return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) } catch { return '' }
}

export default function Requests({ user, notify, refresh, ask, cancelRequest, go, params }) {
  const [data, setData] = useState(null)
  const [scheduleFor, setScheduleFor] = useState(null)
  const [trackFor, setTrackFor] = useState(null)
  const [reviewFor, setReviewFor] = useState(null)

  const tab = params.tab === 'sent' ? 'sent' : params.tab === 'sessions' ? 'sessions' : 'received'
  const load = () =>
    api('/requests')
      .then(setData)
      .catch((err) => {
        notify(err.message, false)
        setData((d) => d || { received: [], sent: [], sessions: [] })
      })

  useEffect(() => {
    load()
    api('/notifications/read', { method: 'POST' }).then(refresh).catch(() => {})
  }, [])

  const applyUpdatedRequest = (updated) => {
    setData((prev) => {
      if (!prev) return prev
      const patch = (list) => list.map((item) => (item.id === updated.id ? updated : item))
      return { ...prev, received: patch(prev.received), sent: patch(prev.sent) }
    })
    if (trackFor?.req.id === updated.id) {
      setTrackFor((prev) => (prev ? { ...prev, req: updated } : null))
    }
    load()
    refresh()
  }

  async function answer(r, action, partnerName) {
    if (action === 'reject') {
      const ok = await ask({
        title: `Decline ${r.sender_name}'s request?`,
        message: 'They will be told that you declined. You can still message them.',
        confirmLabel: 'Decline',
        danger: true,
      })
      if (!ok) return
    }
    if (action === 'complete') {
      const ok = await ask({
        title: 'Mark this skill exchange as completed?',
        message: `Once completed, both you and ${partnerName} can leave a star rating and comment on each other's profile.`,
        confirmLabel: 'Mark completed',
      })
      if (!ok) return
    }
    if (action === 'cancel') {
      const ok = await ask({
        title: `Cancel skill exchange with ${partnerName}?`,
        message: `This will cancel your active exchange${r.session ? ' and scheduled meetup' : ''}. Both you and ${partnerName} can still leave a star rating and comment afterward.`,
        confirmLabel: 'Cancel exchange',
        cancelLabel: 'Keep exchange',
        danger: true,
      })
      if (!ok) return
    }
    try {
      const updated = await api(`/requests/${r.id}/${action}`, { method: 'POST' })
      if (action === 'accept') {
        notify(`You accepted! Schedule a tutoring meetup or message ${r.sender_name}.`)
      } else if (action === 'complete') {
        notify('Skill exchange completed! Leave a rating and comment for your partner.')
        setReviewFor({ req: updated, partnerName })
      } else if (action === 'cancel') {
        notify('Skill exchange cancelled. You can still rate and comment on your experience.')
        setReviewFor({ req: updated, partnerName })
      } else {
        notify('Request declined.')
      }
      applyUpdatedRequest(updated)
    } catch (err) {
      notify(err.message, false)
    }
  }

  const allReqs = data ? [...data.received, ...data.sent] : []
  const reqById = Object.fromEntries(allReqs.map((r) => [r.id, r]))
  const items = tab === 'sessions' ? (data?.sessions || []) : (data?.[tab] || [])
  const pendingIn = data?.received.filter((r) => r.status === 'pending').length || 0
  const activeSessions = data?.sessions?.filter((s) => s.request_status === 'accepted').length || 0

  return (
    <div>
      <PageTitle
        title="Exchange Requests & Meetups"
        hint="Accept requests, schedule tutoring meetups with live location check-in, and rate partners once completed."
      />
      <div className="mb-4 inline-grid grid-cols-3 rounded-xl bg-brand-100/60 p-1 text-sm font-semibold" role="tablist">
        {[
          ['received', 'Received', Inbox, pendingIn],
          ['sent', 'Sent', Send, 0],
          ['sessions', 'Meetups', Calendar, activeSessions],
        ].map(([id, label, Icon, n]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => go('requests', id === 'received' ? {} : { tab: id })}
            className={`flex min-h-[40px] items-center justify-center gap-2 rounded-lg px-4 transition sm:px-5 ${
              tab === id ? 'bg-surface text-link shadow-sm' : 'text-ink/60'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden /> {label}
            {n > 0 && <span className="rounded-full bg-red-500 px-1.5 text-[11px] text-white">{n}</span>}
          </button>
        ))}
      </div>

      {!data && <Spinner />}

      {data && tab === 'sessions' && items.length === 0 && (
        <Empty
          icon={Calendar}
          title="No tutoring meetups scheduled yet"
          action={<button className="btn" onClick={() => go('requests')}>View Requests</button>}
        >
          Once a skill exchange request is accepted, click Schedule Meetup to pick a date, time, and meetup spot.
        </Empty>
      )}

      {data && tab === 'sessions' && items.length > 0 && (
        <ul className="space-y-3">
          {items.map((s) => {
            const parentReq = reqById[s.request_id]
            const st = STATUS[s.request_status] || STATUS.accepted
            const myChecked = s.is_sender ? s.checkin_sender : s.checkin_receiver
            const partnerChecked = s.is_sender ? s.checkin_receiver : s.checkin_sender
            return (
              <li key={s.id} className="card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => go('student', { id: s.partner_id })}
                        className="font-semibold hover:text-link hover:underline"
                      >
                        {s.partner_name}
                      </button>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>
                    <p className="flex flex-wrap items-center gap-3 text-sm text-ink/80">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Calendar className="h-4 w-4 text-link" aria-hidden />
                        {formatSessionDateTime(s.session_date, s.session_time)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-ink/60">
                        <Clock className="h-3.5 w-3.5" aria-hidden /> {s.duration_mins} mins
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
                      <MapPin className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden />
                      {s.location_name}
                    </p>
                    {s.location_notes && <p className="text-xs text-ink/60">Notes: {s.location_notes}</p>}
                    <div className="flex flex-wrap gap-2 pt-1 text-xs">
                      <span className={`rounded-full px-2.5 py-0.5 font-medium ${myChecked ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-surface-alt text-ink/55'}`}>
                        You: {myChecked ? 'Checked in' : 'Not checked in'}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 font-medium ${partnerChecked ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-surface-alt text-ink/55'}`}>
                        {s.partner_name.split(' ')[0]}: {partnerChecked ? 'Checked in' : 'Not checked in'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {parentReq && (
                    <button
                      type="button"
                      className="btn flex-1 sm:flex-none"
                      onClick={() => setTrackFor({ req: parentReq, partnerName: s.partner_name })}
                    >
                      <MapPin className="h-4 w-4" aria-hidden /> Track Location &amp; Check In
                    </button>
                  )}
                  <a
                    href={mapsLink(s.lat, s.lng, s.location_name)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-ghost flex-1 sm:flex-none"
                  >
                    <Navigation className="h-4 w-4" aria-hidden /> Directions
                  </a>
                  {parentReq && s.request_status === 'accepted' && (
                    <>
                      <button
                        type="button"
                        className="btn-ghost flex-1 sm:flex-none"
                        onClick={() => setScheduleFor({ req: parentReq, partnerName: s.partner_name })}
                      >
                        <Calendar className="h-4 w-4" aria-hidden /> Reschedule
                      </button>
                      <button
                        type="button"
                        className="btn-ghost flex-1 text-red-600 sm:flex-none dark:text-red-400"
                        onClick={() => answer(parentReq, 'cancel', s.partner_name)}
                      >
                        <Undo2 className="h-4 w-4" aria-hidden /> Cancel Exchange
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className="btn-ghost flex-1 sm:flex-none"
                    onClick={() => go('messages', { with: s.partner_id })}
                  >
                    <MessageSquare className="h-4 w-4" aria-hidden /> Message
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {data && tab !== 'sessions' && items.length === 0 && (
        <Empty
          icon={ArrowRightLeft}
          title={tab === 'sent' ? 'You have not sent any requests' : 'No requests yet'}
          action={<button className="btn" onClick={() => go('match')}>Find a partner</button>}
        >
          {tab === 'sent'
            ? 'Find a classmate whose skills you like and send them a request.'
            : 'When someone wants to swap skills with you, it shows up here.'}
        </Empty>
      )}

      {data && tab !== 'sessions' && items.length > 0 && (
        <ul className="space-y-3">
          {items.map((r) => {
            const incoming = tab === 'received'
            const other = incoming
              ? { id: r.sender_id, name: r.sender_name }
              : { id: r.receiver_id, name: r.receiver_name }
            const st = STATUS[r.status] || STATUS.cancelled
            const s = r.session
            return (
              <li key={r.id} className="card space-y-3 p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => go('student', { id: other.id })}
                      className="font-semibold hover:text-link hover:underline"
                    >
                      {other.name}
                    </button>
                    <p className="text-sm text-ink/75">
                      {incoming
                        ? <>wants to learn <b>{r.skill_wanted || 'a skill'}</b>{r.skill_offered && <> and can teach you <b>{r.skill_offered}</b></>}</>
                        : <>You asked to learn <b>{r.skill_wanted || 'a skill'}</b>{r.skill_offered && <>, offering <b>{r.skill_offered}</b></>}</>}
                    </p>
                    <p className="mt-0.5 text-xs text-ink/50">Sent {when(r.date_sent)}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${st.cls}`}>{st.label}</span>
                </div>

                {s && (r.status === 'accepted' || r.status === 'completed') && (
                  <div className="card-inner flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
                    <div className="space-y-0.5">
                      <p className="flex items-center gap-1.5 font-semibold text-ink">
                        <Calendar className="h-3.5 w-3.5 text-link" aria-hidden />
                        Meetup: {formatSessionDateTime(s.session_date, s.session_time)} ({s.duration_mins}m)
                      </p>
                      <p className="flex items-center gap-1.5 text-ink/75">
                        <MapPin className="h-3.5 w-3.5 text-emerald-500" aria-hidden />
                        {s.location_name}{s.location_notes ? ` — ${s.location_notes}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTrackFor({ req: r, partnerName: other.name })}
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-3 py-1.5 font-semibold text-link hover:underline dark:bg-blue-500/15"
                    >
                      <MapPin className="h-3.5 w-3.5" aria-hidden /> Location &amp; Check-In
                    </button>
                  </div>
                )}

                {(r.status === 'completed' || r.status === 'cancelled') && (r.my_review || r.partner_review) && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {r.my_review && (
                      <div className="card-inner p-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-ink">Your review</span>
                          <StarRow rating={r.my_review.rating} size="h-3.5 w-3.5" />
                        </div>
                        {r.my_review.comment && <p className="mt-1.5 text-ink/75">"{r.my_review.comment}"</p>}
                      </div>
                    )}
                    {r.partner_review && (
                      <div className="card-inner p-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-ink">{other.name.split(' ')[0]}'s review</span>
                          <StarRow rating={r.partner_review.rating} size="h-3.5 w-3.5" />
                        </div>
                        {r.partner_review.comment && <p className="mt-1.5 text-ink/75">"{r.partner_review.comment}"</p>}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {r.status === 'pending' && incoming && (
                    <>
                      <button type="button" className="btn flex-1 sm:flex-none" onClick={() => answer(r, 'accept', other.name)}>
                        <Check className="h-4 w-4" aria-hidden /> Accept
                      </button>
                      <button type="button" className="btn-ghost flex-1 sm:flex-none" onClick={() => answer(r, 'reject', other.name)}>
                        <X className="h-4 w-4" aria-hidden /> Decline
                      </button>
                    </>
                  )}
                  {r.status === 'pending' && !incoming && (
                    <button
                      type="button"
                      className="btn-ghost flex-1 sm:flex-none"
                      onClick={async () => { if (await cancelRequest(r.id, other.name)) load() }}
                    >
                      <Undo2 className="h-4 w-4" aria-hidden /> Cancel request
                    </button>
                  )}
                  {r.status === 'accepted' && (
                    <>
                      <button
                        type="button"
                        className="btn flex-1 sm:flex-none"
                        onClick={() => setScheduleFor({ req: r, partnerName: other.name })}
                      >
                        <Calendar className="h-4 w-4" aria-hidden /> {s ? 'Reschedule Meetup' : 'Schedule Meetup'}
                      </button>
                      <button
                        type="button"
                        className="btn-ghost flex-1 sm:flex-none"
                        onClick={() => answer(r, 'complete', other.name)}
                      >
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden /> Mark Completed
                      </button>
                      <button
                        type="button"
                        className="btn-ghost flex-1 text-red-600 sm:flex-none dark:text-red-400"
                        onClick={() => answer(r, 'cancel', other.name)}
                      >
                        <Undo2 className="h-4 w-4" aria-hidden /> Cancel Exchange
                      </button>
                    </>
                  )}
                  {(r.status === 'completed' || r.status === 'cancelled') && (
                    <button
                      type="button"
                      className="btn flex-1 sm:flex-none"
                      onClick={() => setReviewFor({ req: r, partnerName: other.name })}
                    >
                      <Star className="h-4 w-4" aria-hidden />
                      {r.my_review ? 'Edit Rating & Comment' : 'Rate & Comment'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-ghost flex-1 sm:flex-none"
                    onClick={() => go('messages', { with: other.id })}
                  >
                    <MessageSquare className="h-4 w-4" aria-hidden /> Message
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {scheduleFor && (
        <SessionModal
          request={scheduleFor.req}
          partnerName={scheduleFor.partnerName}
          onClose={() => setScheduleFor(null)}
          onSaved={applyUpdatedRequest}
          notify={notify}
        />
      )}

      {trackFor && (
        <LocationTrackerModal
          request={trackFor.req}
          myId={user.id}
          partnerName={trackFor.partnerName}
          onClose={() => setTrackFor(null)}
          onUpdated={applyUpdatedRequest}
          notify={notify}
        />
      )}

      {reviewFor && (
        <ReviewModal
          request={reviewFor.req}
          partnerName={reviewFor.partnerName}
          onClose={() => setReviewFor(null)}
          onSaved={applyUpdatedRequest}
          notify={notify}
        />
      )}
    </div>
  )
}
