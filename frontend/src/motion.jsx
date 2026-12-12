import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Fades the page title in, then lifts every .card / [data-scroll] into view as it scrolls on screen.
 *  `extra(gsap, ScrollTrigger, root)` lets a page add its own animations. Skipped for reduced motion. */
export function useReveal(ref, deps = [], extra) {
  useLayoutEffect(() => {
    if (!ref.current || reducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.from('[data-enter]', { y: 16, opacity: 0, duration: 0.5, stagger: 0.06, ease: 'power2.out', clearProps: 'transform,opacity' })
      const items = gsap.utils.toArray('.card, [data-scroll]')
      gsap.set(items, { autoAlpha: 0, y: 32 })
      ScrollTrigger.batch(items, {
        start: 'top 92%', once: true,
        onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.09, ease: 'power3.out', overwrite: true, clearProps: 'transform' }),
      })
      extra?.(gsap, ScrollTrigger, ref.current)
    }, ref)
    return () => ctx.revert()
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
}

export function Reveal({ deps = [], extra, className = '', children }) {
  const ref = useRef(null)
  useReveal(ref, deps, extra)
  return <div ref={ref} className={className}>{children}</div>
}

export { gsap }
