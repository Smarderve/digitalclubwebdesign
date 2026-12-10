import { useLayoutEffect, useRef } from 'react'

/**
 * One motion controller for every decorative SVG on the site.
 *
 * It does two jobs for the element it is attached to:
 *
 * 1. Scroll progress. It writes `--p` (0 to 1) on the element as the element
 *    travels through the viewport. Paths that carry `data-draw` use that value
 *    with `pathLength="1"`, so they draw in both scroll directions.
 * 2. Viewport control. It sets `data-paused` while the element is outside the
 *    viewport, which freezes the infinite dash and rotation animations, so an
 *    off-screen ornament costs nothing.
 *
 * The work is a passive scroll listener plus one rAF per frame at most, and it
 * stops completely while the element is off screen. With reduced motion the
 * paths are left complete and the CSS never starts the loops.
 */
export function useSvgMotion<T extends HTMLElement | SVGElement>() {
  const ref = useRef<T>(null)

  useLayoutEffect(() => {
    const element = ref.current as (HTMLElement | SVGElement) | null
    if (!element) return

    const root = document.documentElement
    const prefersReduced = () =>
      root.getAttribute('data-motion') === 'reduced' ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)

    if (prefersReduced() || typeof IntersectionObserver === 'undefined') {
      element.style.setProperty('--p', '1')
      return
    }

    let visible = false
    let frame = 0

    const measure = () => {
      frame = 0
      if (!visible || prefersReduced()) {
        element.style.setProperty('--p', '1')
        return
      }
      const rect = element.getBoundingClientRect()
      const viewport = window.innerHeight || 1
      /* The line is complete when the element reaches the upper third of the
         screen and empty when it is still below the fold. */
      const travel = viewport * 0.9 + rect.height * 0.45
      const progress = 1 - (rect.top - viewport * 0.12) / travel
      element.style.setProperty('--p', String(Math.min(1, Math.max(0, progress))))
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting)
        element.toggleAttribute('data-paused', !visible)
        if (visible) schedule()
      },
      { rootMargin: '160px 0px' },
    )
    observer.observe(element)

    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)

    measure()

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return ref
}
