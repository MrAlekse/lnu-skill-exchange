import { useEffect, useRef } from 'react'
import { reducedMotion } from '../motion.jsx'
import { useTheme } from '../theme.js'

/* Interactive LNU main building architectural background:
   - Uses the uploaded LNU building line-art sketch (/img/lnu-building-bg.png)
   - Adapts cleanly between crisp white Light Mode and obsidian inverted Dark Mode
   - Pointer-tracked smooth 3D parallax + glowing blueprint spotlight reveal
   - Interactive HTML5 canvas with gentle nodes, cursor links, and click ripple waves */
export default function NetworkBackground() {
  const { isDark } = useTheme()
  const isDarkRef = useRef(isDark)
  isDarkRef.current = isDark

  const canvasRef = useRef(null)
  const baseLayerRef = useRef(null)
  const glowLayerRef = useRef(null)

  useEffect(() => {
    const cv = canvasRef.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    const still = reducedMotion()
    const mouse = { x: -999, y: -999, nx: 0, ny: 0 }
    const smooth = { x: -999, y: -999, nx: 0, ny: 0 }
    let w = 0, h = 0, nodes = [], pulses = [], raf = 0

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = cv.clientWidth
      h = cv.clientHeight
      cv.width = w * dpr
      cv.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.round(Math.min(68, Math.max(24, (w * h) / 22000)))
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.42,
        vy: (Math.random() - 0.5) * 0.42,
        r: 1.5 + Math.random() * 1.9,
        accent: Math.random() < 0.22,
      }))
    }

    const draw = () => {
      const dark = isDarkRef.current
      ctx.clearRect(0, 0, w, h)

      /* Smooth damped pointer interpolation for parallax & spotlight */
      if (!still) {
        smooth.nx += (mouse.nx - smooth.nx) * 0.06
        smooth.ny += (mouse.ny - smooth.ny) * 0.06
        if (mouse.x > -500) {
          if (smooth.x < -500) { smooth.x = mouse.x; smooth.y = mouse.y }
          smooth.x += (mouse.x - smooth.x) * 0.14
          smooth.y += (mouse.y - smooth.y) * 0.14
        } else {
          smooth.x = -999; smooth.y = -999
        }

        const tx = (-smooth.nx * 18).toFixed(2)
        const ty = (-smooth.ny * 12).toFixed(2)
        const transform = `translate3d(${tx}px, ${ty}px, 0) scale(1.05)`
        if (baseLayerRef.current) baseLayerRef.current.style.transform = transform
        if (glowLayerRef.current) {
          glowLayerRef.current.style.transform = transform
          if (smooth.x > -500) {
            const mask = `radial-gradient(280px circle at ${smooth.x}px ${smooth.y}px, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.35) 55%, transparent 100%)`
            glowLayerRef.current.style.webkitMaskImage = mask
            glowLayerRef.current.style.maskImage = mask
            glowLayerRef.current.style.opacity = dark ? '0.62' : '0.48'
          } else {
            glowLayerRef.current.style.opacity = '0'
          }
        }
      }

      /* Update click ripples */
      for (const p of pulses) { p.r += 5.2; p.a -= 0.014 }
      pulses = pulses.filter((p) => p.a > 0)

      /* Update node physics */
      for (const a of nodes) {
        if (!still) {
          a.x += a.vx
          a.y += a.vy
          if (a.x < 0 || a.x > w) a.vx *= -1
          if (a.y < 0 || a.y > h) a.vy *= -1
          const dx = a.x - mouse.x, dy = a.y - mouse.y, d = Math.hypot(dx, dy)
          if (d < 145 && d > 0) {
            a.x += (dx / d) * -0.45
            a.y += (dy / d) * -0.45
          }
          for (const p of pulses) {
            const pd = Math.hypot(a.x - p.x, a.y - p.y)
            if (Math.abs(pd - p.r) < 20 && pd > 0) {
              a.x += ((a.x - p.x) / pd) * 2.8
              a.y += ((a.y - p.y) / pd) * 2.8
            }
          }
        }
      }

      /* Draw constellation edges & nodes tailored for Light vs Dark mode */
      const lineBase = dark ? '96, 165, 250' : '37, 99, 235'
      const cursorLine = dark ? '224, 172, 58' : '29, 78, 216'
      const dotMain = dark ? 'rgba(147, 197, 253, 0.55)' : 'rgba(37, 99, 235, 0.32)'
      const dotAccent = dark ? 'rgba(224, 172, 58, 0.85)' : 'rgba(29, 78, 216, 0.62)'

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j]
          const d = Math.hypot(a.x - b.x, a.y - b.y)
          if (d < 135) {
            const alpha = (dark ? 0.2 : 0.14) * (1 - d / 135)
            ctx.strokeStyle = `rgba(${lineBase}, ${alpha})`
            ctx.lineWidth = 1
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.stroke()
          }
        }
        const dm = Math.hypot(a.x - mouse.x, a.y - mouse.y)
        if (dm < 175) {
          ctx.strokeStyle = `rgba(${cursorLine}, ${(dark ? 0.52 : 0.36) * (1 - dm / 175)})`
          ctx.lineWidth = 1.2
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(mouse.x, mouse.y)
          ctx.stroke()
        }
        ctx.fillStyle = a.accent ? dotAccent : dotMain
        ctx.beginPath()
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2)
        ctx.fill()
      }

      /* Draw expanding click ripples */
      for (const p of pulses) {
        ctx.strokeStyle = `rgba(${cursorLine}, ${p.a})`
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.stroke()
      }

      if (!still) raf = requestAnimationFrame(draw)
    }

    const onMove = (e) => {
      const r = cv.getBoundingClientRect()
      mouse.x = e.clientX - r.left
      mouse.y = e.clientY - r.top
      mouse.nx = (mouse.x / Math.max(w, 1)) * 2 - 1
      mouse.ny = (mouse.y / Math.max(h, 1)) * 2 - 1
    }
    const onLeave = () => {
      mouse.x = -999
      mouse.y = -999
      mouse.nx = 0
      mouse.ny = 0
    }
    const onDown = (e) => {
      if (still) return
      const r = cv.getBoundingClientRect()
      pulses.push({ x: e.clientX - r.left, y: e.clientY - r.top, r: 10, a: 0.65 })
    }

    resize()
    draw()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden bg-[#ffffff] transition-colors duration-300 dark:bg-[#111111]" aria-hidden>
      {/* Base LNU architectural line-art sketch (image 5) */}
      <div
        ref={baseLayerRef}
        className="absolute -inset-6 bg-cover bg-center bg-no-repeat transition-opacity duration-300 will-change-transform"
        style={{
          backgroundImage: 'url(/img/lnu-building-bg.png)',
          opacity: isDark ? 0.22 : 0.72,
          filter: isDark ? 'invert(1) contrast(1.15)' : 'contrast(1.05)',
        }}
      />

      {/* Interactive pointer-following illuminated architectural blueprint spotlight */}
      <div
        ref={glowLayerRef}
        className="absolute -inset-6 bg-cover bg-center bg-no-repeat opacity-0 transition-opacity duration-200 will-change-transform"
        style={{
          backgroundImage: 'url(/img/lnu-building-bg.png)',
          filter: isDark
            ? 'invert(1) sepia(1) saturate(4.5) hue-rotate(185deg) brightness(1.15)'
            : 'sepia(1) saturate(5) hue-rotate(195deg) brightness(0.85)',
        }}
      />

      {/* Soft edge vignette so the centered login card always has clean contrast */}
      <div
        className="absolute inset-0"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse at center, transparent 35%, rgba(12,12,12,0.72) 100%)'
            : 'radial-gradient(ellipse at center, rgba(255,255,255,0.12) 30%, rgba(248,250,252,0.68) 100%)',
        }}
      />

      {/* Interactive constellation + click ripple canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  )
}
