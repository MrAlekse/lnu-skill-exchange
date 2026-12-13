import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, Move, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import { Modal } from './ui.jsx'

const VIEW_SIZE = 280
const OUTPUT_SIZE = 512

export default function AvatarCropModal({ file, onCancel, onConfirm, uploading = false }) {
  const [srcUrl, setSrcUrl] = useState('')
  const [imgSize, setImgSize] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [step, setStep] = useState('crop') // 'crop' | 'confirm'
  const [croppedUrl, setCroppedUrl] = useState('')
  const [croppedFile, setCroppedFile] = useState(null)

  const imgRef = useRef(null)
  const dragRef = useRef(null)

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setSrcUrl(url)
    setImgSize(null)
    setZoom(1)
    setOffset({ x: 0, y: 0 })
    setStep('crop')
    setCroppedFile(null)
    setCroppedUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return ''
    })
    return () => URL.revokeObjectURL(url)
  }, [file])

  useEffect(() => {
    return () => {
      if (croppedUrl) URL.revokeObjectURL(croppedUrl)
    }
  }, [croppedUrl])

  const clampOffset = useCallback((x, y, z, size = imgSize) => {
    if (!size) return { x: 0, y: 0 }
    const base = Math.max(VIEW_SIZE / size.w, VIEW_SIZE / size.h)
    const dispW = size.w * base * z
    const dispH = size.h * base * z
    const maxX = Math.max(0, (dispW - VIEW_SIZE) / 2)
    const maxY = Math.max(0, (dispH - VIEW_SIZE) / 2)
    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y)),
    }
  }, [imgSize])

  const handleZoom = (nextZoom) => {
    const z = Math.min(3, Math.max(1, Number(nextZoom)))
    setZoom(z)
    setOffset((prev) => clampOffset(prev.x, prev.y, z))
  }

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: offset.x, origY: offset.y }
  }

  const onPointerMove = (e) => {
    if (!dragRef.current) return
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    setOffset(clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy, zoom))
  }

  const onPointerUp = () => {
    dragRef.current = null
  }

  const makeCropPreview = () => {
    const img = imgRef.current
    if (!img || !imgSize) return
    const canvas = document.createElement('canvas')
    canvas.width = OUTPUT_SIZE
    canvas.height = OUTPUT_SIZE
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE)

    const base = Math.max(VIEW_SIZE / imgSize.w, VIEW_SIZE / imgSize.h)
    const scale = base * zoom
    const ratio = OUTPUT_SIZE / VIEW_SIZE

    const drawW = imgSize.w * scale * ratio
    const drawH = imgSize.h * scale * ratio
    const drawX = (OUTPUT_SIZE - drawW) / 2 + offset.x * ratio
    const drawY = (OUTPUT_SIZE - drawH) / 2 + offset.y * ratio

    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, drawX, drawY, drawW, drawH)

    canvas.toBlob(
      (blob) => {
        if (!blob) return
        const outFile = new File([blob], 'avatar.jpg', { type: 'image/jpeg' })
        const url = URL.createObjectURL(blob)
        setCroppedUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev)
          return url
        })
        setCroppedFile(outFile)
        setStep('confirm')
      },
      'image/jpeg',
      0.92,
    )
  }

  const baseScale = imgSize ? Math.max(VIEW_SIZE / imgSize.w, VIEW_SIZE / imgSize.h) : 1
  const dispW = imgSize ? imgSize.w * baseScale * zoom : VIEW_SIZE
  const dispH = imgSize ? imgSize.h * baseScale * zoom : VIEW_SIZE

  return (
    <Modal
      title={step === 'crop' ? 'Crop your profile photo' : 'Does this photo look okay?'}
      onClose={uploading ? () => {} : onCancel}
    >
      {step === 'crop' ? (
        <div className="space-y-4">
          <p className="flex items-center gap-1.5 text-xs text-ink/60">
            <Move className="h-3.5 w-3.5 shrink-0" aria-hidden />
            Drag to reposition and use the slider to zoom in or out.
          </p>

          <div className="flex justify-center">
            <div
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              style={{ width: VIEW_SIZE, height: VIEW_SIZE }}
              className="relative cursor-grab touch-none select-none overflow-hidden rounded-2xl border border-line bg-zinc-900 active:cursor-grabbing"
            >
              {srcUrl && (
                <img
                  ref={imgRef}
                  src={srcUrl}
                  alt="Crop preview"
                  draggable={false}
                  onLoad={(e) => {
                    const w = e.currentTarget.naturalWidth
                    const h = e.currentTarget.naturalHeight
                    setImgSize({ w, h })
                    setOffset({ x: 0, y: 0 })
                  }}
                  style={{
                    width: dispW,
                    height: dispH,
                    left: '50%',
                    top: '50%',
                    transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                  }}
                  className="pointer-events-none absolute max-w-none"
                />
              )}
              {/* Circular avatar framing guide */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/90"
                style={{ boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.55)' }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleZoom(zoom - 0.15)}
              className="rounded-lg p-1.5 text-ink/65 transition hover:bg-surface-alt hover:text-ink"
              aria-label="Zoom out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <input
              type="range"
              min="1"
              max="3"
              step="0.02"
              value={zoom}
              onChange={(e) => handleZoom(e.target.value)}
              aria-label="Zoom level"
              className="h-2 flex-1 cursor-pointer accent-blue-600"
            />
            <button
              type="button"
              onClick={() => handleZoom(zoom + 0.15)}
              className="rounded-lg p-1.5 text-ink/65 transition hover:bg-surface-alt hover:text-ink"
              aria-label="Zoom in"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => { setZoom(1); setOffset({ x: 0, y: 0 }) }}
              className="rounded-lg p-1.5 text-ink/65 transition hover:bg-surface-alt hover:text-ink"
              title="Reset crop"
              aria-label="Reset crop"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button type="button" className="btn-ghost" onClick={onCancel}>
              Cancel
            </button>
            <button type="button" className="btn" onClick={makeCropPreview} disabled={!imgSize}>
              Preview photo
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5 text-center">
          <p className="text-sm text-ink/70">
            This is how your profile photo will appear to other students on SkillSync. Is this okay?
          </p>

          <div className="flex flex-col items-center gap-3">
            <img
              src={croppedUrl}
              alt="Cropped profile preview"
              className="h-36 w-36 rounded-full object-cover shadow-lg ring-4 ring-brand/20"
            />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setStep('crop')}
              disabled={uploading}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden /> Adjust crop
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => croppedFile && onConfirm(croppedFile, croppedUrl)}
              disabled={uploading || !croppedFile}
            >
              <Check className="h-4 w-4" aria-hidden />
              {uploading ? 'Saving...' : 'Yes, save photo'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}
