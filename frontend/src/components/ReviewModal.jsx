import { useState } from 'react'
import { MessageSquarePlus, Star } from 'lucide-react'
import { api } from '../api.js'
import { Modal } from './ui.jsx'

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent']

export default function ReviewModal({ request, partnerName, onClose, onSaved, notify }) {
  const existing = request.my_review
  const [rating, setRating] = useState(existing?.rating || 5)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState(existing?.comment || '')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    if (!rating) return notify('Please select a star rating.', false)
    setBusy(true)
    try {
      const updated = await api(`/requests/${request.id}/review`, {
        method: 'POST',
        body: { rating, comment },
      })
      notify(existing ? 'Your review was updated!' : `Thanks for rating ${partnerName}!`)
      onSaved(updated)
      onClose()
    } catch (err) {
      notify(err.message, false)
    } finally {
      setBusy(false)
    }
  }

  const shown = hover || rating

  return (
    <Modal title={existing ? `Edit your review for ${partnerName}` : `Rate ${partnerName}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-ink/70">
          {request.status === 'cancelled'
            ? <>Your skill exchange with <b className="text-ink">{partnerName}</b> was cancelled. You can still leave a rating and comment about your experience.</>
            : <>How was your skill exchange with <b className="text-ink">{partnerName}</b>?</>}
        </p>

        <div className="flex flex-col items-center gap-2 rounded-xl border border-line bg-surface-alt py-4">
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Star rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} star${n > 1 ? 's' : ''} - ${LABELS[n]}`}
                onClick={() => setRating(n)}
                onMouseEnter={() => setHover(n)}
                onMouseLeave={() => setHover(0)}
                className="rounded-lg p-1 transition hover:scale-110"
              >
                <Star
                  className={`h-8 w-8 transition ${
                    n <= shown
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-ink/25 dark:text-zinc-600'
                  }`}
                />
              </button>
            ))}
          </div>
          <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
            {shown}/5 &middot; {LABELS[shown]}
          </p>
        </div>

        <div>
          <label htmlFor="rv-comment" className="label flex items-center gap-1.5">
            <MessageSquarePlus className="h-3.5 w-3.5 text-link" aria-hidden /> Comment
          </label>
          <textarea
            id="rv-comment"
            className="input min-h-24"
            maxLength={500}
            placeholder={`Share what you learned or how helpful ${partnerName.split(' ')[0]} was...`}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <p className="help text-right">{comment.length}/500</p>
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn" disabled={busy}>
            {busy ? 'Submitting...' : existing ? 'Update review' : 'Submit review'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
