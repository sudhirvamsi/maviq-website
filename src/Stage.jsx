import { useEffect, useRef } from 'react'
import Lenis from 'lenis'
import { still } from './motion.js'

/** The 3D layer over the page. Where it cannot run, the page shows still pictures in the same places. */
export default function Stage() {
  const canvas = useRef(null)
  useEffect(() => {
    const root = document.documentElement
    let gone = false, stop
    const glide = still() ? null : new Lenis({ autoRaf: true, anchors: true, lerp: 0.09 })
    const loaded = (part) => root.style.setProperty('--loaded', part)
    // On a slow connection the words do not wait for the 3D.
    const patience = setTimeout(() => root.classList.add('awake'), 5000)
    loaded(0.15)
    import('./world.js')
      .then(({ createWorld }) => { loaded(0.5); return !gone && createWorld(canvas.current, canvas.current.parentElement, { calm: still(), loaded }) })
      .then((end) => { if (gone) end?.(); else stop = end })
      .catch((e) => { console.warn('No 3D here:', e); root.classList.add('flat', 'awake', 'ready') })
    return () => { gone = true; clearTimeout(patience); stop?.(); glide?.destroy() }
  }, [])
  return <canvas className="world" ref={canvas} aria-hidden="true" />
}
