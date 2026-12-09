import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * One scroll-reveal system for the whole application.
 *
 * Elements opt in with `data-reveal`. The hook hands them to a single
 * IntersectionObserver, marks each one `data-revealed="true"` the first time it
 * enters the viewport, and then stops watching it, so nothing replays while the
 * visitor scrolls up and down.
 *
 * `data-reveal-group` puts its direct children in a short stagger; each child
 * gets a delay once, in milliseconds, and keeps it.
 *
 * Content is never hidden by the stylesheet unless this hook has run and set
 * `data-reveal-motion="on"` on the root element. If JavaScript fails, the page
 * stays fully visible. The same is true when the visitor asks for reduced
 * motion: the hook does not switch hiding on at all.
 *
 * A MutationObserver picks up content that arrives after the first paint, such
 * as a list that answers a fetch, and watches only what has not been seen yet.
 */
export function useScrollReveal() {
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    const root = document.documentElement
    const supported = typeof IntersectionObserver !== 'undefined'
    const reduced =
      typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (!supported || reduced) {
      root.removeAttribute('data-reveal-motion')
      return
    }

    root.setAttribute('data-reveal-motion', 'on')

    const seen = new WeakSet<Element>()
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.setAttribute('data-revealed', 'true')
          observer.unobserve(entry.target)
        })
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.08 },
    )

    const watch = (node: Element) => {
      if (seen.has(node)) return
      seen.add(node)
      observer.observe(node)
    }

    /* A group hands its children one delay each, in reading order. */
    const staggerGroup = (group: Element) => {
      Array.from(group.children).forEach((child, index) => {
        const item = child as HTMLElement
        if (!item.hasAttribute('data-reveal')) item.setAttribute('data-reveal', '')
        if (!item.style.transitionDelay) {
          item.style.transitionDelay = `${Math.min(index, 8) * 70}ms`
        }
      })
    }

    const collect = () => {
      document.querySelectorAll('[data-reveal-group]').forEach(staggerGroup)
      document.querySelectorAll('[data-reveal]').forEach(watch)
    }

    collect()

    /* New content (a fetched list, a dialog panel) is picked up shortly after it
       arrives. Bursts of changes collapse into one pass, and nodes that are
       already watched cost nothing. */
    let timer = 0
    const mutations = new MutationObserver(() => {
      if (timer) return
      timer = window.setTimeout(() => {
        timer = 0
        collect()
      }, 120)
    })
    mutations.observe(document.body, { childList: true, subtree: true })

    return () => {
      mutations.disconnect()
      observer.disconnect()
      if (timer) window.clearTimeout(timer)
    }
  }, [pathname])
}
