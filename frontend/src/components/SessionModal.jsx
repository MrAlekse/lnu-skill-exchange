import { useState } from 'react'
import { Calendar, Clock, Crosshair, MapPin, Navigation } from 'lucide-react'
import { api } from '../api.js'
import { Modal } from './ui.jsx'

export const CAMPUS_SPOTS = [
  { name: 'LNU Main Library', lat: 11.2446, lng: 125.0020 },
  { name: 'LNU Student Center / Quad', lat: 11.2443, lng: 125.0024 },
  { name: 'LNU IT / Computer Lab', lat: 11.2440, lng: 125.0018 },
  { name: 'LNU Covered Court', lat: 11.2439, lng: 125.0027 },
  { name: 'LNU Canteen / Study Area', lat: 11.2448, lng: 125.0025 },
]

export function osmEmbedUrl(lat, lng) {
  const d = 0.0028
  const bbox = `${(lng - d).toFixed(5)},${(lat - d).toFixed(5)},${(lng + d).toFixed(5)},${(lat + d).toFixed(5)}`
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(5)},${lng.toFixed(5)}`
}

export function mapsLink(lat, lng, label = '') {
  if (lat != null && lng != null) {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(label || 'Leyte Normal University Tacloban')}`
}

export default function SessionModal({ request, partnerName, onClose, onSaved, notify }) {
  const existing = request.session
  const today = new Date().toISOString().slice(0, 10)
  const [form, setForm] = useState({
    session_date: existing?.session_date || today,
    session_time: existing?.session_time || '14:00',
    duration_mins: existing?.duration_mins || 60,
    location_name: existing?.location_name || CAMPUS_SPOTS[0].name,
    location_notes: existing?.location_notes || '',
    lat: existing?.lat ?? CAMPUS_SPOTS[0].lat,
    lng: existing?.lng ?? CAMPUS_SPOTS[0].lng,
  })
  const [locBusy, setLocBusy] = useState(false)
  const [busy, setBusy] = useState(false)

  const pickSpot = (spot) => {
    setForm((f) => ({ ...f, location_name: spot.name, lat: spot.lat, lng: spot.lng }))
  }

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      return notify('Location tracking is not supported in this browser.', false)
    }
    setLocBusy(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({
          ...f,
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        }))
        notify('Pinned your current GPS coordinates!')
        setLocBusy(false)
      },
      () => {
        notify('Could not access GPS. Allow location permission or pick a campus spot.', false)
        setLocBusy(false)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  async function submit(e) {
    e.preventDefault()
    if (!form.location_name.trim()) return notify('Please enter a meetup location.', false)
    setBusy(true)
    try {
      const updated = await api(`/requests/${request.id}/session`, { method: 'POST', body: form })
      notify(existing ? 'Meetup session updated!' : `Meetup session scheduled with ${partnerName}!`)
      onSaved(updated)
      onClose()
    } catch (err) {
      notify(err.message, false)
    } finally {
      setBusy(false)
    }
  }

  const hasCoords = form.lat != null && form.lng != null && form.lat !== '' && form.lng !== ''

  return (
    <Modal title={existing ? 'Reschedule Tutoring Meetup' : 'Schedule Tutoring Meetup'} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-ink/70">
          Set a date, time, and meetup spot with <b className="text-ink">{partnerName}</b> for your skill swap.
        </p>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="s-date" className="label flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-link" aria-hidden /> Date
            </label>
            <input
              id="s-date"
              type="date"
              className="input"
              value={form.session_date}
              onChange={(e) => setForm({ ...form, session_date: e.target.value })}
              required
            />
          </div>
          <div>
            <label htmlFor="s-time" className="label flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-link" aria-hidden /> Time
            </label>
            <input
              id="s-time"
              type="time"
              className="input"
              value={form.session_time}
              onChange={(e) => setForm({ ...form, session_time: e.target.value })}
              required
            />
          </div>
          <div>
            <label htmlFor="s-dur" className="label">Duration</label>
            <select
              id="s-dur"
              className="input"
              value={form.duration_mins}
              onChange={(e) => setForm({ ...form, duration_mins: Number(e.target.value) })}
            >
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
              <option value={60}>1 hour</option>
              <option value={90}>1.5 hours</option>
              <option value={120}>2 hours</option>
            </select>
          </div>
        </div>

        <div>
          <p className="label">Quick LNU campus meetup spots</p>
          <div className="flex flex-wrap gap-1.5">
            {CAMPUS_SPOTS.map((spot) => {
              const active = form.location_name === spot.name
              return (
                <button
                  key={spot.name}
                  type="button"
                  onClick={() => pickSpot(spot)}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'border-brand bg-brand text-white'
                      : 'border-line bg-surface-alt text-ink/80 hover:border-brand-500'
                  }`}
                >
                  <MapPin className="h-3 w-3" aria-hidden /> {spot.name}
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <label htmlFor="s-loc" className="label">Meetup location name</label>
            <input
              id="s-loc"
              className="input"
              maxLength={150}
              placeholder="e.g. LNU Main Library, 2nd Floor"
              value={form.location_name}
              onChange={(e) => setForm({ ...form, location_name: e.target.value })}
              required
            />
          </div>
          <button
            type="button"
            onClick={useMyLocation}
            disabled={locBusy}
            className="btn-ghost"
          >
            <Crosshair className="h-4 w-4" aria-hidden />
            {locBusy ? 'Locating...' : 'Pin my GPS'}
          </button>
        </div>

        <div>
          <label htmlFor="s-notes" className="label">Meetup notes <span className="font-normal text-ink/45">(optional)</span></label>
          <input
            id="s-notes"
            className="input"
            maxLength={300}
            placeholder="e.g. Bring laptop, table near the entrance"
            value={form.location_notes}
            onChange={(e) => setForm({ ...form, location_notes: e.target.value })}
          />
        </div>

        {hasCoords && (
          <div className="overflow-hidden rounded-xl border border-line">
            <iframe
              title="Meetup location map preview"
              src={osmEmbedUrl(Number(form.lat), Number(form.lng))}
              className="h-48 w-full border-0"
              loading="lazy"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-alt px-3 py-2 text-xs text-ink/65">
              <span>Pinned GPS: {Number(form.lat).toFixed(5)}, {Number(form.lng).toFixed(5)}</span>
              <a
                href={mapsLink(Number(form.lat), Number(form.lng), form.location_name)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-link hover:underline"
              >
                <Navigation className="h-3.5 w-3.5" aria-hidden /> Open in Google Maps
              </a>
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn" disabled={busy}>
            <Calendar className="h-4 w-4" aria-hidden />
            {busy ? 'Saving...' : existing ? 'Update Meetup' : 'Confirm Meetup Schedule'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
