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
    import('./world.js')
      .then(({ createWorld }) => !gone && createWorld(canvas.current, canvas.current.parentElement, { calm: still() }))
      .then((end) => { if (gone) end?.(); else stop = end })
      .catch((e) => { console.warn('No 3D here:', e); root.classList.add('flat', 'awake') })
    return () => { gone = true; stop?.(); glide?.destroy() }
  }, [])
  return <canvas className="world" ref={canvas} aria-hidden="true" />
}
