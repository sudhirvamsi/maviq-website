import { useEffect, useRef } from 'react'
import { still } from './motion.js'

const FRAMES = 48
const src = (i) => `./shots/turn/${String(i).padStart(2, '0')}.webp`

/** A phone that turns to face you as you scroll. Without motion it is one still picture. */
export default function Turn({ children }) {
  const section = useRef(null)
  const canvas = useRef(null)
  useEffect(() => {
    if (still()) return
    const el = section.current
    const ctx = canvas.current.getContext('2d')
    const frames = []
    let waiting = 0, shown = -1

    const draw = () => {
      waiting = 0
      const box = el.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, -box.top / (box.height - innerHeight)))
      // The turn is over a little before the page moves on.
      const turn = Math.min(1, p / 0.85)
      el.style.setProperty('--turn', turn.toFixed(4))
      let i = Math.round(turn * (FRAMES - 1))
      // Until everything has arrived, the nearest earlier picture will do.
      while (i > 0 && !frames[i]?.ready) i--
      if (i === shown || !frames[i]?.ready) return
      shown = i
      ctx.drawImage(frames[i], 0, 0, 1000, 1240)
      el.classList.add('playing')
    }
    const ask = () => { waiting ||= requestAnimationFrame(draw) }
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      near.disconnect()
      for (let i = 0; i < FRAMES; i++) {
        const img = new Image()
        img.src = src(i)
        frames[i] = img
        img.decode().then(() => { img.ready = true; shown = -1; ask() }, () => {})
      }
    }, { rootMargin: '150% 0px' })
    near.observe(el)
    addEventListener('scroll', ask, { passive: true })
    addEventListener('resize', ask)
    ask()
    return () => {
      near.disconnect()
      cancelAnimationFrame(waiting)
      removeEventListener('scroll', ask)
      removeEventListener('resize', ask)
    }
  }, [])
  return (
    <div className="turn" ref={section}>
      <div className="pinned">
        {children}
        <div className="film">
          <img src={src(FRAMES - 1)} alt="Phone showing income and expenses for December" width="1000" height="1240" loading="lazy" />
          <canvas ref={canvas} width="1000" height="1240" aria-hidden="true" />
        </div>
      </div>
    </div>
  )
}
