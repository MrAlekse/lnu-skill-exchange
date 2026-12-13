import { useState } from 'react'
import { Calendar, CheckCircle2, Clock, Crosshair, ExternalLink, MapPin, Navigation } from 'lucide-react'
import { api } from '../api.js'
import { Modal } from './ui.jsx'
import { mapsLink, osmEmbedUrl } from './SessionModal.jsx'

export function distanceMeters(lat1, lng1, lat2, lng2) {
  if ([lat1, lng1, lat2, lng2].some((v) => v == null)) return null
  const R = 6371000
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
}

export function formatDistance(m) {
  if (m == null) return null
  if (m <= 60) return `Arrived (${m} m from meetup)`
  if (m < 1000) return `${m} m away`
  return `${(m / 1000).toFixed(2)} km away`
}

export function formatSessionDateTime(dateStr, timeStr) {
  try {
    const dt = new Date(`${dateStr}T${timeStr}`)
    return dt.toLocaleString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return `${dateStr} ${timeStr}`
  }
}

function ParticipantStatus({ label, checkedIn, lat, lng, at, meetupLat, meetupLng }) {
  const dist = distanceMeters(lat, lng, meetupLat, meetupLng)
  const distText = formatDistance(dist)
  const timeText = at ? (() => {
    try { return new Date(at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) } catch { return '' }
  })() : ''

  return (
    <div className="card-inner flex flex-wrap items-center justify-between gap-2 p-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink">{label}</p>
        {checkedIn ? (
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>Checked in{timeText ? ` at ${timeText}` : ''}</span>
            {distText && <span className="text-ink/60">&middot; {distText}</span>}
          </p>
        ) : (
          <p className="mt-0.5 text-xs text-ink/50">Not checked in yet</p>
        )}
      </div>
      {checkedIn && lat != null && lng != null && (
        <a
          href={mapsLink(lat, lng)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-medium text-link hover:border-brand-500"
        >
          View Pin <ExternalLink className="h-3 w-3" aria-hidden />
        </a>
      )}
    </div>
  )
}

export default function LocationTrackerModal({ request, myId, partnerName, onClose, onUpdated, notify }) {
  const [busy, setBusy] = useState(false)
  const s = request.session
  if (!s) return null

  const amSender = request.sender_id === myId
  const myChecked = amSender ? s.checkin_sender : s.checkin_receiver
  const myLat = amSender ? s.sender_lat : s.receiver_lat
  const myLng = amSender ? s.sender_lng : s.receiver_lng
  const myAt = amSender ? s.sender_checkin_at : s.receiver_checkin_at
  const partnerChecked = amSender ? s.checkin_receiver : s.checkin_sender
  const partnerLat = amSender ? s.receiver_lat : s.sender_lat
  const partnerLng = amSender ? s.receiver_lng : s.sender_lng
  const partnerAt = amSender ? s.receiver_checkin_at : s.sender_checkin_at

  async function sendCheckIn(lat = null, lng = null) {
    setBusy(true)
    try {
      const updated = await api(`/requests/${request.id}/session/checkin`, {
        method: 'POST',
        body: { lat, lng },
      })
      notify(lat != null ? 'Live location shared and checked in!' : 'Checked in for meetup!')
      onUpdated(updated)
    } catch (err) {
      notify(err.message, false)
    } finally {
      setBusy(false)
    }
  }

  const checkInWithGps = () => {
    if (!navigator.geolocation) {
      return sendCheckIn(null, null)
    }
    setBusy(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => sendCheckIn(Number(pos.coords.latitude.toFixed(6)), Number(pos.coords.longitude.toFixed(6))),
      () => {
        setBusy(false)
        notify('GPS unavailable. Allow location access or use "Check in without GPS".', false)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  return (
    <Modal title="Meetup Location & Live Check-In" onClose={onClose} wide>
      <div className="space-y-4">
        <div className="card-inner space-y-1.5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-base font-bold text-ink">
              <MapPin className="h-4 w-4 text-link" aria-hidden /> {s.location_name}
            </h2>
            <a
              href={mapsLink(s.lat, s.lng, s.location_name)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-link hover:underline dark:bg-blue-500/15"
            >
              <Navigation className="h-3.5 w-3.5" aria-hidden /> Get Directions
            </a>
          </div>
          <p className="flex flex-wrap items-center gap-3 text-xs text-ink/70">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" aria-hidden /> {formatSessionDateTime(s.session_date, s.session_time)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden /> {s.duration_mins} mins
            </span>
          </p>
          {s.location_notes && (
            <p className="text-xs text-ink/65">Notes: {s.location_notes}</p>
          )}
        </div>

        {s.lat != null && s.lng != null && (
          <div className="overflow-hidden rounded-xl border border-line">
            <iframe
              title="Meetup spot map"
              src={osmEmbedUrl(Number(s.lat), Number(s.lng))}
              className="h-56 w-full border-0"
              loading="lazy"
            />
          </div>
        )}

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-ink/55">Live Meetup Check-In Tracker</p>
          <ParticipantStatus
            label="You"
            checkedIn={myChecked}
            lat={myLat}
            lng={myLng}
            at={myAt}
            meetupLat={s.lat}
            meetupLng={s.lng}
          />
          <ParticipantStatus
            label={partnerName}
            checkedIn={partnerChecked}
            lat={partnerLat}
            lng={partnerLng}
            at={partnerAt}
            meetupLat={s.lat}
            meetupLng={s.lng}
          />
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-line pt-3 sm:flex-row sm:justify-between">
          <button
            type="button"
            className="btn-ghost text-xs"
            onClick={() => sendCheckIn(null, null)}
            disabled={busy}
          >
            Check in without GPS
          </button>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <button type="button" className="btn-ghost" onClick={onClose}>Close</button>
            <button type="button" className="btn" onClick={checkInWithGps} disabled={busy}>
              <Crosshair className="h-4 w-4" aria-hidden />
              {busy ? 'Updating location...' : myChecked ? 'Update Live Location' : 'Share Live Location & Check In'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
