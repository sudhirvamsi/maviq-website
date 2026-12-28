import { useEffect, useRef } from 'react'
import { still } from './motion.js'

/** A phone that turns to face you as you scroll. Without motion or 3D it is one still picture. */
export default function Turn({ children }) {
  const section = useRef(null)
  const canvas = useRef(null)
  useEffect(() => {
    if (still()) return
    const el = section.current
    let phone, gone = false, running = 0, now = 0, last = 0, slow = 0

    const target = () => {
      const box = el.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, -box.top / (box.height - innerHeight)))
      // The turn is over a little before the page moves on.
      return Math.min(1, p / 0.85)
    }
    const show = () => {
      phone.draw(now)
      el.style.setProperty('--turn', now.toFixed(4))
    }
    // The phone follows the scroll softly, so the steps of a mouse wheel do not show.
    const frame = (time) => {
      const dt = Math.min(0.05, last ? (time - last) / 1000 : 1 / 60)
      // Several frames in a row under 40 a second: draw fewer pixels.
      slow = last && time - last > 25 ? slow + 1 : 0
      if (slow > 8) {
        phone.lighten()
        slow = 0
      }
      last = time
      const to = target()
      now += (to - now) * (1 - Math.exp(-dt * 8))
      const there = Math.abs(to - now) < 0.0004
      if (there) now = to
      show()
      running = there ? 0 : requestAnimationFrame(frame)
      if (there) last = 0
    }
    const wake = () => {
      if (phone && !running && target() !== now) running = requestAnimationFrame(frame)
    }
    const resize = () => {
      if (!phone) return
      phone.resize()
      show()
      wake()
    }
    const near = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return
      near.disconnect()
      try {
        const { createPhone } = await import('./phone3d.js')
        const made = await createPhone(canvas.current, './screens/expenses.webp')
        if (gone) return made.dispose()
        phone = made
        now = target()
        show()
        el.classList.add('playing')
        wake()
      } catch {
        el.style.setProperty('--turn', 1)
        el.classList.add('failed')
      }
    }, { rootMargin: '150% 0px' })
    near.observe(el)
    addEventListener('scroll', wake, { passive: true })
    addEventListener('resize', resize)
    return () => {
      gone = true
      near.disconnect()
      cancelAnimationFrame(running)
      removeEventListener('scroll', wake)
      removeEventListener('resize', resize)
      phone?.dispose()
    }
  }, [])
  return (
    <div className="turn" ref={section}>
      <div className="pinned">
        {children}
        <div className="film">
          <img src="./shots/turn.webp" alt="Phone showing income and expenses for December" width="1000" height="1240" loading="lazy" />
          <canvas ref={canvas} aria-hidden="true" />
        </div>
      </div>
    </div>
  )
}
